import { useState } from 'react'
import type { AppData } from '../lib/useAppData'
import type { Item } from '../lib/dictionary'
import { verdictFromItem, verdictFromOption } from '../lib/verdict'
import type { UserLocation } from '../lib/location'
import { CATEGORY_INFO, normCategory } from '../categories'
import Icon from './Icon'
import VerdictCard from './VerdictCard'
import VariantBlock from './VariantBlock'

// detail polozky zo slovnika (po vyhladani podla nazvu); ak zalezi na stave (cisty / mokry ...), najprv sa opyta
export default function ItemDetail({ item, data, loc }: { item: Item; data: AppData; loc: UserLocation }) {
  const [picked, setPicked] = useState<number | null>(null)
  const variant = item.varianta ? data.variants[item.varianta] : undefined

  if (variant && picked === null) {
    const info = CATEGORY_INFO[normCategory(item.kategoria)]
    return (
      <div className="verdict">
        <div className="verdict-top" style={{ background: '#e7f0e4', color: '#24401c' }}>
          <div className="verdict-head">
            <div className="verdict-cat">
              <Icon name={info.icon} size={18} /> Podľa stavu
            </div>
            <h2>{item.nazov}</h2>
          </div>
        </div>
        <VariantBlock variant={variant} picked={picked} onPick={setPicked} />
      </div>
    )
  }

  const verdict = variant && picked !== null ? verdictFromOption(variant.moznosti[picked], item.nazov) : verdictFromItem(item)
  return (
    <VerdictCard v={verdict} pointTypes={data.pointTypes} loc={loc}>
      {variant && <VariantBlock variant={variant} picked={picked} onPick={setPicked} />}
    </VerdictCard>
  )
}
