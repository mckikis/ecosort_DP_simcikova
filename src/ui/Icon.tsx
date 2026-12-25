import type { ReactNode } from 'react'

// jednoduche ciarove ikonky (viewBox 24x24), farba sa berie z textu (currentColor)
const P: Record<string, ReactNode> = {
  home: (
    <>
      <path d="M3.5 11.2 12 4l8.5 7.2" />
      <path d="M5.8 9.6V20h12.4V9.6" />
      <path d="M10 20v-5.4h4V20" />
      <path d="M16.4 6.6V4.2h2v4.1" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8.2h3.1l1.4-2.2h7l1.4 2.2H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.2a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13.4" r="3.6" />
    </>
  ),
  scan: (
    <>
      <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" />
      <path d="M7.5 12h9" />
      <circle cx="12" cy="12" r="2.2" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.6-5.9-6.6-11.2a6.6 6.6 0 1 1 13.2 0C18.6 15.1 12 21 12 21Z" />
      <circle cx="12" cy="9.8" r="2.4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9.2" />
      <path d="M12 11v6" />
      <circle cx="12" cy="7.7" r=".7" fill="currentColor" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  down: <path d="M5 9l7 7 7-7" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l5 5" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  gallery: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4" />
    </>
  ),
  bottle: (
    <>
      <path d="M10 3h4v2.3c0 .8.6 1.4 1.3 2.2.7.8 1.2 1.8 1.2 3V19a2 2 0 0 1-2 2H9.5a2 2 0 0 1-2-2v-8.5c0-1.2.5-2.2 1.2-3C9.4 6.7 10 6.1 10 5.3V3Z" />
      <path d="M7.5 12.5h9M7.5 16h9" />
    </>
  ),
  can: (
    <>
      <path d="M7 5.5h10V19a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5.5Z" />
      <path d="M7 5.5C7 4 9 3 12 3s5 1 5 2.5M7 9h10M7 17h10" />
    </>
  ),
  carton: (
    <>
      <path d="M6.5 8.5 9 4h6l2.5 4.5V20h-11V8.5Z" />
      <path d="M6.5 8.5h11M9 4v4.5M15 4v4.5M10 13h4" />
    </>
  ),
  paper: (
    <>
      <path d="M7 3h7l4 4v14H7V3Z" />
      <path d="M14 3v4h4M9.5 11h6M9.5 14h6M9.5 17h4" />
    </>
  ),
  glass: (
    <>
      <path d="M10.5 2.5h3v4.5c0 1.2 2 2.4 2 5V20a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 8.5 20v-8c0-2.6 2-3.8 2-5V2.5Z" />
      <path d="M8.5 14.5h7" />
    </>
  ),
  apple: (
    <>
      <path d="M12 8c-1.6-1.2-5.5-1.2-6.7 2.2-1.3 3.7.9 9.3 3.7 10.3 1.2.4 2-.4 3-.4s1.8.8 3 .4c2.8-1 5-6.6 3.7-10.3C17.5 6.8 13.6 6.8 12 8Z" />
      <path d="M12 8c0-2 .9-3.4 2.6-4" />
    </>
  ),
  bin: (
    <>
      <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" />
    </>
  ),
  shirt: <path d="M8.5 3.5 3 7l2.4 4 2.1-1V20.5h9V10l2.1 1L21 7l-5.5-3.5c-.5 1.3-1.8 2.2-3.5 2.2s-3-.9-3.5-2.2Z" />,
  zaloha: (
    <>
      <path d="M9.2 8.8h5.6l-5.6 6.4h5.6" />
      <path d="M5.2 9.5A7.3 7.3 0 0 1 17.8 6.6" />
      <path d="M17.8 3.6v3.1h-3.1" />
      <path d="M18.8 14.5A7.3 7.3 0 0 1 6.2 17.4" />
      <path d="M6.2 20.4v-3.1h3.1" />
    </>
  ),
  battery: (
    <>
      <rect x="7" y="4.5" width="10" height="16.5" rx="1.8" />
      <path d="M10 2.5h4v2h-4z" />
      <path d="M12.7 9l-2.3 4h3.2l-2.3 4" />
    </>
  ),
  laptop: (
    <>
      <rect x="5" y="5" width="14" height="10.5" rx="1.2" />
      <path d="M2.5 19h19l-1.6-3.5H4.1L2.5 19Z" />
    </>
  ),
  table: (
    <>
      <path d="M3.5 8.5h17M5.5 8.5V20M18.5 8.5V20M8 8.5V12h8V8.5" />
      <path d="M8 14h8" />
    </>
  ),
  bulb: (
    <>
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z" />
    </>
  ),
  pill: (
    <>
      <rect x="2.6" y="8.6" width="18.8" height="6.8" rx="3.4" transform="rotate(-40 12 12)" />
      <path d="M9.6 7.8l6.6 8.4" />
    </>
  ),
  warning: (
    <>
      <path d="M12 3.5 21.5 20h-19L12 3.5Z" />
      <path d="M12 10v5" />
      <circle cx="12" cy="17.6" r=".7" fill="currentColor" />
    </>
  ),
  drop: <path d="M12 3.2s6 6.1 6 10.6a6 6 0 0 1-12 0C6 9.3 12 3.2 12 3.2Z" />,
  brick: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="1" />
      <path d="M3.5 10h17M3.5 14h17M9 6v4M15 6v4M12 10v4M7 14v4M17 14v4" />
    </>
  ),
  box: (
    <>
      <path d="M3.5 7.5 12 3.5l8.5 4v9l-8.5 4-8.5-4v-9Z" />
      <path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9" />
    </>
  ),
  question: (
    <>
      <circle cx="12" cy="12" r="9.2" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1 1-1.1 1.8" />
      <circle cx="12" cy="16.8" r=".7" fill="currentColor" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />
    </>
  )
}

export type IconName = keyof typeof P

export default function Icon({ name, size = 24, stroke = 1.8 }: { name: IconName | string; size?: number; stroke?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {P[name] ?? P.question}
    </svg>
  )
}

// nadoba v danej farbe
export function BinIcon({ color, size = 44 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect x="9" y="12" width="30" height="5" rx="2.5" fill={color} />
      <rect x="19" y="8" width="10" height="5" rx="2" fill={color} />
      <path d="M11 19h26l-2.2 21a3 3 0 0 1-3 2.7H16.2a3 3 0 0 1-3-2.7L11 19Z" fill={color} />
      <path d="M18.5 24v13M24 24v13M29.5 24v13" stroke="rgba(255,255,255,.55)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
