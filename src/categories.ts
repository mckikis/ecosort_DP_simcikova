import type { PointType, WasteCategory } from './types'

export type BinKey = 'zlta' | 'modra' | 'zelena' | 'hneda' | 'zmesova'

// farby nadob z navrhu
export const BIN: Record<BinKey, { name: string; color: string; text: string }> = {
  zlta: { name: 'Žltá nádoba', color: '#f1da75', text: '#3b3200' },
  modra: { name: 'Modrá nádoba', color: '#6a8fc6', text: '#ffffff' },
  zelena: { name: 'Zelená nádoba', color: '#5fb86b', text: '#ffffff' },
  hneda: { name: 'Hnedá nádoba', color: '#927e5d', text: '#ffffff' },
  zmesova: { name: 'Zmesový odpad', color: '#7d858c', text: '#ffffff' }
}

export type IconKey =
  | 'bottle'
  | 'can'
  | 'carton'
  | 'paper'
  | 'glass'
  | 'apple'
  | 'bin'
  | 'shirt'
  | 'zaloha'
  | 'battery'
  | 'laptop'
  | 'table'
  | 'bulb'
  | 'pill'
  | 'warning'
  | 'drop'
  | 'brick'
  | 'box'
  | 'question'

export interface CategoryInfo {
  name: string
  icon: IconKey
  // nadoba, do ktorej odpad patri (null = nepatri do bezneho kosa, ide na zberne miesto)
  bin: BinKey | null
  // kam s nim (kratko)
  where: string
  advice: string
  // typy zbernych miest (kluce z typy_zbernych_miest.json), ktore sa ukazu na mape
  mapTypes: string[]
}

export const CATEGORY_INFO: Record<WasteCategory, CategoryInfo> = {
  PLAST: {
    name: 'Plast',
    icon: 'bottle',
    bin: 'zlta',
    where: 'Žltá nádoba',
    advice: 'Obal vyprázdni a stlač. Do žltej nádoby patria spolu plasty, kovy a nápojové kartóny.',
    mapTypes: []
  },
  PLAST_ZALOHOVANE: {
    name: 'Zálohovaná fľaša alebo plechovka',
    icon: 'zaloha',
    bin: null,
    where: 'Odberné miesto zálohy',
    advice: 'Vráť ju v obchode do zálohomatu alebo na pokladni a dostaneš späť 0,15 €. Nestláčaj ju a nechaj čitateľný čiarový kód.',
    mapTypes: ['ZALOHA_MIESTO']
  },
  KOV: {
    name: 'Kov',
    icon: 'can',
    bin: 'zlta',
    where: 'Žltá nádoba',
    advice: 'Kovové obaly (plechovky, konzervy, alobal) patria v Bratislave do žltej nádoby spolu s plastmi.',
    mapTypes: []
  },
  NAPOJOVY_KARTON: {
    name: 'Nápojový kartón',
    icon: 'carton',
    bin: 'zlta',
    where: 'Žltá nádoba',
    advice: 'Nápojové kartóny (mlieko, džús) nepatria do papiera, ale do žltej nádoby spolu s plastmi a kovmi.',
    mapTypes: []
  },
  PAPIER: {
    name: 'Papier',
    icon: 'paper',
    bin: 'modra',
    where: 'Modrá nádoba',
    advice: 'Kartóny rozlož. Papier nesmie byť mastný ani mokrý.',
    mapTypes: []
  },
  SKLO: {
    name: 'Sklo',
    icon: 'glass',
    bin: 'zelena',
    where: 'Zelená nádoba',
    advice: 'Vyprázdni a vypláchni. Kovové vrchnáky daj do žltej nádoby. Zálohované sklenené fľaše vráť do obchodu.',
    mapTypes: []
  },
  BIO: {
    name: 'Bioodpad',
    icon: 'apple',
    bin: 'hneda',
    where: 'Hnedá nádoba alebo kompost',
    advice: 'Zvyšky ovocia, zeleniny a záhradný odpad. Bez plastov a mastných zvyškov.',
    mapTypes: []
  },
  ZMESOVY: {
    name: 'Zmesový odpad',
    icon: 'bin',
    bin: 'zmesova',
    where: 'Zmesový odpad',
    advice: 'Táto vec sa nedá recyklovať, patrí do bežného koša.',
    mapTypes: []
  },
  BATERIA: {
    name: 'Batérie',
    icon: 'battery',
    bin: null,
    where: 'Miesto spätného zberu batérií',
    advice: 'Batérie nikdy nehádž do koša. Odovzdaj ich v obchode, drogérii, v kontajneri alebo na zbernom dvore.',
    mapTypes: ['BATERIA_MIESTO', 'ZBERNY_DVOR', 'KOLO']
  },
  ZIAROVKA: {
    name: 'Svetelné zdroje',
    icon: 'bulb',
    bin: null,
    where: 'Predajňa svietidiel alebo zberný dvor',
    advice: 'Žiarivky, výbojky a LED odovzdaj v predajni svietidiel alebo na zbernom dvore. Klasické a halogénové žiarovky idú do zmesového odpadu.',
    mapTypes: ['SVIETIDLA_PREDAJNA', 'ZBERNY_DVOR']
  },
  ELEKTROODPAD: {
    name: 'Elektroodpad',
    icon: 'laptop',
    bin: null,
    where: 'Spätný zber, kontajner alebo zberný dvor',
    advice: 'Veľmi malé zariadenia (do 25 cm) patria do červeno-bielych kontajnerov, ostatné do predajne elektra (kus za kus) alebo na zberný dvor.',
    mapTypes: ['ELEKTRO_KONTAJNER', 'ELEKTRO_PREDAJNA', 'ZBERNY_DVOR']
  },
  TEXTIL: {
    name: 'Textil a obuv',
    icon: 'shirt',
    bin: null,
    where: 'Kontajner na textil',
    advice: 'Čisté a suché oblečenie a obuv vhoď v zaviazanom vreci do kontajnera na textil. Použiteľné veci môžeš aj darovať.',
    mapTypes: ['TEXTIL_KONTAJNER', 'SECONDHAND', 'KOLO']
  },
  LIEKY: {
    name: 'Lieky',
    icon: 'pill',
    bin: null,
    where: 'Lekáreň',
    advice: 'Nespotrebované lieky vráť do lekárne, nepatria do koša ani do záchoda.',
    mapTypes: ['LEKAREN']
  },
  NEBEZPECNY: {
    name: 'Nebezpečný odpad',
    icon: 'warning',
    bin: null,
    where: 'Zberný dvor',
    advice: 'Chémiu, farby a riedidlá odovzdaj v pôvodnom obale na zbernom dvore.',
    mapTypes: ['ZBERNY_DVOR']
  },
  JEDLY_OLEJ: {
    name: 'Jedlý olej a tuk',
    icon: 'drop',
    bin: null,
    where: 'Oranžová nádoba alebo čerpacia stanica',
    advice: 'Olej preced a nalej do uzavretej PET fľaše. Odovzdaj ho do oranžovej nádoby, na zbernom dvore alebo na vybranej čerpacej stanici.',
    mapTypes: ['OLEJ_NADOBA', 'OLEJ_CERPACIA', 'ZBERNY_DVOR']
  },
  VELKOOBJEMOVY: {
    name: 'Objemný odpad',
    icon: 'table',
    bin: null,
    where: 'Zberný dvor alebo KOLO',
    advice: 'Nábytok a iný veľký odpad odvez na zberný dvor, daruj ho alebo využi kalendárový zber a OLO Taxi.',
    mapTypes: ['ZBERNY_DVOR', 'KOLO', 'KALENDAROVY_ZBER']
  },
  STAVEBNY: {
    name: 'Drobný stavebný odpad',
    icon: 'brick',
    bin: null,
    where: 'Zberný dvor',
    advice: 'Drobný stavebný odpad bez nečistôt odovzdaj na zbernom dvore (spoplatnené podľa hmotnosti).',
    mapTypes: ['ZBERNY_DVOR']
  },
  OPATOVNE: {
    name: 'Na opätovné použitie',
    icon: 'box',
    bin: null,
    where: 'Darovať alebo KOLO',
    advice: 'Funkčné veci daruj, predaj alebo odovzdaj do reuse centra KOLO.',
    mapTypes: ['KOLO']
  },
  NEZNAME: {
    name: 'Nerozpoznané',
    icon: 'question',
    bin: null,
    where: '-',
    advice: 'Skús inú fotku: bližšie, na jednoduchom pozadí a pri dobrom svetle. Alebo vyhľadaj odpad podľa názvu.',
    mapTypes: []
  }
}

// kategoria zo slovnika (polozky.json) -> kategoria appky
export function normCategory(c: string): WasteCategory {
  if (c === 'ZALOHA') return 'PLAST_ZALOHOVANE'
  return (c in CATEGORY_INFO ? c : 'NEZNAME') as WasteCategory
}

export const POINT_TYPE_NAME: Record<PointType, string> = {
  ZBERNY_DVOR: 'Zberný dvor',
  LEKAREN: 'Lekáreň',
  OBCHOD_BATERIE: 'Obchod (batérie)',
  TEXTILNY_KONTAJNER: 'Kontajner na textil',
  RETURNOMAT: 'Zálohomat',
  VEREJNY_KONTAJNER: 'Kontajner'
}
