// poloha pouzivatela: gps alebo rucne zvolena (mestska cast / adresa), ulozena v zariadeni
export interface UserLocation {
  lat: number
  lng: number
  label: string
  mode: 'gps' | 'manual' | 'default'
}

export const DEFAULT_LOCATION: UserLocation = { lat: 48.1486, lng: 17.1077, label: 'Bratislava – centrum', mode: 'default' }

// stredy mestskych casti Bratislavy (priblizne)
export const DISTRICTS: { name: string; lat: number; lng: number }[] = [
  { name: 'Staré Mesto', lat: 48.1439, lng: 17.1097 },
  { name: 'Ružinov', lat: 48.1486, lng: 17.1676 },
  { name: 'Vrakuňa', lat: 48.1519, lng: 17.2043 },
  { name: 'Podunajské Biskupice', lat: 48.1259, lng: 17.2064 },
  { name: 'Nové Mesto', lat: 48.1785, lng: 17.1413 },
  { name: 'Rača', lat: 48.2121, lng: 17.1993 },
  { name: 'Vajnory', lat: 48.2328, lng: 17.2158 },
  { name: 'Karlova Ves', lat: 48.1544, lng: 17.0558 },
  { name: 'Dúbravka', lat: 48.1882, lng: 17.0442 },
  { name: 'Lamač', lat: 48.1963, lng: 17.0494 },
  { name: 'Devín', lat: 48.1744, lng: 16.9812 },
  { name: 'Devínska Nová Ves', lat: 48.2036, lng: 17.0147 },
  { name: 'Záhorská Bystrica', lat: 48.2327, lng: 17.0431 },
  { name: 'Petržalka', lat: 48.1203, lng: 17.1103 },
  { name: 'Jarovce', lat: 48.0619, lng: 17.1117 },
  { name: 'Rusovce', lat: 48.0214, lng: 17.1394 },
  { name: 'Čunovo', lat: 48.0225, lng: 17.1969 }
]

const KEY = 'ecosort_location'

export function getSavedLocation(): UserLocation {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const j = JSON.parse(raw) as UserLocation
      if (typeof j.lat === 'number' && typeof j.lng === 'number') return j
    }
  } catch {
    // ignorujeme
  }
  return DEFAULT_LOCATION
}

export function saveLocation(l: UserLocation) {
  try {
    localStorage.setItem(KEY, JSON.stringify(l))
  } catch {
    // ignorujeme
  }
}

export function hasSavedLocation(): boolean {
  try {
    return localStorage.getItem(KEY) !== null
  } catch {
    return false
  }
}

// gps poloha; null ak ju pouzivatel zamietol alebo nie je dostupna
export function requestGps(timeoutMs = 10000): Promise<UserLocation | null> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve(null)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords
        resolve({ lat, lng, label: nearestDistrict(lat, lng), mode: 'gps' })
      },
      () => resolve(null),
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 5 * 60 * 1000 }
    )
  })
}

function distKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dx = (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180) * 111.32
  const dy = (a.lat - b.lat) * 110.57
  return Math.hypot(dx, dy)
}

// nazov najblizsej mestskej casti (ak je bod v okoli Bratislavy), inak suradnice
export function nearestDistrict(lat: number, lng: number): string {
  let best = DISTRICTS[0]
  let bd = Infinity
  for (const d of DISTRICTS) {
    const k = distKm({ lat, lng }, d)
    if (k < bd) {
      bd = k
      best = d
    }
  }
  return bd < 15 ? best.name : `${lat.toFixed(3)}, ${lng.toFixed(3)}`
}

export function districtLocation(name: string): UserLocation | null {
  const d = DISTRICTS.find((x) => x.name === name)
  return d ? { lat: d.lat, lng: d.lng, label: d.name, mode: 'manual' } : null
}

// vyhladanie adresy cez openstreetmap (nominatim); pri chybe vrati null
export async function geocode(query: string): Promise<UserLocation | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=sk&accept-language=sk&q=${encodeURIComponent(query)}`
    const r = await fetch(url)
    if (!r.ok) return null
    const j = (await r.json()) as { lat: string; lon: string; display_name: string }[]
    if (!j[0]) return null
    return { lat: Number(j[0].lat), lng: Number(j[0].lon), label: j[0].display_name.split(',').slice(0, 2).join(',').trim(), mode: 'manual' }
  } catch {
    return null
  }
}
