import { setTimeout as sleep } from 'node:timers/promises'

export { sleep }

export function nowMs() {
  return Date.now()
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

export async function fetchJson<T>(url: string, timeoutMs = 8000): Promise<T> {
  const ac = new AbortController()
  const t = setTimeout(() => ac.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: ac.signal, cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json()) as T
  } finally {
    clearTimeout(t)
  }
}

export async function fetchText(url: string, timeoutMs = 8000): Promise<string> {
  const ac = new AbortController()
  const t = setTimeout(() => ac.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: ac.signal, cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.text()
  } finally {
    clearTimeout(t)
  }
}

export function toMbps(bytes: number, ms: number) {
  const bits = bytes * 8
  const seconds = ms / 1000
  return seconds > 0 ? (bits / 1_000_000) / seconds : 0
}

export function toMiBs(bytes: number, ms: number) {
  const seconds = ms / 1000
  return seconds > 0 ? (bytes / (1024 * 1024)) / seconds : 0
}

export function formatNum(n: number, digits = 2) {
  return Number.isFinite(n) ? n.toFixed(digits) : 'NaN'
}