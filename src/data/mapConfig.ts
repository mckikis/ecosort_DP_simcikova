// google moja mapa (my maps) so zbernymi miestami
// id mapy = cast za "mid=" v odkaze na zdielanu mapu (staci id, zvysok odkazu sa odreze)
const DEFAULT_MID = '1qzY84r1Tkb9DpEYRefDG1KGE48HI-G0&ehbc=2E312F" width="640" height="480"'

function cleanMid(v: string | undefined): string {
  const s = (v ?? '').trim().replace(/^.*mid=/, '')
  return s.split(/[&#\s]/)[0] || DEFAULT_MID
}

export const MYMAPS_ID = cleanMid(import.meta.env.VITE_MYMAPS_ID as string | undefined)

export function embedUrl(lat: number, lng: number, zoom = 13): string | null {
  if (!MYMAPS_ID) return null
  return `https://www.google.com/maps/d/embed?mid=${encodeURIComponent(MYMAPS_ID)}&ll=${lat},${lng}&z=${zoom}`
}

export function viewerUrl(): string | null {
  return MYMAPS_ID ? `https://www.google.com/maps/d/viewer?mid=${encodeURIComponent(MYMAPS_ID)}` : null
}
