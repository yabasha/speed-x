import { fetchText } from './utils'
import type { ServerEntry } from './types'

function safeParse(jsonText: string): any | undefined {
  try {
    return JSON.parse(jsonText)
  } catch {
    return undefined
  }
}

async function fetchMaybeJson(url: string, timeoutMs: number) {
  const text = await fetchText(url, timeoutMs)
  return safeParse(text)
}

function normalizeCfg(base: string, cfg: any) {
  // Accept a few common shapes
  const obj = typeof cfg === 'object' && cfg ? cfg : {}
  const server = obj.server || obj.base || obj.origin || base
  const dl = obj.dlURL || obj.download || obj.dl || 'garbage.php'
  const ul = obj.ulURL || obj.upload || obj.ul || 'empty.php'
  const ping = obj.pingURL || obj.ping || 'empty.php'
  return { server, dl, ul, ping }
}

export async function discoverServerConfig(baseUrl: string, timeoutMs = 2500) {
  const b = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/'
  const candidates = [
    b + '?config=1',
    b + 'speedtest/?config=1',
    b + 'backend/?config=1',
  ]

  for (const u of candidates) {
    try {
      const data = await fetchMaybeJson(u, timeoutMs)
      if (data && typeof data === 'object') {
        const { server, dl, ul, ping } = normalizeCfg(b, data)
        return { server, dl, ul, ping }
      }
    } catch {
      // try next
    }
  }
  return undefined
}

export async function enrichServerFromConfig(s: ServerEntry, timeoutMs = 2500): Promise<ServerEntry> {
  try {
    const cfg = await discoverServerConfig(s.url, timeoutMs)
    if (!cfg) return s
    const base = cfg.server || s.url
    return {
      ...s,
      url: base.endsWith('/') ? base : base + '/',
      dlURL: cfg.dl || s.dlURL,
      ulURL: cfg.ul || s.ulURL,
      pingURL: cfg.ping || s.pingURL,
    }
  } catch {
    return s
  }
}