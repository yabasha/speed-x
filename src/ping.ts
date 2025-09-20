import { sleep } from './utils'

export async function measurePing(url: string, samples = 7, perSampleTimeoutMs = 1500) {
  const times: number[] = []
  for (let i = 0; i < samples; i++) {
    const start = Date.now()
    const ac = new AbortController()
    const to = setTimeout(() => ac.abort(), perSampleTimeoutMs)
    try {
      // HEAD often blocked; use GET with no-store and cache-busting
      const u = new URL(url)
      u.searchParams.set('x', Math.random().toString(36).slice(2))
      const res = await fetch(u, { method: 'GET', cache: 'no-store', signal: ac.signal })
      // Read small portion only and cancel to avoid bandwidth
      // but in many servers, response is empty (ping endpoint)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      times.push(Date.now() - start)
    } catch {
      // push a large value to reflect failure
      times.push(perSampleTimeoutMs)
    } finally {
      clearTimeout(to)
      await sleep(50)
    }
  }
  // compute median and jitter (std dev)
  times.sort((a, b) => a - b)
  const median = times[Math.floor(times.length / 2)]
  const avg = times.reduce((a, b) => a + b, 0) / times.length
  const variance = times.reduce((a, b) => a + (b - avg) ** 2, 0) / times.length
  const jitter = Math.sqrt(variance)
  return { latencyMs: median, jitterMs: jitter, samples: samples }
}