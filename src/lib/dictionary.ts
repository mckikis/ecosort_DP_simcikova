// slovnik odpadov: vyhladavanie podla nazvu a varianty stavu (cisty/mokry/...)
import { normCategory } from '../categories'
import type { WasteCategory } from '../types'

export interface Item {
  id: string
  nazov: string
  synonyma: string[]
  kategoria: string
  trieda: string
  kam: string
  postup: string
  typy_miest: string[]
  mapa: boolean
  varianta: string
  poznamka: string
  strana: string
}

export interface VariantOption {
  text: string
  kategoria: string
  kam: string
  typy_miest: string[]
  zdroj?: string
}

export interface Variant {
  nazov: string
  otazka: string
  moznosti: VariantOption[]
}

export interface PointTypeInfo {
  nazov: string
  popis: string
  na_mape: boolean
  do_mapy?: string
}

// bez diakritiky a malymi pismenami, aby "ziarovka" nasla "Žiarovka"
export function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// skore: nizsie = lepsie, null = nenajdene
function score(item: Item, q: string): number | null {
  const name = norm(item.nazov)
  const syn = item.synonyma.map(norm)
  if (name === q) return 0
  if (name.startsWith(q)) return 1
  if (syn.some((s) => s === q)) return 2
  if (name.split(' ').some((w) => w.startsWith(q))) return 3
  if (syn.some((s) => s.startsWith(q) || s.split(' ').some((w) => w.startsWith(q)))) return 4
  if (name.includes(q)) return 5
  if (syn.some((s) => s.includes(q))) return 6
  // viac slov: vsetky musia byt niekde v nazve alebo synonymach
  const words = q.split(' ').filter((w) => w.length > 1)
  if (words.length > 1) {
    const hay = [name, ...syn].join(' ')
    if (words.every((w) => hay.includes(w))) return 7
  }
  return null
}

export function searchItems(items: Item[], query: string, limit = 12): Item[] {
  const q = norm(query)
  if (q.length < 2) return []
  return items
    .map((it) => ({ it, s: score(it, q) }))
    .filter((x): x is { it: Item; s: number } => x.s !== null)
    .sort((a, b) => a.s - b.s || a.it.nazov.localeCompare(b.it.nazov, 'sk'))
    .slice(0, limit)
    .map((x) => x.it)
}

// polozka zo slovnika pre triedu vlastneho modelu (napr. pet_flasa), ak existuje
export function itemForClass(items: Item[], classId: string): Item | undefined {
  if (!classId) return undefined
  return items.find((i) => i.trieda === classId)
}

// polozka podla id (napr. P001), ak existuje
export function itemById(items: Item[], id: string | undefined): Item | undefined {
  if (!id) return undefined
  return items.find((i) => i.id === id)
}

export function itemCategory(it: Item): WasteCategory {
  return normCategory(it.kategoria)
}
