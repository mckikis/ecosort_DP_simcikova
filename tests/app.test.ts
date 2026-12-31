import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { resolveCategory } from '../src/ai/mapping'
import { analyze } from '../src/ai/pipeline'
import { fusePredictions } from '../src/ai/ensemble'
import { AiClassifier, replyToPredictions, type AiReply } from '../src/ai/aiClassifier'
import { parseSymbols, SYMBOLS } from '../src/ai/symbols'
import { itemById, itemForClass, norm, searchItems, type Item, type Variant } from '../src/lib/dictionary'
import { mapPlaceNames, verdictFromCategory, verdictFromItem, verdictFromOption } from '../src/lib/verdict'
import { CATEGORY_INFO, normCategory } from '../src/categories'
import { CATEGORIES, type ImageClassifier } from '../src/types'
import { nearestDistrict, districtLocation } from '../src/lib/location'
import items from '../public/data/polozky.json'
import variants from '../public/data/varianty.json'
import classes from '../public/data/triedy.json'
import pointTypes from '../public/data/typy_zbernych_miest.json'
import kategorie from '../public/data/kategorie.json'
import labelMap from '../public/data/labelMappings.json'
import labelSk from '../public/data/labelSk.json'
import { GUIDES } from '../src/data/guides'

const ITEMS = items as unknown as Item[]
const VARIANTS = variants as unknown as Record<string, Variant>

describe('slovnik', () => {
  it('norm odstrani diakritiku', () => {
    expect(norm('Žiarovka  – LED')).toBe('ziarovka led')
  })
  it('najde podla nazvu bez diakritiky', () => {
    const r = searchItems(ITEMS, 'ziarovka')
    expect(r.length).toBeGreaterThan(0)
    expect(r[0].nazov.toLowerCase()).toContain('žiarovka')
  })
  it('najde podla synonyma', () => {
    const r = searchItems(ITEMS, 'vreckovka')
    expect(r.some((i) => /vreckovk/i.test(i.nazov))).toBe(true)
  })
  it('kratky dotaz nic nevrati', () => {
    expect(searchItems(ITEMS, 'a')).toEqual([])
  })
  it('vsetky kategorie a varianty v slovniku existuju', () => {
    ITEMS.forEach((i) => {
      expect(CATEGORIES as readonly string[]).toContain(normCategory(i.kategoria))
      if (i.varianta) expect(VARIANTS[i.varianta], `${i.nazov} -> ${i.varianta}`).toBeTruthy()
      i.typy_miest.forEach((t) => expect((pointTypes as Record<string, unknown>)[t]).toBeTruthy())
    })
  })
  it('varianty maju platne kategorie a typy miest', () => {
    Object.values(VARIANTS).forEach((v) =>
      v.moznosti.forEach((o) => {
        expect(CATEGORIES as readonly string[]).toContain(normCategory(o.kategoria))
        o.typy_miest.forEach((t) => expect((pointTypes as Record<string, unknown>)[t]).toBeTruthy())
      })
    )
  })
  it('kazda trieda modelu ma platnu kategoriu', () => {
    Object.entries(classes as Record<string, { kategoria: string }>).forEach(([k, c]) => {
      expect(CATEGORIES as readonly string[], k).toContain(c.kategoria)
    })
  })
  it('kategorie z json maju info v appke', () => {
    Object.keys(kategorie).forEach((k) => expect(CATEGORY_INFO[normCategory(k)]).toBeTruthy())
  })
  it('polozka pre triedu', () => {
    expect(itemForClass(ITEMS, 'zubna_kefka')?.nazov).toMatch(/kefka/i)
    expect(itemForClass(ITEMS, '')).toBeUndefined()
  })
})

describe('preklad labelov', () => {
  it('kazdy imagenet label ma slovensky nazov', () => {
    Object.keys(labelMap).forEach((k) => expect((labelSk as Record<string, string>)[k], k).toBeTruthy())
  })
})

describe('vlastny model: triedy -> kategoria', () => {
  const cm = classes as Record<string, { kategoria: string; nazov: string }>
  it('mapuje id triedy na kategoriu a slovensky nazov', () => {
    const r = resolveCategory([{ label: 'pet_flasa', confidence: 0.9 }], {}, true, undefined, cm as never)
    expect(r.category).toBe('PLAST')
    expect(r.name).toBe('PET fľaša')
    expect(r.classId).toBe('pet_flasa')
  })
  it('plechovka je kov', () => {
    const r = resolveCategory([{ label: 'plechovka_napoj', confidence: 0.9 }], {}, true, undefined, cm as never)
    expect(r.category).toBe('KOV')
  })
  it('neznama trieda -> NEZNAME', () => {
    expect(resolveCategory([{ label: 'nieco', confidence: 0.9 }], {}, true, undefined, cm as never).category).toBe('NEZNAME')
  })
  it('imagenet dostane slovensky nazov', () => {
    const r = resolveCategory([{ label: 'banana', confidence: 0.8 }], labelMap, false, undefined, {}, labelSk)
    expect(r.name).toBe('banán')
  })
})

describe('pipeline s triedami', () => {
  const fake = (label: string): ImageClassifier => ({ id: 'c', name: 'c', returnsCategories: true, load: async () => undefined, classify: async () => [{ label, confidence: 0.9 }] })
  const canvas = { width: 10, height: 10, toDataURL: () => 'data:image/jpeg;base64,AAAA' } as unknown as HTMLCanvasElement
  const data = { labelMap, classMap: classes as never, labelSk }
  it('plechovka od napoja je kov', async () => {
    const o = await analyze(canvas, fake('plechovka_napoj'), data, { now: () => 0 })
    expect(o.category).toBe('KOV')
    expect(o.displayName).toBe('Plechovka od nápoja')
  })
  it('sprej je kov', async () => {
    const o = await analyze(canvas, fake('sprej_aerosol'), data, { now: () => 0 })
    expect(o.category).toBe('KOV')
  })
})

describe('recyklacne symboly', () => {
  it('PET', () => expect(parseSymbols('1 PET\nHDPE')?.category).toBe('PLAST'))
  it('PET kod', () => expect(parseSymbols('triedit PET 1')?.code).toBe('PET 1'))
  it('ALU', () => expect(parseSymbols('200 ml ALU 41')).toMatchObject({ category: 'KOV', code: 'ALU 41' }))
  it('FE s cislom', () => expect(parseSymbols('40 FE')?.category).toBe('KOV'))
  it('napojovy karton', () => expect(parseSymbols('81 C/PAP')?.category).toBe('NAPOJOVY_KARTON'))
  it('zalohovane', () => expect(parseSymbols('Z ZÁLOHOVANÉ')?.category).toBe('PLAST_ZALOHOVANE'))
  it('PP bez cisla sa ignoruje', () => expect(parseSymbols('PP')).toBeNull())
  it('PP s cislom', () => expect(parseSymbols('5 PP')?.category).toBe('PLAST'))
  it('sklo a papier s cislom', () => {
    expect(parseSymbols('GL 71')?.category).toBe('SKLO')
    expect(parseSymbols('21 PAP')?.category).toBe('PAPIER')
  })
  it('beznemu textu nic nepriradi', () => {
    expect(parseSymbols('Aqua, Glycerin, Parfum, Alcohol denat. 200 ml')).toBeNull()
    expect(parseSymbols('SPEAK PETER')).toBeNull()
  })
  it('symboly maju platne kategorie a existujuci subor', () => {
    expect(SYMBOLS.length).toBe(17)
    SYMBOLS.forEach((g) => existsSync(`public/recycleSymbols/${g.file}`) || (() => { throw new Error('chyba subor ' + g.file) })())
    SYMBOLS.forEach((g) => expect(CATEGORIES as readonly string[]).toContain(g.category))
  })
})

describe('vysledok pre pouzivatela', () => {
  it('kategoria -> nadoba a text', () => {
    const v = verdictFromCategory('PAPIER', 'Noviny')
    expect(v.where).toBe('Modrá nádoba')
    expect(CATEGORY_INFO.PAPIER.bin).toBe('modra')
  })
  it('bateria ide na mapu, plast nie', () => {
    expect(mapPlaceNames(CATEGORY_INFO.BATERIA.mapTypes, pointTypes as never).length).toBeGreaterThan(0)
    expect(mapPlaceNames(CATEGORY_INFO.PLAST.mapTypes, pointTypes as never)).toEqual([])
  })
  it('nadoby pri dome sa na mape neukazuju', () => {
    expect(mapPlaceNames(['NADOBA_ZLTA', 'LEKAREN'], pointTypes as never)).toEqual(['Lekáreň'])
  })
  it('servitka: varianta zmeni kategoriu', () => {
    const it = ITEMS.find((i) => i.varianta === 'V_SERVITKA')!
    const v = VARIANTS[it.varianta]
    const vBio = verdictFromOption(v.moznosti[0], it.nazov)
    const vMix = verdictFromOption(v.moznosti[1], it.nazov)
    expect(vBio.category).toBe('BIO')
    expect(vMix.category).toBe('ZMESOVY')
    expect(verdictFromItem(it).title).toBe(it.nazov)
  })
})

describe('poloha', () => {
  it('najblizsia mestska cast', () => {
    expect(nearestDistrict(48.12, 17.11)).toBe('Petržalka')
    expect(nearestDistrict(48.19, 17.04)).toMatch(/Dúbravka|Lamač/)
    expect(nearestDistrict(40, 10)).toContain(',')
  })
  it('rucna mestska cast', () => {
    expect(districtLocation('Dúbravka')?.mode).toBe('manual')
    expect(districtLocation('xyz')).toBeNull()
  })
})

describe('navody', () => {
  it('kazdy navod ma obsah a platne typy miest', () => {
    GUIDES.forEach((g) => {
      expect(g.yes.length).toBeGreaterThan(0)
      expect(g.no.length).toBeGreaterThan(0)
      g.mapTypes.forEach((t) => expect((pointTypes as Record<string, unknown>)[t], g.id + ' ' + t).toBeTruthy())
    })
  })
})

describe('spojeny model (vlastny + imagenet)', () => {
  const cm = classes as never
  const fuse = (c: { label: string; confidence: number }[], i: { label: string; confidence: number }[]) => fusePredictions(c, i, cm, labelMap)
  it('ked sa oba zhodnu, vyhra ich kategoria a label je trieda vlastneho modelu', () => {
    const p = fuse([{ label: 'pet_flasa', confidence: 0.8 }, { label: 'plastova_miska', confidence: 0.1 }], [{ label: 'water bottle', confidence: 0.7 }])
    expect(p[0].label).toBe('pet_flasa')
    const r = resolveCategory(p, labelMap, true, undefined, cm, labelSk)
    expect(r.category).toBe('PLAST')
    expect(r.name).toBe('PET fľaša')
  })
  it('imagenet pomoze, ked si je vlastny model neisty alebo nepozna predmet', () => {
    const p = fuse([{ label: 'mys', confidence: 0.5 }], [{ label: 'banana', confidence: 0.9 }])
    const r = resolveCategory(p, labelMap, true, undefined, cm, labelSk)
    expect(r.category).toBe('BIO')
    expect(r.name).toBe('banán')
  })
  it('vlastny model vyhra, ked je jasny a imagenet nevie nic mapovat', () => {
    const p = fuse([{ label: 'konzerva', confidence: 0.9 }], [{ label: 'web site', confidence: 0.9 }])
    expect(resolveCategory(p, labelMap, true, undefined, cm, labelSk).category).toBe('KOV')
    expect(p[0].confidence).toBeCloseTo(1, 5)
  })
  it('notebook: imagenet pomenuje predmet, ktory vlastny model zamenil za prehravac', () => {
    const p = fuse([{ label: 'prehravac', confidence: 0.55 }], [{ label: 'laptop, laptop computer', confidence: 0.85 }])
    const r = resolveCategory(p, labelMap, true, undefined, cm, labelSk)
    expect(r.category).toBe('ELEKTROODPAD')
    expect(r.name).toBe('notebook')
  })
  it('imagenet notebook je pocitac, nie papier', () => {
    const r = resolveCategory([{ label: 'notebook, notebook computer', confidence: 0.9 }], labelMap, false, undefined, {}, labelSk)
    expect(r.category).toBe('ELEKTROODPAD')
    expect(r.name).toBe('notebook')
  })
  it('istoty kategorii dava dokopy 1', () => {
    const p = fuse([{ label: 'pet_flasa', confidence: 0.5 }, { label: 'noviny', confidence: 0.3 }], [{ label: 'beer bottle', confidence: 0.6 }])
    expect(p.reduce((s, x) => s + x.confidence, 0)).toBeCloseTo(1, 5)
  })
  it('bez platnych predikcii nic nevrati a vysledok je NEZNAME', () => {
    const p = fuse([{ label: 'neexistuje', confidence: 0.9 }], [{ label: 'web site', confidence: 0.9 }])
    expect(p).toEqual([])
    expect(resolveCategory(p, labelMap, true, undefined, cm, labelSk).category).toBe('NEZNAME')
  })
})

describe('AI model (gemini)', () => {
  const its = items as unknown as Item[]
  const canvas = { width: 10, height: 10, toDataURL: () => 'data:image/jpeg;base64,AAAA' } as unknown as HTMLCanvasElement
  const local: ImageClassifier = {
    id: 'ecosort',
    name: 'lokalny',
    returnsCategories: true,
    async load() {},
    async classify() {
      return [{ label: 'SKLO', confidence: 0.7 }]
    }
  }
  const ok = (r: AiReply) => async () => r

  it('polozka zo slovnika urcuje kategoriu a nazov', async () => {
    const it0 = its.find((i) => i.kategoria === 'BATERIA')!
    const clf = new AiClassifier(its, local, ok({ nazov: 'autobatéria', polozka_id: it0.id, kategoria: 'ZMESOVY', istota: 0.9 }) as never)
    const o = await analyze(canvas, clf, { labelMap, classMap: classes as never, labelSk })
    expect(o.category).toBe('BATERIA')
    expect(o.displayName).toBe('autobatéria')
    expect(o.itemId).toBe(it0.id)
    expect(itemById(its, o.itemId)?.id).toBe(it0.id)
    expect(o.classifierId).toBe('gemini')
  })

  it('bez polozky sa berie kategoria od AI a volny nazov', () => {
    const p = replyToPredictions({ nazov: 'servítka', polozka_id: null, kategoria: 'papier', istota: 0.8 }, its)
    expect(p[0]).toMatchObject({ label: 'PAPIER', name: 'servítka', confidence: 0.8 })
  })

  it('neplatna kategoria alebo id nerozbije nic', () => {
    const p = replyToPredictions({ nazov: '', polozka_id: 'XXX', kategoria: 'nieco', istota: 7 }, its)
    expect(p[0].label).toBe('NEZNAME')
    expect(p[0].confidence).toBe(1)
    expect(p[0].itemId).toBeUndefined()
  })

  it('pri zlyhani AI pouzije lokalny model a zapise to do id', async () => {
    const clf = new AiClassifier(its, local, (async () => {
      throw new Error('429')
    }) as never)
    const o = await analyze(canvas, clf, { labelMap, classMap: classes as never, labelSk })
    expect(o.category).toBe('SKLO')
    expect(o.classifierId).toBe('gemini-zlyhalo+ecosort')
  })

  it('bez zalozneho modelu sa chyba prenesie', async () => {
    const clf = new AiClassifier(its, undefined, (async () => {
      throw new Error('offline')
    }) as never)
    await expect(clf.classify(canvas)).rejects.toThrow('offline')
  })
})
