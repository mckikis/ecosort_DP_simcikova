// navody "ako triedit" pre domovsku obrazovku
import type { BinKey, IconKey } from '../categories'

export interface Guide {
  id: string
  title: string
  // kratky popis na dlazdici
  tile: string
  icon: IconKey
  bin: BinKey | null
  // farba pozadia hlavicky navodu a pruhu na dlazdici (hex); tu si ju mozes zmenit
  color: string
  // obrazky symbolov (cesta v public/recycleSymbols)
  symbols: { file: string; caption: string }[]
  // najdolezitejsie: co patri a co nepatri
  yes: string[]
  no: string[]
  // podrobnejsie informacie (rozbalovacie)
  details: { h: string; p: string }[]
  // kam to odniest (typy zbernych miest z typy_zbernych_miest.json, ktore sa ukazu na mape)
  mapTypes: string[]
  where: string
}

export const GUIDES: Guide[] = [
  {
    id: 'plast',
    title: 'Ako recyklovať plasty',
    tile: 'plasty',
    icon: 'bottle',
    bin: 'zlta',
    color: '#f1da75',
    symbols: [
      { file: 'plastic/plast_1_pet.png', caption: 'PET 1' },
      { file: 'plastic/plast_2_hdpe.png', caption: 'HDPE 2' },
      { file: 'plastic/plast_3_pvc.png', caption: 'PVC 3' },
      { file: 'plastic/plast_4_ldpe.png', caption: 'LDPE 4' },
      { file: 'plastic/plast_5_pp.png', caption: 'PP 5' },
      { file: 'plastic/plast_6_ps.png', caption: 'PS 6' },
      { file: 'plastic/karton_81_cpap.png', caption: 'C/PAP 81' },
      { file: 'plastic/karton_84_cpap.png', caption: 'C/PAP 84' },
      { file: 'plastic/kov_40_fe.png', caption: 'FE 40' },
      { file: 'plastic/kov_41_alu.png', caption: 'ALU 41' }
    ],
    yes: [
      'PET fľaše bez symbolu Z, fľaše od mlieka, oleja, octu, šampónov a čistiacich prostriedkov',
      'plastové sáčky, fólie a obaly z potravín (čipsy, cestoviny, sladkosti)',
      'téglik od jogurtu, vaničky, kelímky, viečka a tuby',
      'nápojové kartóny (mlieko, džús) – nie do papiera',
      'kovy: plechovky, konzervy, hliníková fólia zmotaná do gule, prázdne spreje'
    ],
    no: [
      'zálohované fľaše a plechovky so symbolom Z – vráť ich do obchodu',
      'kompostovateľný plast (symbol PLA, 7, BIO)',
      'gumové rukavice, hadice, molitan, vlhčené utierky',
      'plasty znečistené jedlom alebo mastnotou',
      'batérie, elektro a obaly s nebezpečným obsahom'
    ],
    details: [
      {
        h: 'Všetko v jednej nádobe',
        p: 'V Bratislave sa plasty, kovy a nápojové kartóny dávajú spolu do žltej nádoby alebo žltého vreca. Nemusíš ich triediť zvlášť.'
      },
      {
        h: 'Ako pripraviť obal',
        p: 'Obal vyprázdni, podľa potreby vypláchni a stlač, aby zabral menej miesta. Pri sprejoch ide do žltej len prázdna nádoba, nevyprázdnený sprej je nebezpečný odpad. Plastový vrchnák spreja oddeľ, obe časti idú do žltej.'
      },
      {
        h: 'Zubná kefka, tuba a kozmetika',
        p: 'Plastové obaly od kozmetiky, tuby a plastová zubná kefka patria do žltej. Kovové alebo sklenené časti oddeľ. Zubné kefky môžeš odovzdať aj v miestach zberu označených na mape.'
      },
      {
        h: 'Čo hľadať na obale',
        p: 'Recyklačný symbol s číslom 1 až 7 hovorí, z akého plastu obal je. Plasty 1 až 6 patria do žltej nádoby, symbol 7 s označením BIO alebo PLA je kompostovateľný plast a do žltej nepatrí.'
      }
    ],
    mapTypes: ['ZALOHA_MIESTO', 'ZUBNA_KEFKA_ZBER'],
    where: 'Žltá nádoba'
  },
  {
    id: 'papier',
    title: 'Ako recyklovať papier',
    tile: 'papier',
    icon: 'paper',
    bin: 'modra',
    color: '#6a8fc6',
    symbols: [
      { file: 'paper/papier_20_pap.png', caption: 'PAP 20' },
      { file: 'paper/papier_21_pap.png', caption: 'PAP 21' },
      { file: 'paper/papier_22_pap.png', caption: 'PAP 22' }
    ],
    yes: [
      'noviny, časopisy a reklamné letáky',
      'kancelársky papier, obálky (aj s okienkom), zošity',
      'kartónové krabice (rozložené), kartónové rolky, vajcové kartóny',
      'papierové tašky a obaly od potravín (suché a čisté)',
      'skartovaný papier – dá sa použiť aj ako výplň do škatúľ'
    ],
    no: [
      'mastný alebo mokrý papier, zašpinená pizza krabica',
      'zalaminovaný, povoskovaný alebo metalizovaný papier',
      'účtenky (termopapier) a použité papierové vreckovky',
      'nápojové kartóny – patria do žltej nádoby',
      'knihy – radšej do knižnice, antikvariátu alebo reuse centra KOLO'
    ],
    details: [
      {
        h: 'Papierový pohár na kávu',
        p: 'Rozhoduje symbol na pohári. Označenie PAP znamená papier, PLA (7, BIO) patrí do zmesového odpadu a pohár s označením PP, PE alebo PET patrí do plastov.'
      },
      {
        h: 'Kartóny a krabice',
        p: 'Krabice rozlož, aby zabrali menej miesta. Pizza krabicu daj do papiera len v čistej časti, zamastené kúsky idú do zmesového odpadu.'
      },
      {
        h: 'Mokrý papier',
        p: 'Nechaj ho vyschnúť. Ak nie je plesnivý, patrí do modrej nádoby, plesnivý ide do kompostu alebo zmesového odpadu.'
      }
    ],
    mapTypes: ['KNIZNE_MIESTO'],
    where: 'Modrá nádoba'
  },
  {
    id: 'sklo',
    title: 'Ako recyklovať sklo',
    tile: 'sklo',
    icon: 'glass',
    bin: 'zelena',
    color: '#5fb86b',
    symbols: [
      { file: 'glass/sklo_70_gl.png', caption: 'GL 70' },
      { file: 'glass/sklo_71_gl.png', caption: 'GL 71' },
      { file: 'glass/sklo_72_gl.png', caption: 'GL 72' }
    ],
    yes: [
      'sklenené fľaše od nápojov, olejov a octu (bez záloh)',
      'zaváraninové poháre bez viečka',
      'sklenené kozmetické nádobky a flakóny od parfumov',
      'črepy z okenného alebo tabuľového skla (zabalené)'
    ],
    no: [
      'keramika a porcelán (hrnčeky, taniere, obkladačky)',
      'varné a borosilikátové sklo (zapekacie misy)',
      'drôtené a lepené sklo, plexisklo, autosklo',
      'žiarovky a svetelné zdroje',
      'zálohované sklenené fľaše – vráť do obchodu'
    ],
    details: [
      {
        h: 'Prečo nie keramika',
        p: 'Keramika a porcelán sa taví pri inej teplote ako obalové sklo a znehodnotí celú dávku. Je to najčastejšia chyba pri triedení skla.'
      },
      {
        h: 'Mastná fľaša od oleja',
        p: 'Olej najprv preleje do PET fľaše na zber jedlého oleja. Prázdnu fľašu už neumývaj a daj ju do zelenej nádoby.'
      },
      {
        h: 'Kovové vrchnáky',
        p: 'Kovové vrchnáky zo zaváranín patria do žltej nádoby spolu s kovmi.'
      }
    ],
    mapTypes: ['OLEJ_NADOBA', 'ZBERNY_DVOR'],
    where: 'Zelená nádoba'
  },
  {
    id: 'bio',
    title: 'Ako recyklovať bioodpad',
    tile: 'bio',
    icon: 'apple',
    bin: 'hneda',
    color: '#927e5d',
    symbols: [],
    yes: [
      'šupky z ovocia a zeleniny, zvyšky jedla',
      'kávová usadenina, čajové vrecúška, vaječné škrupiny',
      'chlieb, pečivo, cestoviny, ryža',
      'záhradný odpad: tráva, lístie, konáriky, kvety, izbové rastliny bez črepníka',
      'kuchynský bioodpad v kompostovateľnom vrecku s označením OK compost'
    ],
    no: [
      'plasty vrátane „kompostovateľných“ vreciek bez certifikátu',
      'nylonové (lepené) čajové vrecúška',
      'cigaretové ohorky, vrecká z vysávača',
      'jedlý olej a tuk – zbiera sa osobitne',
      'kosti a mäso do domáceho kompostéra – tie patria len do hnedej nádoby'
    ],
    details: [
      {
        h: 'Kuchynský bioodpad',
        p: 'Zbieraj ho do kompostovateľného vrecka alebo papiera a vyhodíš ho do hnedej nádoby. Do kompostéra nedávaj mäso, mastné zvyšky ani uvarené jedlo.'
      },
      {
        h: 'Vianočný stromček',
        p: 'Živý stromček bez ozdôb, sieťky a kvetináča patrí do ohrádky na stromčeky alebo na zberný dvor. Zber je sezónny.'
      },
      {
        h: 'Popol, korok, vlasy',
        p: 'Vychladnutý popol z dreva, prírodný korok a nefarbené vlasy môžu ísť do kompostu.'
      }
    ],
    mapTypes: ['OHRADKA_STROMCEK', 'ZBERNY_DVOR'],
    where: 'Hnedá nádoba alebo kompost'
  },
  {
    id: 'textil',
    title: 'Ako odovzdať textil',
    tile: 'textil',
    icon: 'shirt',
    bin: null,
    color: '#c9a98a',
    symbols: [],
    yes: [
      'čisté a suché oblečenie, posteľná bielizeň, uteráky',
      'obuv zviazaná v páre',
      'textilné tašky, záclony, plyšové hračky (čisté)'
    ],
    no: [
      'mokrý, špinavý alebo znečistený textil',
      'použitá spodná bielizeň – zmesový odpad',
      'handry a roztrhané veci – zberný dvor alebo zmesový odpad'
    ],
    details: [
      {
        h: 'Ako na to',
        p: 'Textil vhoď v zaviazanom vreci do kontajnera na textil. Použiteľné veci môžeš darovať v second handoch, Červenom kríži alebo na swapoch.'
      }
    ],
    mapTypes: ['TEXTIL_KONTAJNER', 'SECONDHAND', 'KOLO'],
    where: 'Kontajner na textil'
  },
  {
    id: 'zaloha',
    title: 'Zálohované obaly',
    tile: 'záloha',
    icon: 'zaloha',
    bin: null,
    color: '#8fb8a0',
    symbols: [{ file: 'zalohovane/zaloha_z.png', caption: 'zálohovaný obal' }],
    yes: [
      'PET fľaše a plechovky so symbolom Z',
      'objem 0,1 až 3 litre'
    ],
    no: ['obaly bez symbolu Z – tie patria do žltej nádoby'],
    details: [
      {
        h: 'Koľko dostaneš',
        p: 'Za každý zálohovaný obal sa vracia 0,15 €. Obal odovzdáš v predajni v zálohomate alebo na pokladni.'
      },
      {
        h: 'Ako ich poznáš',
        p: 'Zálohovaný obal má na sebe symbol Z so šípkami. Ak ho appka na fotke nájde, zaradí obal ako zálohovaný.'
      }
    ],
    mapTypes: ['ZALOHA_MIESTO'],
    where: 'Odberné miesto zálohy'
  },
  {
    id: 'baterie',
    title: 'Batérie',
    tile: 'batérie',
    icon: 'battery',
    bin: null,
    color: '#e0a458',
    symbols: [],
    yes: [
      'tužkové a gombíkové batérie, nabíjateľné batérie',
      'powerbanky a batérie z notebookov, mobilov a kolobežiek (zberný dvor)',
      'autobatérie a väčšie akumulátory'
    ],
    no: ['akékoľvek batérie do zmesového odpadu alebo do žltej nádoby'],
    details: [
      {
        h: 'Kam s nimi',
        p: 'Do obchodu, supermarketu alebo drogérie, do zberných kontajnerov, do reuse centier KOLO. Väčšie akumulátory odnes na zberný dvor alebo do predajne s týmto sortimentom.'
      },
      {
        h: 'Prečo',
        p: 'Batérie obsahujú ťažké kovy a pri poškodení sa môžu vznietiť.'
      }
    ],
    mapTypes: ['BATERIA_MIESTO', 'ZBERNY_DVOR', 'KOLO'],
    where: 'Miesto spätného zberu batérií'
  },
  {
    id: 'elektro',
    title: 'Elektroodpad',
    tile: 'elektro',
    icon: 'laptop',
    bin: null,
    color: '#7f9cb0',
    symbols: [],
    yes: [
      'mobil, tablet, slúchadlá, myš, fotoaparát, MP3 prehrávač',
      'káble, nabíjačky, malé kuchynské spotrebiče',
      'TV, práčka, chladnička a iné veľké spotrebiče',
      'žiarivky, výbojky a LED svetelné zdroje'
    ],
    no: [
      'elektro v zmesovom odpade alebo žltej nádobe',
      'tonery a atramentové kazety – predajca alebo výkupca'
    ],
    details: [
      {
        h: 'Podľa veľkosti, nie podľa typu',
        p: 'Veľmi malé zariadenia do 25 cm patria do červeno-bielych kontajnerov na malý elektroodpad. Predajne elektra s plochou od 400 m² prijmú spotrebič kus za kus. Veľké spotrebiče odovzdaj na zbernom dvore.'
      },
      {
        h: 'Svetelné zdroje',
        p: 'Žiarivky, výbojky a LED odovzdaj v predajniach svietidiel alebo na zbernom dvore. Klasické a halogénové žiarovky patria do zmesového odpadu.'
      },
      {
        h: 'Funkčné spotrebiče',
        p: 'Ak ešte fungujú, daruj ich, predaj alebo odovzdaj do reuse centra KOLO.'
      }
    ],
    mapTypes: ['ELEKTRO_KONTAJNER', 'ELEKTRO_PREDAJNA', 'SVIETIDLA_PREDAJNA', 'ZBERNY_DVOR'],
    where: 'Spätný zber, kontajner alebo zberný dvor'
  },
  {
    id: 'objemny',
    title: 'Objemný odpad',
    tile: 'nábytok',
    icon: 'table',
    bin: null,
    color: '#a58b72',
    symbols: [],
    yes: [
      'nábytok, matrace, koberce, kočíky',
      'plastový nábytok, záhradný nábytok',
      'pneumatiky – v pneuservise alebo u predajcu',
      'drobný stavebný odpad bez nečistôt (spoplatnené)'
    ],
    no: ['nebezpečný odpad, azbest a tlakové nádoby – oprávnená firma'],
    details: [
      {
        h: 'Možnosti',
        p: 'Zberný dvor, reuse centrum KOLO (ak je vec zachovalá), kalendárový zber vo vašej časti a OLO Taxi na objednávku.'
      },
      {
        h: 'Nechceš to vyhodiť?',
        p: 'Zachovalý nábytok daruj alebo predaj. Niektoré obchody ponúkajú spätný odkup.'
      }
    ],
    mapTypes: ['ZBERNY_DVOR', 'KOLO', 'KALENDAROVY_ZBER', 'PNEUSERVIS'],
    where: 'Zberný dvor alebo KOLO'
  },
  {
    id: 'zmesovy',
    title: 'Zmesový odpad',
    tile: 'zmesový',
    icon: 'bin',
    bin: 'zmesova',
    color: '#7d858c',
    symbols: [],
    yes: [
      'hygienické potreby: plienky, vatové tyčinky, tampóny, vložky, vlhčené utierky',
      'cigaretové ohorky, žuvačka, prach z vysávača, kuchynská špongia',
      'keramika, porcelán, keramický hrnček, zrkadlo',
      'mastný alebo znečistený papier, termopapier (účtenky), zalaminovaný a povoskovaný papier',
      'guma, hadica, molitan, gumené rukavice',
      'sviečky, vosk, kontaktné šošovky, okuliare'
    ],
    no: [
      'čistý papier, sklo, plasty a kovy – tie patria do farebných nádob',
      'batérie, elektro a žiarovky',
      'lieky, chémia a farby'
    ],
    details: [
      {
        h: 'Časté chyby',
        p: 'Keramika a porcelán nepatria do skla. Účtenky z termopapiera nepatria do papiera. Pri pizzovom kartóne alebo vrecku od popcornu rozhoduje, či je znečistený mastnotou: čistý papier ide do modrej nádoby.'
      },
      {
        h: 'Ostré predmety',
        p: 'Žiletku alebo rozbitý predmet zabaľ do papiera, aby nikoho neporanil.'
      },
      {
        h: 'Kozmetika a čistiace prostriedky',
        p: 'Kozmetiku po expirácii a čistiace prípravky nevylievaj do záchoda. Patria do zmesového odpadu. Prázdny obal od nich ide podľa materiálu do žltej nádoby.'
      }
    ],
    mapTypes: [],
    where: 'Zmesová nádoba'
  },
  {
    id: 'lieky',
    title: 'Lieky',
    tile: 'lieky',
    icon: 'pill',
    bin: null,
    color: '#6f9fa8',
    symbols: [],
    yes: [
      'expirované a nespotrebované lieky',
      'obaly od liekov',
      'inzulínové perá a striekačky',
      'ortuťový teplomer'
    ],
    no: [
      'lieky do záchoda, drezu alebo bežného koša',
      'náplasti a obväzy – tie idú do zmesového odpadu'
    ],
    details: [
      {
        h: 'Kam s nimi',
        p: 'Nespotrebované lieky vráť do ktorejkoľvek lekárne. Ortuťový teplomer je nebezpečný odpad, odovzdaj ho tiež v lekárni alebo na zbernom dvore.'
      }
    ],
    mapTypes: ['LEKAREN'],
    where: 'Lekáreň'
  },
  {
    id: 'nebezpecny',
    title: 'Nebezpečný odpad',
    tile: 'nebezpečný',
    icon: 'warning',
    bin: null,
    color: '#c0563c',
    symbols: [],
    yes: [
      'farby, laky, riedidlá, odlakovač',
      'chémia, zvyšky lepidla, pesticídy',
      'motorový olej',
      'plynové kartuše a hasiace prístroje',
      'tonery, tonerové náplne a fixky'
    ],
    no: [
      'azbest – ten odoberie len oprávnená firma',
      'čokoľvek z uvedeného do bežného koša alebo do kanalizácie'
    ],
    details: [
      {
        h: 'Ako ho odovzdať',
        p: 'Chémiu, farby a riedidlá odovzdaj v pôvodnom obale na zbernom dvore. Tonery môžeš vrátiť aj v predajni.'
      }
    ],
    mapTypes: ['ZBERNY_DVOR'],
    where: 'Zberný dvor'
  },
  {
    id: 'olej',
    title: 'Jedlý olej a tuk',
    tile: 'jedlý olej',
    icon: 'drop',
    bin: null,
    color: '#d9902f',
    symbols: [],
    yes: ['použitý olej z vyprážania', 'tuk z pečenia a varenia'],
    no: [
      'motorový olej – ten je nebezpečný odpad (zberný dvor)',
      'olej vylievaný do záchoda alebo do drezu'
    ],
    details: [
      {
        h: 'Ako na to',
        p: 'Olej preced a nalej do uzavretej PET fľaše. Odovzdaj ho do oranžovej nádoby, na zbernom dvore alebo na vybranej čerpacej stanici. Prázdna fľaša od oleja ide do žltej nádoby.'
      }
    ],
    mapTypes: ['OLEJ_NADOBA', 'OLEJ_CERPACIA', 'ZBERNY_DVOR'],
    where: 'Oranžová nádoba alebo čerpacia stanica'
  },
  {
    id: 'ziarovky',
    title: 'Žiarovky a žiarivky',
    tile: 'žiarovky',
    icon: 'bulb',
    bin: null,
    color: '#e0b43c',
    symbols: [],
    yes: ['klasické a LED žiarovky', 'žiarivky a úsporné žiarovky (obsahujú ortuť)'],
    no: ['žiarovky do skla ani do zmesového odpadu'],
    details: [
      {
        h: 'Kam s nimi',
        p: 'Žiarovky odovzdaj v predajni so svietidlami alebo na zbernom dvore.'
      }
    ],
    mapTypes: ['SVIETIDLA_PREDAJNA', 'ZBERNY_DVOR'],
    where: 'Predajňa so svietidlami alebo zberný dvor'
  },
  {
    id: 'stavebny',
    title: 'Drobný stavebný odpad',
    tile: 'stavebný',
    icon: 'brick',
    bin: null,
    color: '#8c8c8c',
    symbols: [],
    yes: [
      'sutina, obkladačky, sadrokartón',
      'umývadlo a WC misa',
      'okná a dvere',
      'ošetrené drevo'
    ],
    no: [
      'azbest – len oprávnená firma',
      'farby a laky – nebezpečný odpad'
    ],
    details: [
      {
        h: 'Spoplatnenie',
        p: 'Drobný stavebný odpad bez nečistôt odovzdaj na zbernom dvore. Odovzdanie sa spoplatňuje podľa hmotnosti.'
      }
    ],
    mapTypes: ['ZBERNY_DVOR'],
    where: 'Zberný dvor'
  }
]

export function guideById(id: string): Guide | undefined {
  return GUIDES.find((g) => g.id === id)
}
