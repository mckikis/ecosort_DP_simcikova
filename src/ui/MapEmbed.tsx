import { embedUrl, viewerUrl } from '../data/mapConfig'
import type { UserLocation } from '../lib/location'

// vlozena google moja mapa so zbernymi miestami, vycentrovana na polohu pouzivatela
export default function MapEmbed({ loc, height = 300, zoom = 13 }: { loc: UserLocation; height?: number; zoom?: number }) {
  const src = embedUrl(loc.lat, loc.lng, zoom)
  if (!src) {
    return (
      <div className="map-empty">
        <b>Mapa zberných miest sa pripravuje.</b>
        <span>Po jej pridaní tu uvidíš najbližšie miesta.</span>
      </div>
    )
  }
  return (
    <div className="map-wrap" style={{ height }}>
      <iframe title="Mapa zberných miest" src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allow="geolocation" />
      <a className="map-open" href={viewerUrl() ?? src} target="_blank" rel="noreferrer">
        Otvoriť v Google Mapách
      </a>
    </div>
  )
}
