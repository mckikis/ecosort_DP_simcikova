import { useEffect, useState } from 'react'
import znak from '../assets/znak.png'

// uvodna obrazovka: logo zo sedej na bielu, pozadie z bielej do zelenej
// pri dalsich spusteniach sa ukaze len kratko uz zelena
export default function Splash({ fast, onDone }: { fast: boolean; onDone: () => void }) {
  const [go, setGo] = useState(fast)
  const [out, setOut] = useState(false)

  useEffect(() => {
    const t: number[] = []
    if (!fast) t.push(window.setTimeout(() => setGo(true), 450))
    t.push(window.setTimeout(() => setOut(true), fast ? 900 : 2300))
    t.push(window.setTimeout(onDone, fast ? 1150 : 2600))
    return () => t.forEach((x) => window.clearTimeout(x))
  }, [fast, onDone])

  return (
    <div className={'splash' + (go ? ' go' : '') + (out ? ' out' : '') + (fast ? ' fast' : '')}>
      <div className="splash-lines" />
      <div className="splash-center">
        <img className="splash-logo" src={znak} alt="" />
        <div className="splash-name">EcoSort</div>
      </div>
    </div>
  )
}
