import type { ImageClassifier, Prediction } from '../types'
import { fusePredictions } from './ensemble'
import type { ClassMap, LabelMap } from './mapping'
import type { Item } from '../lib/dictionary'
import { AiClassifier } from './aiClassifier'

const baseUrl = import.meta.env.BASE_URL

// 1) baseline: predtrenovany mobilenet v2 (imagenet, 1000 tried), mapovanie na nase kategorie
export class MobileNetClassifier implements ImageClassifier {
  id = 'mobilenet'
  name = 'MobileNetV2 (predtrénovaný, ImageNet)'
  description = 'Zatiaľ beží len predtrénovaný model MobileNetV2 (ImageNet). Vlastný model ešte nie je pripojený.'
  returnsCategories = false
  private model: import('@tensorflow-models/mobilenet').MobileNet | null = null

  async load() {
    if (this.model) return
    const tf = await import('@tensorflow/tfjs')
    await tf.ready()
    const mobilenet = await import('@tensorflow-models/mobilenet')
    const custom = import.meta.env.VITE_MOBILENET_URL as string | undefined
    this.model = await mobilenet.load(
      custom ? { version: 2, alpha: 1.0, modelUrl: custom } : { version: 2, alpha: 1.0 }
    )
  }

  async classifyTop(source: HTMLCanvasElement, k: number): Promise<Prediction[]> {
    await this.load()
    const res = await this.model!.classify(source, k)
    return res.map((r) => ({ label: r.className, confidence: r.probability }))
  }

  classify(source: HTMLCanvasElement): Promise<Prediction[]> {
    return this.classifyTop(source, 5)
  }
}

// 2) vlastny model dotrenovany na odpad (transfer learning, training/train_colab.py)
// subory: public/models/ecosort/model.json + labels.json
export class CustomClassifier implements ImageClassifier {
  id = 'custom'
  name = 'Vlastný model (dotrénovaný MobileNetV2)'
  returnsCategories = true
  private model: import('@tensorflow/tfjs').LayersModel | null = null
  private labels: string[] = []

  static async isAvailable(): Promise<boolean> {
    try {
      const r = await fetch(`${baseUrl}models/ecosort/labels.json`, { cache: 'no-store' })
      if (!r.ok) return false
      // spa fallback moze vratit html, preto kontrolujeme json
      const j = await r.json()
      return Array.isArray(j) && j.length > 0
    } catch {
      return false
    }
  }

  async load() {
    if (this.model) return
    const tf = await import('@tensorflow/tfjs')
    await tf.ready()
    this.labels = await (await fetch(`${baseUrl}models/ecosort/labels.json`)).json()
    this.model = await tf.loadLayersModel(`${baseUrl}models/ecosort/model.json`)
  }

  async classifyTop(source: HTMLCanvasElement, k: number): Promise<Prediction[]> {
    await this.load()
    const tf = await import('@tensorflow/tfjs')
    const probs = tf.tidy(() => {
      // normalizacia je sucastou modelu (vrstva Rescaling), tu davame hodnoty 0..255
      const x = tf.image.resizeBilinear(tf.browser.fromPixels(source), [224, 224]).expandDims(0)
      return (this.model!.predict(x) as import('@tensorflow/tfjs').Tensor).squeeze()
    })
    const arr = Array.from(await probs.data())
    probs.dispose()
    return arr
      .map((p, i) => ({ label: this.labels[i] ?? String(i), confidence: p }))
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, k)
  }

  classify(source: HTMLCanvasElement): Promise<Prediction[]> {
    return this.classifyTop(source, 5)
  }
}

// 3) spojeny model: pouzivatel vidi jeden model, vnutri bezia oba (vlastny + imagenet) a vysledky sa zvazia
// (vahy v ai/ensemble.ts). ak by sa jeden z nich nepodarilo nacitat, pouzije sa druhy.
export class EnsembleClassifier implements ImageClassifier {
  id = 'ecosort'
  name = 'EcoSort model'
  description =
    'Spája vlastný model (MobileNetV2 dotrénovaný na fotkách odpadu) a predtrénovaný MobileNetV2 (ImageNet). Obe rozpoznania sa vyhodnotia spolu.'
  returnsCategories = true
  private failed = new Set<string>()

  constructor(
    private custom: CustomClassifier,
    private imagenet: MobileNetClassifier,
    private classMap: ClassMap,
    private labelMap: LabelMap
  ) {}

  async load() {
    await Promise.all([this.custom.load().catch(() => this.failed.add('custom')), this.imagenet.load().catch(() => this.failed.add('imagenet'))])
    if (this.failed.size === 2) throw new Error('nepodarilo sa nacitat ziadny model')
  }

  async classify(source: HTMLCanvasElement): Promise<Prediction[]> {
    await this.load()
    // postupne, nie naraz: obe siete bezia na rovnakom webgl kontexte
    const c = this.failed.has('custom') ? [] : await this.custom.classifyTop(source, 10)
    const i = this.failed.has('imagenet') ? [] : await this.imagenet.classifyTop(source, 10)
    return fusePredictions(c, i, this.classMap, this.labelMap)
  }
}

// zoznam klasifikatorov: prvy je predvoleny (AI model, ak je zapnuty), potom model v telefone
// (spojeny EcoSort model, vlastny model, ImageNet). ak vlastny model chyba, lokalny je len ImageNet.
// AI pri zlyhani (limit, offline) pada na prvy lokalny model.
export const USE_AI_DEFAULT = true

export async function availableClassifiers(
  labelMap: LabelMap,
  classMap: ClassMap,
  items: Item[] = []
): Promise<ImageClassifier[]> {
  const imagenet = new MobileNetClassifier()
  const local: ImageClassifier[] = [imagenet]
  if (await CustomClassifier.isAvailable()) {
    const custom = new CustomClassifier()
    local.splice(0, 1, new EnsembleClassifier(custom, imagenet, classMap, labelMap), custom, imagenet)
  }
  return USE_AI_DEFAULT ? [new AiClassifier(items, local[0]), ...local] : local
}
