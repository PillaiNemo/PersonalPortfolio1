import { Suspense, useEffect, useState } from 'react'
import { Scene } from './three/Scene'
import { useStore } from './store'
import { Intro } from './ui/Intro'
import { Hud, HoverLabel, Hint, Toasts, FileTab } from './ui/Hud'
import { ObjectView } from './ui/ObjectViews'
import { Report } from './ui/Report'
import { Interrogation } from './ui/Interrogation'
import { PhoneCall, Timeline } from './ui/Desk'
import { Solve } from './ui/Solve'
import { Palette } from './ui/Palette'
import { MobileBoard } from './ui/Mobile'

function useNarrow() {
  const q = '(max-width: 820px)'
  const [n, setN] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const f = () => setN(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return n
}

export default function App() {
  const overlay = useStore((s) => s.overlay)
  const dim = useStore((s) => !!(s.open || s.report || s.overlay))
  const started = useStore((s) => s.started)
  const narrow = useNarrow()

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = e.target instanceof Element && !!e.target.closest('input, textarea')
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); useStore.getState().setPalette(!useStore.getState().palette); return }
      if (e.key === 'Escape') { useStore.getState().back(); return }
      if (!typing && e.key === '/' && useStore.getState().started) { e.preventDefault(); useStore.getState().setPalette(true) }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  return (
    <>
      <main className={`stage ${dim ? 'dim' : ''}`} aria-label="Detective office, interactive 3D scene">
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </main>
      {started && !narrow && <Hint />}
      {started && <Hud />}
      {started && !narrow && <FileTab />}
      {narrow && <MobileBoard />}
      <HoverLabel />
      <ObjectView />
      {overlay === 'interrogate' && <Interrogation />}
      {overlay === 'phone' && <PhoneCall />}
      {overlay === 'timeline' && <Timeline />}
      {overlay === 'solve' && <Solve />}
      <Report />
      <Palette />
      <Toasts />
      <Intro />
    </>
  )
}
