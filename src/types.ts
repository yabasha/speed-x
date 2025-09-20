export type Region = 'americas' | 'europe' | 'apac'

export interface ServerEntry {
  name: string
  url: string // base URL ending with '/'
  region?: Region
  country?: string
  sponsor?: string
  lat?: number
  lon?: number
  // Optional explicit endpoints (from LibreSpeed server config variants)
  dlURL?: string
  ulURL?: string
  pingURL?: string
}

export interface GeoLocation {
  ip?: string
  lat?: number
  lon?: number
  city?: string
  region?: string
  country?: string
}

export interface PingStats {
  latencyMs: number // median
  jitterMs: number
  samples: number
}

export interface ThroughputResult {
  mbps: number
  bytes: number
  durationMs: number
}

export interface ServerResult {
  server: ServerEntry
  ping: PingStats
  download: ThroughputResult
  upload: ThroughputResult
  ok: boolean
  error?: string
}

export interface SummaryResult {
  testedAt: string
  version?: string
  node?: string
  location?: GeoLocation
  units: 'Mbps' | 'MiB/s'
  perServer: ServerResult[]
  summary: {
    averageDownload: number
    averageUpload: number
    averageLatency: number
    bestServer?: {
      name: string
      region?: Region
      download: number
      upload: number
      latency: number
    }
  }
}

export interface RunOptions {
  regions?: Region[]
  perRegion?: number
  concurrency?: number
  timeoutMs?: number
  useMiB?: boolean
  writeHistory?: boolean
}