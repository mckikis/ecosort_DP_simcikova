// ukladanie fotiek do supabase storage (anonymne prihlasenie).
// navod: SUPABASE_NAVOD.md
import type { ScanStatus } from '../types'

// ---- vypinac zberu dat ----
// true  = fotky sa nahravaju (ak pouzivatel nevypol zdielanie)
// false = nic sa nenahrava a suhlas sa pouzivatelovi vobec nezobrazuje;
//         mazanie uz nahranych fotiek pouzivatelom ostava funkcne
export const COLLECT_PHOTOS = true

const BUCKET = 'scans'

// project url a publishable (anon) kluc su verejne udaje, bezpecnost robia pravidla v databaze (RLS)
const DEFAULT_URL = 'https://hwndqfhpvmupovmybzgu.supabase.co'
const DEFAULT_KEY = 'sb_publishable_cmcp3JLy0thLAbFRaMUlgg_Z_Tr7gpV'

// v .env.local moze byt cela adresa alebo len id projektu
function normUrl(v: string | undefined): string {
  const s = (v ?? '').trim()
  if (!s) return DEFAULT_URL
  return s.startsWith('http') ? s.replace(/\/+$/, '') : `https://${s}.supabase.co`
}

const url = normUrl(import.meta.env.VITE_SUPABASE_URL as string | undefined)
const anonKey = ((import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '').trim() || DEFAULT_KEY

// databaza je pripojena (mazanie funguje)
const cloudAvailable = Boolean(url && anonKey)
// nahravanie je aktivne
export const cloudConfigured = COLLECT_PHOTOS && cloudAvailable

const SHARE_KEY = 'ecosort_share_photos'

// predvolene zapnute zdielanie; pouzivatel to vidi na poslednej uvodnej obrazovke a moze vypnut v Info
export const DEFAULT_SHARE = true

export function getShareEnabled(): boolean {
  try {
    const v = localStorage.getItem(SHARE_KEY)
    return v === null ? DEFAULT_SHARE : v === '1'
  } catch {
    return DEFAULT_SHARE
  }
}

export function setShareEnabled(on: boolean) {
  try {
    localStorage.setItem(SHARE_KEY, on ? '1' : '0')
  } catch {
    // ignorujeme
  }
}

interface Cloud {
  sb: import('@supabase/supabase-js').SupabaseClient
  uid: string
  bucket: ReturnType<import('@supabase/supabase-js').SupabaseClient['storage']['from']>
}

let cloudPromise: Promise<Cloud | null> | null = null

async function getCloud(): Promise<Cloud | null> {
  if (!cloudAvailable) return null
  if (!cloudPromise) {
    cloudPromise = (async () => {
      try {
        const { createClient } = await import('@supabase/supabase-js')
        const sb = createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } })
        // anonymna relacia sa pamata v zariadeni, takze pouzivatel ma stale rovnake uid
        const { data: s } = await sb.auth.getSession()
        let uid = s.session?.user.id
        if (!uid) {
          const { data, error } = await sb.auth.signInAnonymously()
          if (error || !data.user) throw error ?? new Error('prihlasenie zlyhalo')
          uid = data.user.id
        }
        return { sb, uid, bucket: sb.storage.from(BUCKET) }
      } catch {
        cloudPromise = null
        return null
      }
    })()
  }
  return cloudPromise
}

// cesta objektu v buckete: stav/uid/id.jpg
export function scanPath(uid: string, status: ScanStatus, id: number | string): string {
  return `${status}/${uid}/${id}.jpg`
}

export interface UploadMeta {
  label: string
  category: string
  confidence: number
  classifier: string
  symbol?: string
}

function metaToObject(meta: UploadMeta): Record<string, string> {
  return {
    label: meta.label,
    category: meta.category,
    confidence: meta.confidence.toFixed(3),
    classifier: meta.classifier,
    symbol: meta.symbol ?? ''
  }
}

// nahra fotku do priecinka podla stavu; vrati cestu alebo null (zdielanie vypnute, offline)
export async function uploadScan(id: number, status: ScanStatus, blob: Blob, meta: UploadMeta): Promise<string | null> {
  if (!cloudConfigured || !getShareEnabled()) return null
  const c = await getCloud()
  if (!c) return null
  try {
    const path = scanPath(c.uid, status, id)
    const { error } = await c.bucket.upload(path, blob, {
      contentType: 'image/jpeg',
      upsert: true,
      metadata: metaToObject(meta)
    })
    return error ? null : path
  } catch {
    return null
  }
}

// zmena stavu = presun objektu do ineho priecinka (ak este nie je v cloude, nahra sa)
export async function moveScan(
  id: number,
  oldPath: string | undefined,
  status: ScanStatus,
  blob: Blob,
  meta: UploadMeta
): Promise<string | null> {
  if (!cloudConfigured || !getShareEnabled()) return oldPath ?? null
  const c = await getCloud()
  if (!c) return oldPath ?? null
  const next = scanPath(c.uid, status, id)
  if (oldPath === next) return next
  try {
    if (oldPath) {
      const { error } = await c.bucket.move(oldPath, next)
      if (!error) return next
    }
  } catch {
    // padneme na nahratie nizsie
  }
  const up = await uploadScan(id, status, blob, meta)
  if (up && oldPath && oldPath !== up) await removeScanPhoto(oldPath)
  return up ?? oldPath ?? null
}

// zmaze fotku z cloudu; vrati false ak sa nepodarilo (mala by sa skusit neskor)
export async function removeScanPhoto(path: string): Promise<boolean> {
  if (!cloudAvailable) return true
  const c = await getCloud()
  if (!c) return false
  try {
    // remove() nehlasi chybu, ak objekt neexistuje, takze "uz zmazane" je tiez uspech
    const { error } = await c.bucket.remove([path])
    return !error
  } catch {
    return false
  }
}

// zavola supabase edge function (anonymna relacia sa posiela automaticky); null = nedostupne
export async function callFunction<T>(name: string, body: unknown): Promise<T> {
  if (!cloudAvailable) throw new Error('cloud nie je nastaveny')
  const c = await getCloud()
  if (!c) throw new Error('cloud nie je dostupny')
  const { data, error } = await c.sb.functions.invoke(name, { body: body as Record<string, unknown> })
  if (error) throw error
  return data as T
}
