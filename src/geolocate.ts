import { fetchJson } from './utils'
import type { GeoLocation } from './types'

export async function geolocate(): Promise<GeoLocation | undefined> {
  const sources = [
    'https://ipapi.co/json/',
    'https://ipwho.is/',
    'https://ipinfo.io/json',
  ]
  for (const url of sources) {
    try {
      const data = await fetchJson<any>(url, 5000)
      // normalize
      if (data && typeof data === 'object') {
        if ('latitude' in data && 'longitude' in data) {
          return {
            ip: data.ip,
            lat: data.latitude,
            lon: data.longitude,
            city: data.city,
            region: data.region,
            country: data.country,
          }
        }
        if ('lat' in data && 'lon' in data) {
          return {
            ip: data.ip || data.query,
            lat: data.lat,
            lon: data.lon,
            city: data.city || data.regionName,
            region: data.region || data.regionName,
            country: data.country || data.countryCode,
          }
        }
        if ('loc' in data && typeof data.loc === 'string') {
          const [lat, lon] = data.loc.split(',').map((n: string) => Number(n))
          return {
            ip: data.ip,
            lat,
            lon,
            city: data.city,
            region: data.region,
            country: data.country,
          }
        }
      }
    } catch {
      // next
    }
  }
  return undefined
}