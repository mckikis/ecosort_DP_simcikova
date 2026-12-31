import { useCallback, useEffect, useState } from 'react'
import type { AppData } from '../lib/useAppData'
import { db, type HistoryItem } from '../lib/db'
import { CATEGORY_INFO } from '../categories'
import type { WasteCategory } from '../types'
import { clearHistory, deleteScan } from '../lib/scans'
import { cloudConfigured, getShareEnabled, setShareEnabled } from '../lib/cloud'
import { DISTRICTS, districtLocation, geocode, requestGps, saveLocation, type UserLocation } from '../lib/location'
import Icon from './Icon'
import EvalView from './EvalView'

const STATUS_TEXT: Record<string, string> = {
  spravne: 'správne',
  nespravne: 'nesprávne',
  nerozpoznane: 'nerozpoznané'
}

function HistoryRow({ h, onDelete }: { h: HistoryItem; onDelete: (id: number) => void }) {
  const [open, setOpen] = useState(false)
  const [sure, setSure] = useState(false)
  const [url, setUrl] = useState<string | null>(null)
  const info = CATEGORY_INFO[h.category as WasteCategory]

  // fotka sa nacita az ked pouzivatel scan rozklikne
  useEffect(() => {
    if (!open || !h.thumb) return
    const u = URL.createObjectURL(h.thumb)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [open, h.thumb])

  return (
    <div className="hist">
      <div className="hist-row">
        <button className="hist-main" onClick={() => setOpen(!open)} aria-expanded={open}>
          <span className="hist-ico">
            <Icon name={info?.icon ?? 'question'} size={20} />
          </span>
          <span className="hist-text">
            <b>{h.label}</b>
            <span className="muted small">
              {info?.name ?? h.category} · {(h.confidence * 100).toFixed(0)} % · {new Date(h.at).toLocaleString('sk-SK', { dateStyle: 'short', timeStyle: 'short' })}
            </span>
          </span>
        </button>
        {sure ? (
          <button className="btn small no" onClick={() => h.id && onDelete(h.id)}>
            Odstrániť
          </button>
        ) : (
          <button className="icon-btn" aria-label="Odstrániť scan" onClick={() => setSure(true)}>
            <Icon name="close" size={18} />
          </button>
        )}
      </div>
      {open && (
        <div className="hist-detail">
          {url ? <img src={url} alt="fotka scanu" /> : <p className="muted small">Fotka nie je k dispozícii.</p>}
          {h.status && h.status !== 'bez_hodnotenia' && <p className="muted small">Hodnotenie: {STATUS_TEXT[h.status]}</p>}
          {h.symbol && <p className="muted small">Zaradené podľa symbolu: {h.symbol}</p>}
        </div>
      )}
    </div>
  )
}

export default function InfoView({
  data,
  loc,
  setLoc,
  clfIndex,
  setClfIndex
}: {
  data: AppData
  loc: UserLocation
  setLoc: (l: UserLocation) => void
  clfIndex: number
  setClfIndex: (i: number) => void
}) {
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [share, setShare] = useState(getShareEnabled())
  const [addr, setAddr] = useState('')
  const [locMsg, setLocMsg] = useState<string | null>(null)
  const [confirmAll, setConfirmAll] = useState(false)

  const refresh = useCallback(() => db.history.orderBy('at').reverse().limit(30).toArray().then(setHistory).catch(() => setHistory([])), [])
  useEffect(() => {
    void refresh()
  }, [refresh])


  function applyLoc(l: UserLocation) {
    saveLocation(l)
    setLoc(l)
  }

  async function useGps() {
    setLocMsg('Zisťujem polohu…')
    const l = await requestGps()
    if (l) {
      applyLoc(l)
      setLocMsg(null)
    } else setLocMsg('Polohu sa nepodarilo zistiť. Povoľ ju v nastaveniach prehliadača alebo ju zvoľ ručne.')
  }

  async function searchAddr() {
    if (addr.trim().length < 3) return
    setLocMsg('Hľadám…')
    const l = await geocode(addr.trim())
    if (l) {
      applyLoc(l)
      setAddr('')
      setLocMsg(null)
    } else setLocMsg('Adresu som nenašla. Skús inú alebo vyber mestskú časť.')
  }

  const mode = loc.mode === 'gps' ? 'podľa GPS' : loc.mode === 'manual' ? 'zvolená ručne' : 'predvolená'

  return (
    <div>
      <div className="panel">
        <h2 className="section-title">Model</h2>
        <select
          className="input select"
          aria-label="Model na rozpoznávanie"
          value={Math.min(clfIndex, data.classifiers.length - 1)}
          onChange={(e) => setClfIndex(Number(e.target.value))}
        >
          {data.classifiers.map((c, i) => (
            <option key={c.id} value={i}>
              {c.name}
              {i === 0 ? ' (predvolený)' : ''}
            </option>
          ))}
        </select>
        {Math.min(clfIndex, data.classifiers.length - 1) === 0 && data.classifiers[0].id.startsWith('gemini') && (
          <p className="muted small">
            Pri AI modeli sa fotka na rozpoznanie odošle službe Google Gemini (bezplatná verzia, Google ju môže použiť na zlepšovanie
            svojich služieb). Ak to nechceš, vyber model, ktorý beží priamo v telefóne.
          </p>
        )}
        <p className="muted small">{data.classifiers[Math.min(clfIndex, data.classifiers.length - 1)].description}</p>
      </div>

      <div className="panel">
        <h2 className="section-title">Posledné skeny</h2>
        {history.length === 0 && <p className="muted">Nič sa nenašlo.</p>}
        {history.map((h) => (
          <HistoryRow
            key={h.id}
            h={h}
            onDelete={async (id) => {
              await deleteScan(id)
              void refresh()
            }}
          />
        ))}
        {history.length > 0 &&
          (confirmAll ? (
            <div className="row">
              <button
                className="btn small no"
                onClick={async () => {
                  await clearHistory()
                  setConfirmAll(false)
                  void refresh()
                }}
              >
                Áno, vymazať všetko
              </button>
              <button className="btn small ghost" onClick={() => setConfirmAll(false)}>
                Zrušiť
              </button>
            </div>
          ) : (
            <button className="btn small ghost" onClick={() => setConfirmAll(true)}>
              Vymazať históriu
            </button>
          ))}
      </div>

      <div className="panel">
        <h2 className="section-title">Poloha</h2>
        <p>
          <b>{loc.label}</b> <span className="muted">({mode})</span>
        </p>
        <div className="row">
          <button className="btn small" onClick={() => void useGps()}>
            <Icon name="pin" size={16} /> Použiť GPS
          </button>
          <select
            className="input select"
            value=""
            onChange={(e) => {
              const l = districtLocation(e.target.value)
              if (l) applyLoc(l)
            }}
          >
            <option value="">Vybrať mestskú časť…</option>
            {DISTRICTS.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="row">
          <input className="input" placeholder="Alebo zadaj adresu" value={addr} onChange={(e) => setAddr(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void searchAddr()} />
          <button className="btn small ghost" onClick={() => void searchAddr()}>
            Hľadať
          </button>
        </div>
        {locMsg && <p className="muted small">{locMsg}</p>}
      </div>

      {cloudConfigured && (
        <div className="panel">
          <h2 className="section-title">Súkromie</h2>
          <label className="switch">
            <input
              type="checkbox"
              checked={share}
              onChange={(e) => {
                setShare(e.target.checked)
                setShareEnabled(e.target.checked)
              }}
            />
            <span>Zapojiť sa do zberu dát: ukladať moje fotky anonymne na trénovanie modelu</span>
          </label>
        </div>
      )}

      <div className="panel">
        <details className="acc">
          <summary>Test presnosti rozpoznávania</summary>
          <EvalView data={data} />
        </details>
      </div>
    </div>
  )
}
