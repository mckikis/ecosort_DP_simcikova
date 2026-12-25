// praca s historiou skenov: lokalne (indexeddb) + fotka v cloude
import { db, type HistoryItem } from './db'
import { moveScan, removeScanPhoto, uploadScan, type UploadMeta } from './cloud'
import type { ScanStatus } from '../types'

// canvas -> jpeg blob (voliteľne zmensi na maxSide)
export function canvasToBlob(canvas: HTMLCanvasElement, quality = 0.8, maxSide?: number): Promise<Blob> {
  let c = canvas
  if (maxSide && Math.max(canvas.width, canvas.height) > maxSide) {
    const k = maxSide / Math.max(canvas.width, canvas.height)
    c = document.createElement('canvas')
    c.width = Math.round(canvas.width * k)
    c.height = Math.round(canvas.height * k)
    c.getContext('2d')?.drawImage(canvas, 0, 0, c.width, c.height)
  }
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('fotku sa nepodarilo ulozit'))), 'image/jpeg', quality))
}

function metaOf(h: HistoryItem): UploadMeta {
  return { label: h.label, category: h.category, confidence: h.confidence, classifier: h.classifier, symbol: h.symbol }
}

export interface NewScan {
  category: string
  label: string
  confidence: number
  classifier: string
  status: ScanStatus
  symbol?: string
}

// ulozi scan do historie a (ak je povolene) odosle fotku do cloudu; vrati id zaznamu
export async function saveScan(canvas: HTMLCanvasElement, s: NewScan): Promise<{ id: number; full: Blob }> {
  const thumb = await canvasToBlob(canvas, 0.7, 480)
  const full = await canvasToBlob(canvas, 0.8)
  const id = (await db.history.add({ at: Date.now(), ...s, thumb })) as number
  void uploadScan(id, s.status, full, s).then((path) => {
    if (path) void db.history.update(id, { cloudPath: path })
  })
  return { id, full }
}

// zmena stavu (spravne / nespravne ...) a presun fotky do prislusneho priecinka
export async function setScanStatus(id: number, status: ScanStatus, full: Blob, patch: Partial<HistoryItem> = {}) {
  await db.history.update(id, { status, ...patch })
  const h = await db.history.get(id)
  if (!h) return
  const path = await moveScan(id, h.cloudPath, status, full, metaOf(h))
  if (path) await db.history.update(id, { cloudPath: path })
}

// zmaze jeden scan: zaznam, lokalnu fotku aj fotku v cloude
export async function deleteScan(id: number) {
  const h = await db.history.get(id)
  await db.history.delete(id)
  if (h?.cloudPath) await removeOrQueue(h.cloudPath)
}

export async function clearHistory() {
  const all = await db.history.toArray()
  await db.history.clear()
  for (const h of all) if (h.cloudPath) await removeOrQueue(h.cloudPath)
}

async function removeOrQueue(path: string) {
  const ok = await removeScanPhoto(path)
  if (!ok) await db.trash.put({ path })
}

// pri starte: dokonci mazanie, ktore predtym zlyhalo
export async function syncTrash() {
  const items = await db.trash.toArray()
  for (const t of items) {
    if (await removeScanPhoto(t.path)) await db.trash.delete(t.path)
  }
}
