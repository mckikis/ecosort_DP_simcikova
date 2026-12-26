import { BRATISLAVA_CENTRE, haversineKm } from './geo'

// google moja mapa (my maps) so zbernymi miestami
// id mapy = cast za "mid=" v odkaze na zdielanu mapu (staci id, zvysok odkazu sa odreze)
const DEFAULT_MID = '1qzY84r1Tkb9DpEYRefDG1KGE48HI-G0'

function cleanMid(v: string | undefined): string {
  const s = (v ?? '').trim().replace(/^.*mid=/, '')
  return s.split(/[&#\s]/)[0] || DEFAULT_MID
}

export const MYMAPS_ID = cleanMid(import.meta.env.VITE_MYMAPS_ID as string | undefined)

// mapa zberných miest je len pre Bratislavu: mimo mesta sa ukaze centrum Bratislavy, nie poloha pouzivatela
const BA_RADIUS_KM = 25

export function mapCenter(lat: number, lng: number): { lat: number; lng: number; zoom: number; outside: boolean } {
  const outside = haversineKm(lat, lng, BRATISLAVA_CENTRE.lat, BRATISLAVA_CENTRE.lng) > BA_RADIUS_KM
  return outside ? { ...BRATISLAVA_CENTRE, zoom: 12, outside: true } : { lat, lng, zoom: 13, outside: false }
}

export function embedUrl(lat: number, lng: number, zoom = 13): string | null {
  if (!MYMAPS_ID) return null
  return `https://www.google.com/maps/d/embed?mid=${encodeURIComponent(MYMAPS_ID)}&ll=${lat},${lng}&z=${zoom}`
}

export function viewerUrl(): string | null {
  return MYMAPS_ID ? `https://www.google.com/maps/d/viewer?mid=${encodeURIComponent(MYMAPS_ID)}` : null
}
