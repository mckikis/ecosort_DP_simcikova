import type { ImageClassifier, Outcome } from '../types'
import { CATEGORY_INFO } from '../categories'
import { resolveCategory, type ClassMap, type LabelMap } from './mapping'

export interface PipelineData {
  labelMap: LabelMap
  classMap?: ClassMap
  labelSk?: Record<string, string>
}

export interface PipelineDeps {
  // injektovatelne kvoli testom
  now?: () => number
}

// cely postup: obrazok -> klasifikator -> mapovanie na kategoriu
export async function analyze(
  canvas: HTMLCanvasElement,
  classifier: ImageClassifier,
  data: PipelineData,
  deps: PipelineDeps = {}
): Promise<Outcome> {
  const now = deps.now ?? (() => performance.now())
  const start = now()
  const predictions = await classifier.classify(canvas)
  const r = resolveCategory(predictions, data.labelMap, classifier.returnsCategories, undefined, data.classMap, data.labelSk)

  // nazov a polozku moze dodat sam model (AI), inak sa berie z tried / prekladu
  const used = predictions.find((p) => p.label === r.label)
  return {
    category: r.category,
    topLabel: r.label,
    displayName: used?.name || r.name || CATEGORY_INFO[r.category].name,
    classId: r.classId,
    itemId: used?.itemId,
    confidence: r.confidence,
    predictions,
    classifierId: classifier.id,
    timeMs: Math.round(now() - start)
  }
}
