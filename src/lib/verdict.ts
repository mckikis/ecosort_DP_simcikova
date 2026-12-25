// vysledok pre pouzivatela: kam odpad patri (z kategorie, polozky slovnika alebo vybranej varianty)
import { CATEGORY_INFO, normCategory } from '../categories'
import type { WasteCategory } from '../types'
import type { Item, PointTypeInfo, VariantOption } from './dictionary'

export interface Verdict {
  category: WasteCategory
  title: string
  where: string
  advice: string
  // typy zbernych miest, ktore sa maju ukazat na mape
  mapTypes: string[]
  // napr. "Na základe recyklačného symbolu PET 1"
  basis?: string
}

export function verdictFromCategory(category: WasteCategory, title: string, basis?: string): Verdict {
  const c = CATEGORY_INFO[category]
  return { category, title, where: c.where, advice: c.advice, mapTypes: c.mapTypes, basis }
}

export function verdictFromItem(it: Item, title?: string): Verdict {
  const category = normCategory(it.kategoria)
  const c = CATEGORY_INFO[category]
  return {
    category,
    title: title ?? it.nazov,
    where: it.kam || c.where,
    advice: it.postup || c.advice,
    mapTypes: it.typy_miest && it.typy_miest.length ? it.typy_miest : c.mapTypes
  }
}

export function verdictFromOption(opt: VariantOption, title: string): Verdict {
  const category = normCategory(opt.kategoria)
  const c = CATEGORY_INFO[category]
  return {
    category,
    title,
    where: opt.kam || c.where,
    advice: '',
    mapTypes: opt.typy_miest && opt.typy_miest.length ? opt.typy_miest : c.mapTypes
  }
}

// z typov miest necha len tie, ktore sa kresleju na mape (nie nadoby pri dome), a vrati ich nazvy
export function mapPlaceNames(types: string[], pointTypes: Record<string, PointTypeInfo>): string[] {
  const names: string[] = []
  for (const t of types) {
    const p = pointTypes[t]
    if (p && p.na_mape && !names.includes(p.nazov)) names.push(p.nazov)
  }
  return names
}
