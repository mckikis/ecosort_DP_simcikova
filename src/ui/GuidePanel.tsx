import { BIN } from '../categories'
import type { Guide } from '../data/guides'
import Icon, { BinIcon } from './Icon'

const base = import.meta.env.BASE_URL

// navod ako triedit jeden druh odpadu: najdolezitejsie hore, podrobnosti nizsie
export default function GuidePanel({ guide, onOpenMap }: { guide: Guide; onOpenMap: () => void }) {
  const bin = guide.bin ? BIN[guide.bin] : null
  // farba pozadia hlavicky navodu sa meni v data/guides.ts (pole color); text a ikony su vzdy biele
  const color = guide.color
  return (
    <section className="guide">
      <div className="guide-head" style={{ background: color, color: '#ffffff' }}>
        <div>
          <h2>{guide.title}</h2>
          <div className="guide-where">{guide.where}</div>
        </div>
        <div className="guide-bin">{bin ? <BinIcon color="#ffffff" size={56} /> : <Icon name={guide.icon} size={44} stroke={1.5} />}</div>
      </div>

      {guide.symbols.length > 0 && (
        <div className="guide-block">
          <h3>Hľadaj tieto symboly</h3>
          <div className="guide-symbols">
            {guide.symbols.map((s) => (
              <figure key={s.file}>
                <img src={`${base}recycleSymbols/${s.file}`} alt={s.caption} />
              </figure>
            ))}
          </div>
        </div>
      )}

      <div className="guide-yn">
        <div className="guide-block yes">
          <h3>
            <span className="mark ok"><Icon name="check" size={16} stroke={2.4} /></span> Čo sem patrí
          </h3>
          <ul>
            {guide.yes.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <div className="guide-block no">
          <h3>
            <span className="mark bad"><Icon name="close" size={16} stroke={2.4} /></span> Čo sem nepatrí
          </h3>
          <ul>
            {guide.no.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>

      {guide.mapTypes.length > 0 && (
        <button className="btn ghost wide" onClick={onOpenMap}>
          <Icon name="pin" size={18} /> Zobraziť zberné miesta na mape
        </button>
      )}

      <div className="guide-block">
        <h3>Podrobnejšie informácie</h3>
        {guide.details.map((d) => (
          <details key={d.h} className="acc">
            <summary>{d.h}</summary>
            <p>{d.p}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
