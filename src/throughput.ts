import { toMbps, toMiBs } from './utils'

export async function measureDownload(
  url: string,
  windowMs = 10_000,
  perRequestTimeoutMs = 6_000,
  streams = 3,
  useMiB = false
) {
  const endAt = Date.now() + windowMs
  let totalBytes = 0
  let active = true

  async function oneStream() {
    while (active && Date.now() < endAt) {
      const ac = new AbortController()
      const to = setTimeout(() => ac.abort(), perRequestTimeoutMs)
      try {
        const u = new URL(url)
        u.searchParams.set('ck', Math.random().toString(36).slice(2))
        const res = await fetch(u, { cache: 'no-store', signal: ac.signal })
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
        const reader = res.body.getReader()
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          if (value) totalBytes += value.byteLength
          if (Date.now() >= endAt) break
        }
      } catch {
        // ignore and retry next loop
      } finally {
        clearTimeout(to)
      }
    }
  }

  const promises = Array.from({ length: streams }, () => oneStream())
  await Promise.all(promises)

  const duration = Math.max(1, windowMs)
  const mbps = useMiB ? toMiBs(totalBytes, duration) : toMbps(totalBytes, duration)
  return { mbps, bytes: totalBytes, durationMs: duration }
}

export async function measureUpload(
  url: string,
  windowMs = 10_000,
  perRequestTimeoutMs = 6_000,
  streams = 2,
  useMiB = false
) {
  const endAt = Date.now() + windowMs
  let totalBytes = 0
  let active = true

  // Use a 64 KiB base chunk to comply with WebCrypto getRandomValues limit (<= 65536)
  const payload = new Uint8Array(64 * 1024)
  // Fill in <= 64 KiB steps to avoid QuotaExceededError on Node 20/22
  for (let off = 0; off < payload.length; ) {
    const n = Math.min(65536, payload.length - off)
    crypto.getRandomValues(payload.subarray(off, off + n))
    off += n
  }

  async function oneStream() {
    while (active && Date.now() < endAt) {
      const ac = new AbortController()
      const to = setTimeout(() => ac.abort(), perRequestTimeoutMs)
      try {
        const u = new URL(url)
        u.searchParams.set('ck', Math.random().toString(36).slice(2))
        // Multiply chunk size per request to ~2 MiB
        const body = new Uint8Array(payload.length * 8)
        for (let i = 0; i < 8; i++) body.set(payload, i * payload.length)
        const res = await fetch(u, {
          method: 'POST',
          body,
          headers: { 'content-type': 'application/octet-stream' },
          cache: 'no-store',
          signal: ac.signal,
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        totalBytes += body.byteLength
      } catch {
        // ignore
      } finally {
        clearTimeout(to)
      }
    }
  }

  const promises = Array.from({ length: streams }, () => oneStream())
  await Promise.all(promises)

  const duration = Math.max(1, windowMs)
  const mbps = useMiB ? toMiBs(totalBytes, duration) : toMbps(totalBytes, duration)
  return { mbps, bytes: totalBytes, durationMs: duration }
}