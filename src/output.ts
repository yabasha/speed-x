import type { SummaryResult } from './types'
import { formatNum } from './utils'

export function toPrettyTable(res: SummaryResult): string {
  const lines: string[] = []
  lines.push(`Tested: ${res.testedAt}  Units: ${res.units}`)
  if (res.location) {
    const l = res.location
    lines.push(
      `Location: ${l.city ?? ''} ${l.region ?? ''} ${l.country ?? ''}`.replace(/\s+/g, ' ').trim()
    )
  }
  lines.push('')
  lines.push('Summary:')
  lines.push(
    `  Avg Download: ${formatNum(res.summary.averageDownload)} ${res.units}  |  Avg Upload: ${formatNum(
      res.summary.averageUpload
    )} ${res.units}  |  Avg Latency: ${formatNum(res.summary.averageLatency)} ms`
  )
  if (res.summary.bestServer) {
    const b = res.summary.bestServer
    lines.push(
      `  Best: ${b.name}${b.region ? ' (' + b.region + ')' : ''} — DL ${formatNum(
        b.download
      )} ${res.units}, UL ${formatNum(b.upload)} ${res.units}, Lat ${formatNum(b.latency)} ms`
    )
  }
  lines.push('')
  lines.push('Per-server:')
  const header = pad('Server', 28) + pad('Region', 10) + pad('Latency(ms)', 14) + pad('Jitter(ms)', 12) + pad(`Down(${res.units})`, 14) + pad(`Up(${res.units})`, 14) + 'OK'
  lines.push(header)
  lines.push('-'.repeat(header.length))
  for (const r of res.perServer) {
    const name = pad(r.server.name.slice(0, 26), 28)
    const reg = pad(r.server.region ?? '-', 10)
    const lat = pad(formatNum(r.ping.latencyMs), 14)
    const jit = pad(formatNum(r.ping.jitterMs), 12)
    const dl = pad(formatNum(r.download.mbps), 14)
    const ul = pad(formatNum(r.upload.mbps), 14)
    const ok = r.ok ? '✓' : '✗'
    lines.push(name + reg + lat + jit + dl + ul + ok)
  }
  return lines.join('\n')
}

function pad(s: string | number, w: number) {
  const str = String(s)
  if (str.length >= w) return str
  return str + ' '.repeat(w - str.length)
}

export function toJSON(res: SummaryResult) {
  return JSON.stringify(res, null, 2)
}

export function toCSV(res: SummaryResult) {
  const cols = [
    'server',
    'region',
    'latency_ms',
    'jitter_ms',
    'download',
    'upload',
    'units',
    'ok',
  ]
  const rows = [cols.join(',')]
  for (const r of res.perServer) {
    rows.push(
      [
        escapeCsv(r.server.name),
        r.server.region ?? '',
        r.ping.latencyMs,
        r.ping.jitterMs,
        r.download.mbps,
        r.upload.mbps,
        res.units,
        r.ok ? 1 : 0,
      ].join(',')
    )
  }
  return rows.join('\n') + '\n'
}

function escapeCsv(s: string) {
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"'
  }
  return s
}