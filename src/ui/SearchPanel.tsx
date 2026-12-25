import { useEffect, useMemo, useRef, useState } from 'react'
import type { AppData } from '../lib/useAppData'
import { searchItems, type Item } from '../lib/dictionary'
import { CATEGORY_INFO, normCategory, BIN } from '../categories'
import type { UserLocation } from '../lib/location'
import Icon from './Icon'
import ItemDetail from './ItemDetail'

// vyhladavanie odpadu podla nazvu v slovniku
export default function SearchPanel({
  data,
  loc,
  autoFocus,
  focusSignal
}: {
  data: AppData
  loc: UserLocation
  autoFocus?: boolean
  focusSignal?: number
}) {
  const [q, setQ] = useState('')
  const [item, setItem] = useState<Item | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const results = useMemo(() => searchItems(data.items, q), [data.items, q])

  useEffect(() => {
    if (autoFocus || focusSignal) inputRef.current?.focus()
  }, [autoFocus, focusSignal])

  if (item) {
    return (
      <div>
        <button className="link-back" onClick={() => setItem(null)}>
          <Icon name="back" size={18} /> Späť na vyhľadávanie
        </button>
        <ItemDetail item={item} data={data} loc={loc} />
      </div>
    )
  }

  return (
    <div className="search">
      <label className="search-box">
        <Icon name="search" size={20} />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Vyhľadaj odpad podľa názvu (napr. servítka)"
          enterKeyHint="search"
        />
        {q && (
          <button type="button" className="clear" onClick={() => setQ('')} aria-label="Vymazať">
            <Icon name="close" size={16} />
          </button>
        )}
      </label>
      {q.trim().length >= 2 && results.length === 0 && <p className="muted">Nič sa nenašlo. Skús iný názov alebo synonymum.</p>}
      <ul className="results">
        {results.map((it) => {
          const cat = normCategory(it.kategoria)
          const info = CATEGORY_INFO[cat]
          const dot = info.bin ? BIN[info.bin].color : '#4E9D3C'
          return (
            <li key={it.id}>
              <button onClick={() => setItem(it)}>
                <span className="dot" style={{ background: dot }} />
                <span className="r-name">{it.nazov}</span>
                <span className="r-cat">{info.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
