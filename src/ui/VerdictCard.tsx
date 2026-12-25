import type { ReactNode } from 'react'
import { BIN, CATEGORY_INFO } from '../categories'
import type { Verdict } from '../lib/verdict'
import { mapPlaceNames } from '../lib/verdict'
import type { PointTypeInfo } from '../lib/dictionary'
import type { UserLocation } from '../lib/location'
import Icon, { BinIcon } from './Icon'
import MapEmbed from './MapEmbed'

// karta s vysledkom: nazov odpadu, kategoria, nadoba v danej farbe, kam s nim a mapa miest
export default function VerdictCard({
  v,
  pointTypes,
  loc,
  photo,
  meta,
  children
}: {
  v: Verdict
  pointTypes: Record<string, PointTypeInfo>
  loc: UserLocation
  photo?: string
  meta?: string
  children?: ReactNode
}) {
  const info = CATEGORY_INFO[v.category]
  const bin = info.bin ? BIN[info.bin] : null
  const places = mapPlaceNames(v.mapTypes, pointTypes)
  const accent = bin ? bin.color : '#4E9D3C'

  return (
    <div className="verdict" style={{ ['--accent' as string]: accent }}>
      <div className="verdict-top" style={{ background: bin ? bin.color : '#e7f0e4', color: bin ? bin.text : '#24401c' }}>
        {photo && <img className="verdict-photo" src={photo} alt="fotka odpadu" />}
        <div className="verdict-head">
          <div className="verdict-cat">
            <Icon name={info.icon} size={18} /> {info.name}
          </div>
          <h2>{v.title}</h2>
          {meta && <div className="verdict-meta">{meta}</div>}
        </div>
      </div>

      <div className="verdict-where">
        <div className="verdict-bin">
          {bin ? <BinIcon color={bin.color} size={52} /> : <span className="where-icon"><Icon name={info.icon} size={30} /></span>}
        </div>
        <div>
          <div className="label">Kam s tým</div>
          <div className="where">{v.where}</div>
        </div>
      </div>

      {v.basis && <p className="basis">{v.basis}</p>}
      {v.advice && <p className="advice">{v.advice}</p>}

      {children}

      {places.length > 0 && (
        <div className="verdict-map">
          <div className="label">Odovzdaj tu: {places.join(', ')}</div>
          <MapEmbed loc={loc} height={280} />
        </div>
      )}
    </div>
  )
}
