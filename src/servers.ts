import { fetchJson, haversineKm } from './utils'
import type { Region, ServerEntry } from './types'
import seed from './servers.seed.json'

// Primary public list (LibreSpeed config repo). We support variants below.
const SERVER_SOURCES = [
  // These sources are currently unreliable; kept for future improvement
]

function normalizeEntry(e: any): ServerEntry | null {
  try {
    // Accept different shapes
    const base: string = e.url || e.server || e.base || e.origin
    if (!base) return null
    let url = base.endsWith('/') ? base : base + '/'

    const entry: ServerEntry = {
      name: e.name || e.sponsor || e.id || url,
      url,
      country: e.country || e.cc || undefined,
      sponsor: e.sponsor || undefined,
      lat: typeof e.lat === 'number' ? e.lat : undefined,
      lon: typeof e.lon === 'number' ? e.lon : undefined,
      dlURL: e.dlURL || e.download || undefined,
      ulURL: e.ulURL || e.upload || undefined,
      pingURL: e.pingURL || e.ping || undefined,
    }
    return entry
  } catch {
    return null
  }
}

export async function loadServers(): Promise<ServerEntry[]> {
  // 1) Allow user to override via env with a JSON array
  try {
    const envJson = process.env.SPEEDX_SERVERS_JSON
    if (envJson) {
      const list = JSON.parse(envJson)
      const entries = (Array.isArray(list) ? list : []).map(normalizeEntry).filter(Boolean) as ServerEntry[]
      if (entries.length) return entries
    }
  } catch {
    // ignore
  }

  // 2) Try remote sources (currently none reliable here)
  for (const src of SERVER_SOURCES) {
    try {
      const json = await fetchJson<any>(src, 7000)
      const list: any[] = Array.isArray(json) ? json : json?.servers || []
      const entries = list.map(normalizeEntry).filter(Boolean) as ServerEntry[]
      if (entries.length) return entries
    } catch {
      // try next
    }
  }

  // 3) Fallback to curated seed bundled with the CLI
  const entries = (seed as any[]).map(normalizeEntry).filter(Boolean) as ServerEntry[]
  return entries
}

export function assignRegions(servers: ServerEntry[]): ServerEntry[] {
  return servers.map((s) => ({ ...s, region: inferRegion(s) }))
}

function inferRegion(s: ServerEntry): Region | undefined {
  if (s.lat != null && s.lon != null) {
    // crude split by longitude, with lat aiding APAC
    if (s.lon! < -30) return 'americas'
    if (s.lon! > 60 || s.lat! < 0) return 'apac'
    return 'europe'
  }
  // country-based heuristics (very rough)
  const c = (s.country || '').toUpperCase()
  if (['US', 'CA', 'MX', 'BR', 'AR', 'CL', 'CO', 'PE'].includes(c)) return 'americas'
  if (['CN', 'JP', 'KR', 'SG', 'AU', 'NZ', 'IN', 'ID', 'MY', 'TH', 'VN'].includes(c)) return 'apac'
  if (c) return 'europe'
  return undefined
}

export function pickServers(
  servers: ServerEntry[],
  opts: { regions: Region[]; perRegion: number; userLat?: number; userLon?: number }
): ServerEntry[] {
  const { regions, perRegion, userLat, userLon } = opts
  const withRegions = assignRegions(servers).filter((s) => s.region && regions.includes(s.region))

  const byRegion: Record<Region, ServerEntry[]> = { americas: [], europe: [], apac: [] }
  for (const s of withRegions) byRegion[s.region!].push(s)

  const result: ServerEntry[] = []
  for (const r of regions) {
    const list = byRegion[r]
    let sorted = list
    if (userLat != null && userLon != null) {
      sorted = list
        .map((s) => ({ s, d: distanceTo(s, userLat, userLon) }))
        .sort((a, b) => a.d - b.d)
        .map((x) => x.s)
    }
    result.push(...sorted.slice(0, perRegion))
  }
  return result
}

function distanceTo(s: ServerEntry, lat: number, lon: number) {
  if (s.lat == null || s.lon == null) return Number.POSITIVE_INFINITY
  return haversineKm(lat, lon, s.lat, s.lon)
}