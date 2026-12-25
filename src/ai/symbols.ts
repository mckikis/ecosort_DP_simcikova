// recyklacne symboly: rozpoznanie z textu na obale (ocr) a z vyberu pouzivatela
import type { WasteCategory } from '../types'

export interface SymbolHit {
  // kratky popis symbolu, napr. "PET 1"
  code: string
  category: WasteCategory
}

const PLASTIC: Record<string, string> = {
  PET: 'PET 1',
  PETE: 'PET 1',
  HDPE: 'HDPE 2',
  'PE-HD': 'HDPE 2',
  PEHD: 'HDPE 2',
  PVC: 'PVC 3',
  LDPE: 'LDPE 4',
  'PE-LD': 'LDPE 4',
  PELD: 'LDPE 4'
}

// z textu precitaneho z obalu najde recyklacny symbol; nepouziva jednopismenove ani nejednoznacne skratky bez cisla
export function parseSymbols(text: string): SymbolHit | null {
  const t = text
    .toUpperCase()
    .replace(/[|\\]/g, ' ')
    .replace(/\s+/g, ' ')
  // zalohovane obaly
  if (/Z[AÁ]LOHOVAN[EÉ]/.test(t) || /ZALOHOVANE/.test(t)) return { code: 'Z (zálohované)', category: 'PLAST_ZALOHOVANE' }
  // napojove kartony C/PAP 81-84
  if (/\bC\s?\/\s?PAP\b/.test(t) || /\b8[1-4]\s?C\s?\/\s?PAP\b/.test(t)) return { code: 'C/PAP', category: 'NAPOJOVY_KARTON' }
  // kovy
  if (/\bALU\b/.test(t) || /\b41\s?ALU\b/.test(t)) return { code: 'ALU 41', category: 'KOV' }
  if (/\b40\s?FE\b/.test(t) || /\bFE\s?40\b/.test(t)) return { code: 'FE 40', category: 'KOV' }
  // plasty s nazvom
  for (const key of Object.keys(PLASTIC)) {
    const re = new RegExp('(^|[^A-Z])' + key.replace('-', '[- ]?') + '([^A-Z]|$)')
    if (re.test(t)) return { code: PLASTIC[key], category: 'PLAST' }
  }
  // PP a PS iba s cislom (inak ide o beznu skratku v texte)
  if (/\b0?5\s?PP\b/.test(t) || /\bPP\s?0?5\b/.test(t)) return { code: 'PP 5', category: 'PLAST' }
  if (/\b0?6\s?PS\b/.test(t) || /\bPS\s?0?6\b/.test(t)) return { code: 'PS 6', category: 'PLAST' }
  // sklo a papier iba s cislom
  if (/\b7[0-2]\s?GL\b/.test(t) || /\bGL\s?7[0-2]\b/.test(t)) return { code: 'GL 70-72', category: 'SKLO' }
  if (/\b2[0-2]\s?PAP\b/.test(t) || /\bPAP\s?2[0-2]\b/.test(t)) return { code: 'PAP 20-22', category: 'PAPIER' }
  return null
}

// jednotlive symboly, ktore pouzivatel vidi ako obrazky (public/recycleSymbols)
export interface SymbolInfo {
  file: string
  label: string
  category: WasteCategory
  code: string
}

export const SYMBOLS: SymbolInfo[] = [
  { file: 'plastic/plast_1_pet.png', label: 'PET 1', category: 'PLAST', code: 'PET 1' },
  { file: 'plastic/plast_2_hdpe.png', label: 'HDPE 2', category: 'PLAST', code: 'HDPE 2' },
  { file: 'plastic/plast_3_pvc.png', label: 'PVC 3', category: 'PLAST', code: 'PVC 3' },
  { file: 'plastic/plast_4_ldpe.png', label: 'LDPE 4', category: 'PLAST', code: 'LDPE 4' },
  { file: 'plastic/plast_5_pp.png', label: 'PP 5', category: 'PLAST', code: 'PP 5' },
  { file: 'plastic/plast_6_ps.png', label: 'PS 6', category: 'PLAST', code: 'PS 6' },
  { file: 'plastic/kov_40_fe.png', label: 'FE 40', category: 'KOV', code: 'FE 40' },
  { file: 'plastic/kov_41_alu.png', label: 'ALU 41', category: 'KOV', code: 'ALU 41' },
  { file: 'plastic/karton_81_cpap.png', label: 'C/PAP 81', category: 'NAPOJOVY_KARTON', code: 'C/PAP 81' },
  { file: 'plastic/karton_84_cpap.png', label: 'C/PAP 84', category: 'NAPOJOVY_KARTON', code: 'C/PAP 84' },
  { file: 'paper/papier_20_pap.png', label: 'PAP 20', category: 'PAPIER', code: 'PAP 20' },
  { file: 'paper/papier_21_pap.png', label: 'PAP 21', category: 'PAPIER', code: 'PAP 21' },
  { file: 'paper/papier_22_pap.png', label: 'PAP 22', category: 'PAPIER', code: 'PAP 22' },
  { file: 'glass/sklo_70_gl.png', label: 'GL 70', category: 'SKLO', code: 'GL 70' },
  { file: 'glass/sklo_71_gl.png', label: 'GL 71', category: 'SKLO', code: 'GL 71' },
  { file: 'glass/sklo_72_gl.png', label: 'GL 72', category: 'SKLO', code: 'GL 72' },
  { file: 'zalohovane/zaloha_z.png', label: 'Z', category: 'PLAST_ZALOHOVANE', code: 'Z (zálohovaný obal)' }
]

// kategorie, pri ktorych ma zmysel hladat alebo pytat sa na symbol
export const SYMBOL_CATEGORIES: WasteCategory[] = ['PLAST', 'KOV', 'NAPOJOVY_KARTON', 'PAPIER', 'SKLO', 'PLAST_ZALOHOVANE']

// ocr z obrazka: v texte na obale hlada symbol, vrati null ak nic nenajde alebo ocr zlyha / trva dlho
export async function detectSymbol(canvas: HTMLCanvasElement, timeoutMs = 25000): Promise<SymbolHit | null> {
  try {
    const { readText } = await import('./ocr')
    const text = await Promise.race<string | null>([
      readText(canvas, 'eng'),
      new Promise<null>((res) => setTimeout(() => res(null), timeoutMs))
    ])
    return text ? parseSymbols(text) : null
  } catch {
    return null
  }
}
