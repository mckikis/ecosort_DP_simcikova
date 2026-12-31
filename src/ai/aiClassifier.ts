// AI model (Gemini cez supabase edge function) ako predvoleny klasifikator.
// kluc k AI nie je v appke, drzi ho edge function (navod: AI_MODEL_NAVOD.md)
import { CATEGORIES, type ImageClassifier, type Prediction, type WasteCategory } from '../types'
import { callFunction } from '../lib/cloud'
import { itemById, itemCategory, type Item } from '../lib/dictionary'

export const AI_FUNCTION = 'ai-klasifikacia'

// odpoved edge function
export interface AiReply {
  nazov: string
  polozka_id: string | null
  kategoria: string
  istota: number
}

type Caller = (name: string, body: unknown) => Promise<unknown>

// zmensi obrazok na max 512 px a vrati jpeg v base64 (bez predpony data:)
export function canvasToJpegBase64(canvas: HTMLCanvasElement, maxSide = 512, quality = 0.8): string {
  const scale = Math.min(1, maxSide / Math.max(canvas.width, canvas.height))
  let src = canvas
  if (scale < 1) {
    src = document.createElement('canvas')
    src.width = Math.max(1, Math.round(canvas.width * scale))
    src.height = Math.max(1, Math.round(canvas.height * scale))
    src.getContext('2d')?.drawImage(canvas, 0, 0, src.width, src.height)
  }
  return src.toDataURL('image/jpeg', quality).split(',')[1] ?? ''
}

// odpoved AI -> predikcia, ktoru pozna pipeline (label = kategoria, nazov a polozka idu bokom)
export function replyToPredictions(reply: AiReply, items: Item[]): Prediction[] {
  const item = itemById(items, reply.polozka_id ?? undefined)
  const raw = String(reply.kategoria ?? '').toUpperCase()
  const known = (CATEGORIES as readonly string[]).includes(raw)
  // ak AI poznala polozku zo slovnika, kategoria sa berie od nej (je to nasa taxonomia)
  const category: WasteCategory = item ? itemCategory(item) : known ? (raw as WasteCategory) : 'NEZNAME'
  const conf = Math.max(0, Math.min(1, Number(reply.istota) || 0))
  const name = (reply.nazov ?? '').trim()
  return [{ label: category, confidence: conf, name: name || undefined, itemId: item?.id }]
}

export class AiClassifier implements ImageClassifier {
  name = 'AI model (Gemini)'
  description =
    'Fotku rozpozná AI model Gemini od Googlu: pomenuje predmet a zaradí ho do nášho triedenia. ' +
    'Fotka sa na rozpoznanie odošle na server (cez EcoSort). Ak AI nie je dostupná, použije sa model v telefóne.'
  returnsCategories = true
  evaluable = false
  private used = 'gemini'

  constructor(
    private items: Item[],
    private fallback?: ImageClassifier,
    private call: Caller = callFunction
  ) {}

  // id sa meni podla toho, ktory model naozaj odpovedal (uklada sa do historie scanov)
  get id(): string {
    return this.used
  }

  async load() {
    // nic sa nenacitava, model je na serveri
  }

  async classify(source: HTMLCanvasElement): Promise<Prediction[]> {
    try {
      const reply = (await this.call(AI_FUNCTION, { image: canvasToJpegBase64(source), mime: 'image/jpeg' })) as AiReply
      if (!reply || typeof reply.kategoria !== 'string') throw new Error('neplatna odpoved AI')
      this.used = 'gemini'
      return replyToPredictions(reply, this.items)
    } catch (e) {
      // limit volani, ziadny internet, chyba servera: appka ide dalej s modelom v telefone
      if (!this.fallback) throw e
      this.used = `gemini-zlyhalo+${this.fallback.id}`
      await this.fallback.load()
      return this.fallback.classify(source)
    }
  }
}
