import { useEffect, useState } from 'react'
import type { ImageClassifier } from '../types'
import type { ClassMap, LabelMap } from '../ai/mapping'
import type { ClassInfo } from '../types'
import { availableClassifiers } from '../ai/classifiers'
import type { Item, PointTypeInfo, Variant } from './dictionary'

export interface AppData {
  labelMap: LabelMap
  labelSk: Record<string, string>
  classMap: ClassMap
  items: Item[]
  variants: Record<string, Variant>
  pointTypes: Record<string, PointTypeInfo>
  classifiers: ImageClassifier[]
}

const base = import.meta.env.BASE_URL

async function getJson<T>(name: string): Promise<T> {
  const r = await fetch(`${base}data/${name}`)
  if (!r.ok) throw new Error(`nepodarilo sa nacitat ${name}`)
  return r.json() as Promise<T>
}

// nacita staticke data (json) + dostupne klasifikatory
export function useAppData(): { data: AppData | null; error: string | null } {
  const [data, setData] = useState<AppData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [labelMap, labelSk, classMap, items, variants, pointTypes] = await Promise.all([
          getJson<LabelMap>('labelMappings.json'),
          getJson<Record<string, string>>('labelSk.json'),
          getJson<Record<string, ClassInfo>>('triedy.json'),
          getJson<Item[]>('polozky.json'),
          getJson<Record<string, Variant>>('varianty.json'),
          getJson<Record<string, PointTypeInfo>>('typy_zbernych_miest.json')
        ])
        // spojeny model potrebuje mapovania (trieda -> kategoria, imagenet label -> kategoria)
        const classifiers = await availableClassifiers(labelMap, classMap, items)
        if (cancelled) return
        setData({ labelMap, labelSk, classMap, items, variants, pointTypes, classifiers })
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return { data, error }
}
