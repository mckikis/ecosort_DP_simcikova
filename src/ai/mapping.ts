import { CATEGORIES, type ClassInfo, type Prediction, type WasteCategory } from '../types'

export type LabelMap = Record<string, string>
export type ClassMap = Record<string, ClassInfo>

export const MIN_CONFIDENCE = 0.1

// imagenet label vyzera ako "water bottle" alebo "pop bottle, soda bottle", synonyma oddelene ciarkou
export function labelParts(label: string): string[] {
  return label
    .toLowerCase()
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function isCategory(x: string): x is WasteCategory {
  return (CATEGORIES as readonly string[]).includes(x)
}

export interface Resolved {
  category: WasteCategory
  label: string
  confidence: number
  // id triedy vlastneho modelu (priecinok s fotkami), prazdne ak label je kategoria alebo imagenet
  classId: string
  // slovensky nazov z triedy / prekladu
  name: string
}

// vrati prvu predikciu (od najvyssej), ktora ma mapovanie a dost vysoku istotu
// returnsCategories = true pre vlastny model: label je id triedy (napr. pet_flasa) alebo priamo nazov kategorie
export function resolveCategory(
  predictions: Prediction[],
  map: LabelMap,
  returnsCategories: boolean,
  minConfidence = MIN_CONFIDENCE,
  classMap: ClassMap = {},
  labelSk: Record<string, string> = {}
): Resolved {
  const sorted = [...predictions].sort((a, b) => b.confidence - a.confidence)
  const top = sorted[0]
  for (const p of sorted) {
    if (p.confidence < minConfidence) break
    if (returnsCategories) {
      const raw = p.label.trim()
      const cls = classMap[raw] ?? classMap[raw.toLowerCase()]
      if (cls && isCategory(cls.kategoria)) {
        return { category: cls.kategoria, label: p.label, confidence: p.confidence, classId: raw, name: cls.nazov }
      }
      const up = raw.toUpperCase()
      if (isCategory(up)) return { category: up, label: p.label, confidence: p.confidence, classId: '', name: '' }
      // spojeny model (vlastny + imagenet) vracia aj imagenet labely, tie sa nizsie hladaju v mapovani
    }
    for (const part of labelParts(p.label)) {
      const cat = map[part]
      if (cat && isCategory(cat)) {
        return { category: cat, label: p.label, confidence: p.confidence, classId: '', name: labelSk[part] ?? '' }
      }
    }
  }
  return {
    category: 'NEZNAME',
    label: top ? top.label : '-',
    confidence: top ? top.confidence : 0,
    classId: '',
    name: ''
  }
}
