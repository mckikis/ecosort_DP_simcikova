import type { Prediction } from '../types'
import { CATEGORIES } from '../types'
import { labelParts, type ClassMap, type LabelMap } from './mapping'

// vahy modelov pri spajani (sucet = 1). vlastny model pozna presne nase triedy, imagenet pozna vela beznych predmetov
export const W_CUSTOM = 0.6
export const W_IMAGENET = 0.4

const isCategory = (x: string) => (CATEGORIES as readonly string[]).includes(x)

interface Vote {
  mass: number // sucet pravdepodobnosti tried, ktore patria do kategorie
  label: string // najlepsia trieda / label v kategorii
  best: number
}

function collect(
  preds: Prediction[],
  toCategory: (label: string) => string | null
): { votes: Map<string, Vote>; total: number } {
  const votes = new Map<string, Vote>()
  let total = 0
  for (const p of preds) {
    const cat = toCategory(p.label)
    if (!cat) continue
    total += p.confidence
    const v = votes.get(cat) ?? { mass: 0, label: p.label, best: 0 }
    v.mass += p.confidence
    if (p.confidence > v.best) {
      v.best = p.confidence
      v.label = p.label
    }
    votes.set(cat, v)
  }
  return { votes, total }
}

// spoji vystupy dvoch modelov do jedneho zoznamu predikcii.
// kazdy model najprv prevedie svoje triedy na kategorie (pravdepodobnosti tried v kategorii sa scitaju),
// potom sa kategorie zvazia a normalizuju. label predikcie je najlepsia trieda danej kategorie:
// trieda vlastneho modelu (ma slovensky nazov), inak imagenet label.
export function fusePredictions(
  custom: Prediction[],
  imagenet: Prediction[],
  classMap: ClassMap,
  labelMap: LabelMap,
  wCustom = W_CUSTOM,
  wImagenet = W_IMAGENET
): Prediction[] {
  const c = collect(custom, (l) => {
    const raw = l.trim()
    const k = classMap[raw] ?? classMap[raw.toLowerCase()]
    return k && isCategory(k.kategoria) ? k.kategoria : null
  })
  const i = collect(imagenet, (l) => {
    for (const part of labelParts(l)) {
      const cat = labelMap[part]
      if (cat && isCategory(cat)) return cat
    }
    return null
  })
  // imagenet ma vplyv len podla toho, kolko jeho pravdepodobnosti sa da priradit k nasim kategoriam
  const denom = wCustom * c.total + wImagenet * i.total
  if (denom <= 0) return []
  const cats = new Set([...c.votes.keys(), ...i.votes.keys()])
  const out: Prediction[] = []
  for (const cat of cats) {
    const cv = c.votes.get(cat)
    const iv = i.votes.get(cat)
    const score = (wCustom * (cv?.mass ?? 0) + wImagenet * (iv?.mass ?? 0)) / denom
    // nazov predmetu: label toho modelu, ktory si je vo svojej odpovedi isteji (vlastny model pozna len nase triedy,
    // imagenet vie pomenovat aj predmety mimo nich, napr. notebook, ktory vlastny model zamiena za prehravac)
    const label = cv && (!iv || cv.best >= iv.best) ? cv.label : (iv as Vote).label
    out.push({ label, confidence: score })
  }
  return out.sort((a, b) => b.confidence - a.confidence)
}
