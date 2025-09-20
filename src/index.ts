import { geolocate } from './geolocate'
import { assignRegions, loadServers, pickServers } from './servers'
import { measurePing } from './ping'
import { measureDownload, measureUpload } from './throughput'
import type { RunOptions, SummaryResult, ServerEntry, ServerResult } from './types'
import { clamp } from './utils'
import { enrichServerFromConfig } from './config'

function buildEndpoint(base: string, specific?: string, fallback?: string) {
  if (specific) {
    if (specific.startsWith('http')) return specific
    const b = base.endsWith('/') ? base : base + '/'
    return b + (specific.startsWith('/') ? specific.slice(1) : specific)
  }
  if (fallback) {
    const b = base.endsWith('/') ? base : base + '/'
    return b + fallback
  }
  return base
}

async function testServer(
  s: ServerEntry,
  opts: { timeoutMs: number; useMiB: boolean }
): Promise<ServerResult> {
  const started = Date.now()
  const budgetMs = opts.timeoutMs
  const perPhase = Math.max(3000, Math.floor(budgetMs / 3))

  try {
    // Try dynamic config discovery first (short timeout) to learn correct paths
    const enriched = await enrichServerFromConfig(s, Math.min(2500, Math.floor(budgetMs / 3)))

    // Derive endpoints
    const pingUrl = buildEndpoint(enriched.url, enriched.pingURL, 'empty.php')
    const dlUrl = buildEndpoint(enriched.url, enriched.dlURL, 'garbage.php')
    const ulUrl = buildEndpoint(enriched.url, enriched.ulURL, 'empty.php')

    const ping = await measurePing(pingUrl, 7, Math.min(1500, perPhase))
    const dl = await measureDownload(dlUrl, perPhase, Math.min(6000, perPhase), 3, opts.useMiB)
    const ul = await measureUpload(ulUrl, perPhase, Math.min(6000, perPhase), 2, opts.useMiB)

    return { server: s, ping, download: dl, upload: ul, ok: true }
  } catch (e: any) {
    return {
      server: s,
      ping: { latencyMs: budgetMs, jitterMs: 0, samples: 0 },
      download: { mbps: 0, bytes: 0, durationMs: 0 },
      upload: { mbps: 0, bytes: 0, durationMs: 0 },
      ok: false,
      error: e?.message || String(e),
    }
  } finally {
    void started
  }
}

export async function runSpeedTest(options: RunOptions = {}): Promise<SummaryResult> {
  const regions = options.regions ?? ['americas', 'europe', 'apac']
  const perRegion = clamp(options.perRegion ?? 2, 1, 3)
  const concurrency = clamp(options.concurrency ?? 1, 1, 3)
  const timeoutMs = options.timeoutMs ?? 30_000
  const useMiB = !!options.useMiB
  const writeHistory = options.writeHistory !== false

  const [location, servers] = await Promise.all([geolocate(), loadServers()])
  const selected = pickServers(servers, {
    regions,
    perRegion,
    userLat: location?.lat,
    userLon: location?.lon,
  })

  // Run tests with limited concurrency
  const results: ServerResult[] = []
  const queue = selected.slice()
  const workers: Promise<void>[] = []

  for (let i = 0; i < Math.min(concurrency, queue.length); i++) {
    workers.push(
      (async () => {
        while (queue.length) {
          const s = queue.shift()!
          const r = await testServer(s, { timeoutMs, useMiB })
          results.push(r)
        }
      })()
    )
  }
  await Promise.all(workers)

  // Aggregate
  const good = results.filter((r) => r.ok)
  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0)
  const averageDownload = avg(good.map((r) => r.download.mbps))
  const averageUpload = avg(good.map((r) => r.upload.mbps))
  const averageLatency = avg(good.map((r) => r.ping.latencyMs))

  const best = good
    .map((r) => ({ r, score: r.download.mbps + r.upload.mbps - r.ping.latencyMs / 10 }))
    .sort((a, b) => b.score - a.score)[0]?.r

  const summary: SummaryResult = {
    testedAt: new Date().toISOString(),
    version: undefined,
    node: process.version,
    location,
    units: useMiB ? 'MiB/s' : 'Mbps',
    perServer: results,
    summary: {
      averageDownload,
      averageUpload,
      averageLatency,
      bestServer: best
        ? {
            name: best.server.name,
            region: best.server.region,
            download: best.download.mbps,
            upload: best.upload.mbps,
            latency: best.ping.latencyMs,
          }
        : undefined,
    },
  }

  if (writeHistory) {
    try {
      const { writeHistoryRecord } = await import('./history')
      await writeHistoryRecord(summary)
    } catch {
      // ignore
    }
  }

  return summary
}

/**
 * Library API entry.
 * Export functions here for consumers who import your package.
 */

export function greet(name: string): string {
  return `Hello, ${name}!`
}
