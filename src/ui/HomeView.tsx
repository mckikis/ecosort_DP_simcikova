import { useEffect, useRef, useState } from 'react'
import { BIN } from '../categories'
import { guideById } from '../data/guides'
import Icon from './Icon'
import GuidePanel from './GuidePanel'

const MAIN = ['plast', 'papier', 'sklo', 'bio']
const MORE = ['zmesovy', 'zaloha', 'textil', 'elektro', 'baterie', 'ziarovky', 'lieky', 'nebezpecny', 'olej', 'objemny', 'stavebny']

export default function HomeView({ onPickFile, onOpenMap }: { onPickFile: (f: File) => void; onOpenMap: () => void }) {
  const camRef = useRef<HTMLInputElement>(null)
  const guideRef = useRef<HTMLDivElement>(null)
  const [sel, setSel] = useState<string | null>(null)

  useEffect(() => {
    if (sel) setTimeout(() => guideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }, [sel])

  const guide = sel ? guideById(sel) : undefined

  return (
    <div>
      <input
        ref={camRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) onPickFile(f)
        }}
      />
      <button className="scan-cta" onClick={() => camRef.current?.click()}>
        <span className="scan-cta-icon">
          <Icon name="scan" size={38} stroke={1.4} />
        </span>
        <span className="scan-cta-text">
          <b>Odfotiť odpad</b>
          <span>Zisti, kam patrí a kde ho vyhodiť</span>
        </span>
        <Icon name="next" size={22} />
      </button>

      <div className="panel">
        <h2 className="section-title">Ako triediť</h2>
        <div className="tiles">
          {MAIN.map((id) => {
            const g = guideById(id)!
            return (
              <button key={id} className={'tile' + (sel === id ? ' on' : '')} onClick={() => setSel(id)}>
                <span className="tile-bar" style={{ background: g.color }} />
                <span className="tile-ico">
                  <Icon name={g.icon} size={30} stroke={1.4} />
                </span>
                <span className="tile-text">
                  <b>{g.tile}</b>
                  <small>{g.bin ? BIN[g.bin].name : g.where}</small>
                </span>
              </button>
            )
          })}
        </div>
        <p className="muted">Ďalšie druhy odpadu</p>
        <div className="more">
          {MORE.map((id) => {
            const g = guideById(id)!
            return (
              <button key={id} className={'more-item' + (sel === id ? ' on' : '')} onClick={() => setSel(id)}>
                <Icon name={g.icon} size={22} stroke={1.5} />
                <span>{g.tile}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div ref={guideRef} className="guide-anchor">
        {guide && <GuidePanel key={guide.id} guide={guide} onOpenMap={onOpenMap} />}
      </div>
    </div>
  )
}
