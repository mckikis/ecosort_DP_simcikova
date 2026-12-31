// spolocne typy pre celu appku

export const CATEGORIES = [
  'PLAST',
  'PLAST_ZALOHOVANE',
  'KOV',
  'NAPOJOVY_KARTON',
  'PAPIER',
  'SKLO',
  'BIO',
  'ZMESOVY',
  'BATERIA',
  'ZIAROVKA',
  'ELEKTROODPAD',
  'TEXTIL',
  'LIEKY',
  'NEBEZPECNY',
  'JEDLY_OLEJ',
  'VELKOOBJEMOVY',
  'STAVEBNY',
  'OPATOVNE',
  'NEZNAME'
] as const

export type WasteCategory = (typeof CATEGORIES)[number]

export type PointType =
  | 'VEREJNY_KONTAJNER'
  | 'ZBERNY_DVOR'
  | 'LEKAREN'
  | 'OBCHOD_BATERIE'
  | 'TEXTILNY_KONTAJNER'
  | 'RETURNOMAT'

export interface CollectionPoint {
  id: string
  name: string
  type: PointType
  acceptedWasteTypes: string[]
  latitude: number
  longitude: number
  address: string
  openingHours: string
  // true = ukazkove data, nie realne miesto
  sample?: boolean
}

export interface PointWithDistance extends CollectionPoint {
  distanceKm: number
}

export interface Prediction {
  label: string
  confidence: number
  // slovensky nazov predmetu (napr. "servitka"), vyplna ho AI model
  name?: string
  // id polozky zo slovnika (polozky.json), ak ju AI model vedela priradit
  itemId?: string
}

// jeden klasifikator = jeden sposob ako z obrazka dostat zoznam predikcii
export interface ImageClassifier {
  id: string
  name: string
  // kratky popis pre pouzivatela (volitelny)
  description?: string
  // false = model sa nema pouzit v hromadnom teste presnosti (napr. AI kvoli limitu volani)
  evaluable?: boolean
  // true ak labely uz su nase triedy/kategorie (vlastny model), false ak treba mapovanie (imagenet)
  returnsCategories: boolean
  load(): Promise<void>
  classify(source: HTMLCanvasElement): Promise<Prediction[]>
}

// trieda z public/data/triedy.json (nazov priecinka s fotkami -> kategoria)
export interface ClassInfo {
  kategoria: string
  nazov: string
  fotiek?: number
  stav?: string
}

export interface Outcome {
  category: WasteCategory
  topLabel: string
  // slovensky nazov na zobrazenie (napr. "PET fľaša")
  displayName: string
  // id triedy vlastneho modelu (napr. pet_flasa), prazdne pri baseline
  classId: string
  // id polozky zo slovnika, ak ju urcil AI model
  itemId?: string
  confidence: number
  predictions: Prediction[]
  classifierId: string
  timeMs: number
}

// kde je scan v databaze zdielanych fotiek
export type ScanStatus = 'bez_hodnotenia' | 'spravne' | 'nespravne' | 'nerozpoznane'
