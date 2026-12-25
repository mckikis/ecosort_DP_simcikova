import type { Variant } from '../lib/dictionary'

// otazka na stav odpadu s tlacidlami (napr. servitka: cista / mokra ...)
export default function VariantBlock({ variant, picked, onPick }: { variant: Variant; picked: number | null; onPick: (i: number | null) => void }) {
  return (
    <div className="variant">
      <div className="variant-q">{variant.otazka}</div>
      <div className="variant-opts">
        {variant.moznosti.map((o, i) => (
          <button key={i} className={'chip-btn' + (picked === i ? ' on' : '')} onClick={() => onPick(picked === i ? null : i)}>
            {o.text}
          </button>
        ))}
      </div>
      {picked === null && <p className="muted small">Vyber, čo sa hodí, a ukážem ti, kam to patrí.</p>}
    </div>
  )
}
