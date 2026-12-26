import { embedUrl, mapCenter, viewerUrl } from '../data/mapConfig'
import type { UserLocation } from '../lib/location'

// vlozena google moja mapa so zbernymi miestami, vycentrovana na polohu pouzivatela
export default function MapEmbed({ loc, height = 300 }: { loc: UserLocation; height?: number }) {
  const c = mapCenter(loc.lat, loc.lng)
  const src = embedUrl(c.lat, c.lng, c.zoom)
  if (!src) {
    return (
      <div className="map-empty">
        <b>Mapa zberných miest sa pripravuje.</b>
        <span>Po jej pridaní tu uvidíš najbližšie miesta.</span>
      </div>
    )
  }
  return (
    <>
    {c.outside && <p className="muted small">Si mimo Bratislavy, preto mapa ukazuje centrum Bratislavy.</p>}
    <div className="map-wrap" style={{ height }}>
      <iframe title="Mapa zberných miest" src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allow="geolocation" />
      <a className="map-open" href={viewerUrl() ?? src} target="_blank" rel="noreferrer">
        Otvoriť v Google Mapách
      </a>
    </div>
    </>
  )
}
