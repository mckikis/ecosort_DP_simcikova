import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppData } from '../lib/useAppData'
import type { Outcome, ScanStatus } from '../types'
import { analyze } from '../ai/pipeline'
import { SYMBOL_CATEGORIES, SYMBOLS, detectSymbol, type SymbolHit } from '../ai/symbols'
import { fileToCanvas } from '../lib/image'
import { readText } from '../ai/ocr'
import { db } from '../lib/db'
import { friendlyError } from '../lib/errors'
import { itemById, itemForClass, type Item } from '../lib/dictionary'
import { saveScan, setScanStatus } from '../lib/scans'
import { verdictFromCategory, verdictFromItem, verdictFromOption, type Verdict } from '../lib/verdict'
import type { UserLocation } from '../lib/location'
import Icon from './Icon'
import VerdictCard from './VerdictCard'
import VariantBlock from './VariantBlock'
import SearchPanel from './SearchPanel'

interface Result {
  id: number | null
  outcome: Outcome
  preview: string
  canvas: HTMLCanvasElement
  full: Blob | null
  item?: Item
  symbol: SymbolHit | null
  symbolState: 'none' | 'searching' | 'found'
  variantIdx: number | null
  feedback: 'spravne' | 'nespravne' | null
}

const base = import.meta.env.BASE_URL

function buildVerdict(r: Result, data: AppData): Verdict {
  const o = r.outcome
  const variant = r.item?.varianta ? data.variants[r.item.varianta] : undefined
  if (variant && r.variantIdx !== null) return verdictFromOption(variant.moznosti[r.variantIdx], o.displayName)
  if (r.symbol) {
    return verdictFromCategory(o.category, o.displayName, `Na základe recyklačného symbolu ${r.symbol.code}.`)
  }
  if (r.item && o.category !== 'PLAST_ZALOHOVANE') return verdictFromItem(r.item, o.displayName)
  return verdictFromCategory(o.category, o.displayName)
}

export default function ScanView({
  data,
  clfIndex,
  loc,
  pendingFile,
  clearPending
}: {
  data: AppData
  clfIndex: number
  loc: UserLocation
  pendingFile: File | null
  clearPending: () => void
}) {
  const camRef = useRef<HTMLInputElement>(null)
  const galRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ocr, setOcr] = useState<string | null>(null)
  const [showUnknown, setShowUnknown] = useState(false)
  const [focusSignal, setFocusSignal] = useState(0)
  const runRef = useRef(0)
  const idRef = useRef<number | null>(null)
  const classifier = data.classifiers[Math.min(clfIndex, data.classifiers.length - 1)]

  const applySymbol = useCallback((hit: SymbolHit, runId: number) => {
    if (runRef.current !== runId) return
    setResult((r) => {
      if (!r) return r
      const outcome = { ...r.outcome, category: hit.category }
      return { ...r, outcome, symbol: hit, symbolState: 'found', variantIdx: null }
    })
    if (idRef.current) void db.history.update(idRef.current, { category: hit.category, symbol: hit.code })
  }, [])

  const onFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return
      const runId = ++runRef.current
      setError(null)
      setOcr(null)
      setShowUnknown(false)
      try {
        setBusy('Analyzujem obrázok… Prvýkrát to môže trvať dlhšie.')
        const canvas = await fileToCanvas(file)
        const outcome = await analyze(canvas, classifier, data)
        const unknown = outcome.category === 'NEZNAME'
        const status: ScanStatus = unknown ? 'nerozpoznane' : 'bez_hodnotenia'
        let id: number | null = null
        let full: Blob | null = null
        idRef.current = null
        try {
          const saved = await saveScan(canvas, {
            category: outcome.category,
            label: outcome.displayName,
            confidence: outcome.confidence,
            classifier: outcome.classifierId,
            status
          })
          id = saved.id
          full = saved.full
          idRef.current = id
        } catch {
          // historia sa nepodarila ulozit (napr. sukromny rezim), appka ide dalej
        }
        const preview = full ? URL.createObjectURL(full) : canvas.toDataURL('image/jpeg', 0.7)
        const eligible = !unknown && SYMBOL_CATEGORIES.includes(outcome.category)
        setResult({
          id,
          outcome,
          preview,
          canvas,
          full,
          item: itemById(data.items, outcome.itemId) ?? itemForClass(data.items, outcome.classId),
          symbol: null,
          symbolState: eligible ? 'searching' : 'none',
          variantIdx: null,
          feedback: null
        })
        if (unknown) setShowUnknown(true)
        setBusy(null)
        if (eligible) {
          const hit = await detectSymbol(canvas)
          if (runRef.current !== runId) return
          if (hit) applySymbol(hit, runId)
          else setResult((r) => (r && runRef.current === runId ? { ...r, symbolState: 'none' } : r))
        }
      } catch (e) {
        setError(friendlyError(e))
      } finally {
        setBusy(null)
      }
    },
    [applySymbol, classifier, data]
  )

  // fotka vybrana na domovskej obrazovke
  useEffect(() => {
    if (pendingFile) {
      void onFile(pendingFile)
      clearPending()
    }
  }, [pendingFile, clearPending, onFile])

  function reset() {
    runRef.current++
    if (result?.preview.startsWith('blob:')) URL.revokeObjectURL(result.preview)
    setResult(null)
    setShowUnknown(false)
    setOcr(null)
    setError(null)
  }

  async function onFeedback(s: 'spravne' | 'nespravne') {
    if (!result) return
    setResult({ ...result, feedback: s })
    if (result.id && result.full) await setScanStatus(result.id, s, result.full)
  }

  async function onOcr() {
    if (!result) return
    setBusy('Čítam text z obalu (OCR)…')
    try {
      setOcr((await readText(result.canvas)) || '(text sa nepodarilo prečítať)')
    } catch (e) {
      setOcr('OCR zlyhalo: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setBusy(null)
    }
  }

  const pickers = (
    <>
      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = '' }} />
      <input ref={galRef} type="file" accept="image/*" hidden onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = '' }} />
    </>
  )

  // ---------- uvodna obrazovka skenovania ----------
  if (!result) {
    return (
      <div>
        {pickers}
        <div className="panel scan-panel">
          <div className="scan-icon">
            <Icon name="scan" size={46} stroke={1.3} />
          </div>
          <h2>Odfotiť odpad</h2>
          <p className="muted">Zisti, kam patrí a kde ho vyhodiť</p>
          <div className="row">
            <button className="btn" disabled={!!busy} onClick={() => camRef.current?.click()}>
              <Icon name="camera" size={20} /> Odfotiť
            </button>
            <button className="btn ghost" disabled={!!busy} onClick={() => galRef.current?.click()}>
              <Icon name="gallery" size={20} /> Z galérie
            </button>
          </div>
          {busy && (
            <p className="busy" role="status">
              <span className="spinner" aria-hidden="true" />
              <span>{busy}</span>
            </p>
          )}
          {error && <p className="err">Chyba: {error}</p>}
        </div>
        <div className="panel">
          <h3>Vyhľadať podľa názvu</h3>
          <SearchPanel data={data} loc={loc} />
        </div>
      </div>
    )
  }

  // ---------- vysledok ----------
  const o = result.outcome
  const unknown = o.category === 'NEZNAME'
  const verdict = buildVerdict(result, data)
  const variant = result.item?.varianta ? data.variants[result.item.varianta] : undefined
  const meta = `Istota ${(o.confidence * 100).toFixed(0)} %`

  return (
    <div>
      {pickers}
      <button className="link-back" onClick={reset}>
        <Icon name="back" size={18} /> Nový sken
      </button>

      {unknown ? (
        <div className="panel">
          <img className="preview" src={result.preview} alt="fotka odpadu" />
          <h2>Nerozpoznané</h2>
          <p className="muted">Toto neviem spoľahlivo určiť. Vyhľadaj odpad podľa názvu alebo skús odfotiť znova.</p>
          <SearchPanel data={data} loc={loc} focusSignal={focusSignal} />
        </div>
      ) : (
        <VerdictCard v={verdict} pointTypes={data.pointTypes} loc={loc} photo={result.preview} meta={meta}>
          {result.symbolState === 'searching' && <p className="muted small">Hľadám recyklačný symbol na obale…</p>}
          {result.symbol === null && result.symbolState === 'none' && SYMBOL_CATEGORIES.includes(o.category) && (
            <details className="symbols">
              <summary>Vidíš na obale recyklačný symbol? Vyber ho</summary>
              <div className="symbol-grid">
                {SYMBOLS.map((g) => (
                  <button
                    key={g.file}
                    className="symbol-btn"
                    onClick={() => applySymbol({ code: g.code, category: g.category }, runRef.current)}
                  >
                    <img src={`${base}recycleSymbols/${g.file}`} alt={g.label} />
                    <span>{g.label}</span>
                  </button>
                ))}
              </div>
            </details>
          )}

          {variant && <VariantBlock variant={variant} picked={result.variantIdx} onPick={(i) => setResult({ ...result, variantIdx: i })} />}

          {(o.category === 'BATERIA' || o.category === 'ZIAROVKA') && (
            <div className="box">
              <button className="btn small ghost" disabled={!!busy} onClick={() => void onOcr()}>
                Prečítať text z obalu (OCR)
              </button>
              {busy && (
            <p className="busy" role="status">
              <span className="spinner" aria-hidden="true" />
              <span>{busy}</span>
            </p>
          )}
              {ocr && <pre className="ocr">{ocr}</pre>}
            </div>
          )}

          <div className="feedback">
            <div className="label">Správne rozpoznanie?</div>
            {result.feedback === null ? (
              <div className="row">
                <button className="btn small ok" onClick={() => void onFeedback('spravne')}>
                  <Icon name="check" size={16} /> Áno
                </button>
                <button className="btn small no" onClick={() => void onFeedback('nespravne')}>
                  <Icon name="close" size={16} /> Nie
                </button>
              </div>
            ) : result.feedback === 'spravne' ? (
              <p className="muted">Ďakujem, pomáhaš zlepšiť EcoSort.</p>
            ) : (
              <div>
                <p className="muted">Ďakujem za spätnú väzbu. Vyhľadaj odpad podľa názvu:</p>
                <SearchPanel data={data} loc={loc} />
              </div>
            )}
          </div>
        </VerdictCard>
      )}

      {showUnknown && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal">
            <h3>Toto neviem rozpoznať</h3>
            <p>Môžeš odpad vyhľadať podľa názvu alebo ho skúsiť odfotiť znova, bližšie a na jednoduchom pozadí.</p>
            <button
              className="btn"
              onClick={() => {
                setShowUnknown(false)
                setFocusSignal((n) => n + 1)
              }}
            >
              <Icon name="search" size={18} /> Vyhľadať podľa názvu
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                setShowUnknown(false)
                camRef.current?.click()
              }}
            >
              <Icon name="camera" size={18} /> Odfotiť znova
            </button>
            <button className="text-btn" onClick={() => setShowUnknown(false)}>
              Zavrieť
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
