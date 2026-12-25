import Dexie, { type EntityTable } from 'dexie'
import type { ScanStatus } from '../types'

export interface HistoryItem {
  id?: number
  at: number
  category: string
  // slovensky nazov odpadu
  label: string
  confidence: number
  classifier: string
  // spravne / nespravne / nerozpoznane / bez_hodnotenia
  status?: ScanStatus
  // nahlad fotky (len v zariadeni pouzivatela)
  thumb?: Blob
  // cesta fotky v cloude, ak bola odoslana
  cloudPath?: string
  // text symbolu, na zaklade ktoreho bol odpad zaradeny
  symbol?: string
}

// fotky v cloude, ktore sa nepodarilo zmazat (napr. bez internetu) - zmazu sa pri dalsom spusteni
export interface TrashItem {
  path: string
}

// indexeddb: historia skenov, a fronta na mazanie, zostane v appke aj po zavreti
class EcoDb extends Dexie {
  history!: EntityTable<HistoryItem, 'id'>
  trash!: EntityTable<TrashItem, 'path'>
  constructor() {
    super('ecosort')
    this.version(1).stores({ history: '++id, at', userEans: 'ean' })
    this.version(2).stores({ history: '++id, at', userEans: 'ean', trash: 'path' })
    // verzia 3: tabulka s ean kodmi sa zrusila (funkcia zalohovych flias cez ean uz v appke nie je)
    this.version(3).stores({ history: '++id, at', userEans: null, trash: 'path' })
  }
}

export const db = new EcoDb()
