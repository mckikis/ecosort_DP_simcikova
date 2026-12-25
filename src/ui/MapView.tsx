import type { UserLocation } from '../lib/location'
import Icon from './Icon'
import MapEmbed from './MapEmbed'

export default function MapView({ loc, onOpenInfo }: { loc: UserLocation; onOpenInfo: () => void }) {
  const mode = loc.mode === 'gps' ? 'GPS' : loc.mode === 'manual' ? 'zvolená' : 'predvolená'
  return (
    <div>
      <div className="panel loc-line">
        <Icon name="pin" size={20} />
        <span>
          <b>{loc.label}</b> <span className="muted">({mode} poloha)</span>
        </span>
        <button className="text-btn" onClick={onOpenInfo}>
          Zmeniť
        </button>
      </div>
      <MapEmbed loc={loc} height={Math.max(360, Math.round(window.innerHeight * 0.58))} />
      <p className="muted small center">Kliknutím na miesto v mape a zobrazí sa popis.</p>
    </div>
  )
}
