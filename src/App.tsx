import { useCallback, useEffect, useState } from 'react'
import { useAppData } from './lib/useAppData'
import { getSavedLocation, requestGps, saveLocation, type UserLocation } from './lib/location'
import { setShareEnabled } from './lib/cloud'
import { syncTrash } from './lib/scans'
import znak from './assets/znak.png'
import Icon from './ui/Icon'
import Splash from './ui/Splash'
import Onboarding from './ui/Onboarding'
import HomeView from './ui/HomeView'
import ScanView from './ui/ScanView'
import MapView from './ui/MapView'
import InfoView from './ui/InfoView'

type Tab = 'home' | 'scan' | 'map'
type Phase = 'splash' | 'onboarding' | 'main'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'Domov', icon: 'home' },
  { id: 'scan', label: 'Skenovať', icon: 'camera' },
  { id: 'map', label: 'Mapa', icon: 'pin' }
]

// uvodne pokyny sa ukazu len raz (priznak je v zariadeni; po vymazani dat prehliadaca sa ukazu znova)
const ONBOARDED_KEY = 'ecosort_onboarded'

function wasOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === '1'
  } catch {
    return true
  }
}

const CLF_KEY = 'ecosort_model'

function readClfIndex(): number {
  try {
    const n = Number(localStorage.getItem(CLF_KEY))
    return Number.isInteger(n) && n >= 0 ? n : 0
  } catch {
    return 0
  }
}

export default function App() {
  const [firstRun] = useState(() => !wasOnboarded())
  const [phase, setPhase] = useState<Phase>('splash')
  const [tab, setTab] = useState<Tab>('home')
  const [info, setInfo] = useState(false)
  // index vybraneho klasifikatora: 0 = predvoleny (AI model), dalsie = modely v telefone
  // volba sa pamata v zariadeni; kym pouzivatel nic nevybral, plati predvoleny
  const [clfIndex, setClfIndexState] = useState(readClfIndex)
  const setClfIndex = useCallback((i: number) => {
    setClfIndexState(i)
    try {
      localStorage.setItem(CLF_KEY, String(i))
    } catch {
      // ignorujeme
    }
  }, [])
  const [loc, setLoc] = useState<UserLocation>(getSavedLocation)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const { data, error } = useAppData()

  const splashDone = useCallback(() => setPhase(firstRun ? 'onboarding' : 'main'), [firstRun])
  const clearPending = useCallback(() => setPendingFile(null), [])

  function finishOnboarding(share: boolean) {
    try {
      localStorage.setItem(ONBOARDED_KEY, '1')
    } catch {
      // ignorujeme
    }
    setShareEnabled(share)
    setPhase('main')
    // poloha sa pyta po kliknuti (prehliadac vyzaduje akciu pouzivatela)
    void requestGps().then((l) => {
      if (l) {
        saveLocation(l)
        setLoc(l)
      }
    })
  }

  useEffect(() => {
    if (phase !== 'main') return
    // poziadame prehliadac, aby udaje (historiu) nemazal
    void navigator.storage?.persist?.()
    void syncTrash()
  }, [phase])

  if (phase === 'splash') return <Splash fast={!firstRun} onDone={splashDone} />
  if (phase === 'onboarding') return <Onboarding onFinish={finishOnboarding} />

  function go(t: Tab) {
    setInfo(false)
    setTab(t)
  }

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <img src={znak} alt="" />
          <span>EcoSort</span>
        </div>
        <button className={'info-btn' + (info ? ' on' : '')} onClick={() => setInfo(!info)} aria-label="Info">
          <Icon name="info" size={26} stroke={1.8} />
        </button>
      </header>
      <main className="content">
        {error && <p className="panel err">Chyba pri načítaní dát: {error}</p>}
        {!data && !error && <p className="panel">Načítavam…</p>}
        {data && info && <InfoView data={data} loc={loc} setLoc={setLoc} clfIndex={clfIndex} setClfIndex={setClfIndex} />}
        {data && !info && tab === 'home' && (
          <HomeView
            onPickFile={(f) => {
              setPendingFile(f)
              setTab('scan')
            }}
            onOpenMap={() => go('map')}
          />
        )}
        {data && !info && tab === 'scan' && (
          <ScanView data={data} clfIndex={clfIndex} loc={loc} pendingFile={pendingFile} clearPending={clearPending} />
        )}
        {data && !info && tab === 'map' && <MapView loc={loc} onOpenInfo={() => setInfo(true)} />}
      </main>
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={!info && t.id === tab ? 'on' : ''} onClick={() => go(t.id)} aria-label={t.label}>
            <Icon name={t.icon} size={30} stroke={1.7} />
          </button>
        ))}
      </nav>
    </div>
  )
}
