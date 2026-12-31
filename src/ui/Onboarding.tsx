import { useRef, useState } from 'react'
import slide1 from '../assets/onboarding1.png'
import slide2 from '../assets/onboarding2.png'
import { DEFAULT_SHARE, cloudConfigured } from '../lib/cloud'

const SLIDES = [
  {
    img: slide1,
    title: 'Odfoť a zisti, kam patrí',
    text: 'Stačí jedna fotka. EcoSort rozpozná odpad a povie ti, ako ho správne triediť.'
  },
  {
    img: slide2,
    title: 'Nájdi zberné miesto',
    text: 'Pri odpade, ktorý nepatrí do bežného koša, ti ukážeme najbližší zberný dvor, zálohomat, lekáreň alebo obchod.'
  }
]

export default function Onboarding({ onFinish }: { onFinish: (share: boolean) => void }) {
  const [i, setI] = useState(0)
  const [share, setShare] = useState(DEFAULT_SHARE)
  const startX = useRef<number | null>(null)
  const last = i === SLIDES.length - 1

  function onEnd(x: number) {
    if (startX.current === null) return
    const dx = x - startX.current
    startX.current = null
    if (dx < -50 && !last) setI(i + 1)
    if (dx > 50 && i > 0) setI(i - 1)
  }

  return (
    <div className="onb" onTouchStart={(e) => (startX.current = e.touches[0].clientX)} onTouchEnd={(e) => onEnd(e.changedTouches[0].clientX)}>
      <div className="onb-track" style={{ transform: `translateX(-${i * 100}%)` }}>
        {SLIDES.map((s) => (
          <div className="onb-slide" key={s.title}>
            <img src={s.img} alt="" />
            <h1>{s.title}</h1>
            <p>{s.text}</p>
          </div>
        ))}
      </div>

      <p className="onb-note">
        Fotku na rozpoznanie spracuje AI služba Google Gemini (bezplatná verzia). Model v telefóne môžeš zvoliť v Info.
      </p>

      {cloudConfigured && (
        <label className="onb-share">
          <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
          <span>Zapojiť sa do zberu dát: moje fotky odpadu sa anonymne uložia a použijú na trénovanie modelu v diplomovej práci.</span>
        </label>
      )}

      <div className="onb-dots">
        {SLIDES.map((_, k) => (
          <span key={k} className={k === i ? 'on' : ''} />
        ))}
      </div>
      <div className="onb-bar">
        <button className="onb-skip" onClick={() => onFinish(share)}>
          Preskočiť
        </button>
        {last ? (
          <button className="onb-start" onClick={() => onFinish(share)}>
            Začať
          </button>
        ) : (
          <button className="onb-next" onClick={() => setI(i + 1)} aria-label="Ďalej">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
