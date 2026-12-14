import { useEffect, useRef } from 'react'
import { useStore } from '../store'
import { OBJECTS } from '../three/Board'
import { runEnding } from '../three/ending'
import { subject } from '../content'
import { cursor, placeCursor } from './cursor'

export function Hud() {
  const focus = useStore((s) => s.focus)
  const lightsOff = useStore((s) => s.lightsOff)
  const set = useStore.setState
  const layered = useStore((s) => !!(s.open || s.report || s.overlay))
  const finale = useStore((s) => s.overlay === 'solve' || s.ending)
  if (finale) return null
  return (
    <div className="hud">
      <div className="hud-tl" style={layered ? { visibility: 'hidden' } : undefined}>
        <b>NAMRATA PILLAI</b>
        <span className="case-no">#{subject.caseNo}</span>
        {focus !== 'room' && (
          <button className="pill" onClick={() => set({ focus: focus === 'board' ? 'room' : 'board', open: null })}>
            ← {focus === 'board' ? 'step back' : 'board'}
          </button>
        )}
      </div>
      <div className="hud-tr">
        <a className="pill" href="/resume.html">skip the investigation →</a>
      </div>
      <div className="hud-bl">
        <button className="pill" onClick={() => useStore.getState().setPalette(true)}>
          <span className="kbd">⌘K</span> jump to evidence
        </button>
        {lightsOff && <span>UV mode · the board has secrets</span>}
      </div>
      <div className="hud-br">
        {focus === 'room' && (
          <button className="pill" onClick={() => set({ focus: 'board' })}>walk to the board →</button>
        )}
      </div>
    </div>
  )
}

// Magnifying-glass ring with the item's name beside it. Replaces the system cursor while it's showing.
export function HoverLabel() {
  const label = useStore((s) => s.hoverLabel)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    cursor.el = ref.current
    const m = (e: PointerEvent) => {
      if (useStore.getState().kb) useStore.setState({ kb: false })
      placeCursor(e.clientX, e.clientY)
    }
    window.addEventListener('pointermove', m)
    return () => window.removeEventListener('pointermove', m)
  }, [])
  useEffect(() => { document.documentElement.classList.toggle('lens', !!label) }, [label])
  return (
    <div ref={ref} className={`lens-cursor ${label ? 'on' : ''}`} aria-hidden>
      <i className="ring" />
      <span>{label}</span>
    </div>
  )
}

export function Toasts() {
  const toasts = useStore((s) => s.toasts)
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => <div key={t.id} className="toast">{t.text}</div>)}
    </div>
  )
}

export function Hint() {
  const clues = useStore((s) => s.clues.length)
  const busy = useStore((s) => !!(s.open || s.report || s.overlay))
  const room = useStore((s) => s.focus === 'room')
  if (clues > 0 || busy || !room) return null
  return <div className="hint">Click anything on the board, or use the arrow keys.</div>
}

// Once every card has been reviewed, a tab slides out from under the board.
export function FileTab() {
  const show = useStore((s) => s.started && !s.solved && !s.ending && s.seen.length >= OBJECTS.length && !s.open && !s.report && !s.overlay)
  return (
    <button className={`file-tab ${show ? 'on' : ''}`} onClick={runEnding} tabIndex={show ? 0 : -1} aria-hidden={!show}>
      <span>File complete</span> close it →
    </button>
  )
}
