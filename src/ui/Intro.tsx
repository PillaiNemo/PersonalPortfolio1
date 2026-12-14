import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useStore } from '../store'
import { lamp } from '../three/Room'
import { brief } from '../three/Briefing'
import { grungeURL } from '../three/briefTextures'

// Page 01 · "The Briefing": short typed hello → desk lamp clicks on → name slams in → enter.

const LINES = [
  'Welcome, detective.',
  "Here's my case file.",
]
const TITLE = 'NAMRATA PILLAI'

type Phase = 'typing' | 'reveal' | 'ready' | 'leaving'

function Fingerprint() {
  return (
    <svg className="print" viewBox="0 0 40 52" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <ellipse key={i} cx="20" cy="26" rx={3 + i * 2} ry={4 + i * 2.6} fill="none" stroke="currentColor" strokeWidth="1.1"
          strokeDasharray={`${18 + i * 6} ${3 + (i % 3) * 2}`} transform={`rotate(${8 + i * 3} 20 26)`} />
      ))}
    </svg>
  )
}

export function Intro() {
  const started = useStore((s) => s.started)
  const reduced = useStore((s) => s.reduced)
  const warm = useStore((s) => s.warm)
  const [phase, setPhase] = useState<Phase>(() => (reduced ? 'ready' : 'typing'))
  const [typed, setTyped] = useState<string[]>([''])
  const root = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  const grunge = useRef(grungeURL())

  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)) }
  const clearAll = () => { timers.current.forEach(clearTimeout); timers.current = [] }

  // 1. typewriter
  useEffect(() => {
    if (phase !== 'typing') return
    if (sessionStorage.getItem('briefed')) { setPhase('reveal'); return }
    let li = 0, ci = 0
    const out: string[] = ['']
    const step = () => {
      const line = LINES[li]
      ci++
      out[li] = line.slice(0, ci)
      setTyped([...out])
      if (ci < line.length) {
        const ch = line[ci - 1]
        const pause = ch === ',' ? 220 : ch === '.' || ch === '?' || ch === '…' ? 320 : 28 + Math.random() * 46
        later(step, pause)
      } else if (li < LINES.length - 1) {
        li++; ci = 0; out.push('')
        later(step, 520)
      } else {
        later(() => setPhase('reveal'), 900)
      }
    }
    later(step, 700)
    return clearAll
  }, [phase])

  const skip = useCallback(() => {
    if (phase !== 'typing') return
    clearAll()
    setPhase('reveal')
  }, [phase])

  useEffect(() => {
    if (phase !== 'typing') return
    const k = () => skip()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [phase, skip])

  // 2. reveal: lamp clicks on, title slams in letter by letter
  useLayoutEffect(() => {
    if (phase !== 'reveal') { if (phase === 'ready' && reduced) brief.k = 1; return }
    if (reduced) { brief.k = 1; return }
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => setPhase('ready') })
      tl.to('.typed', { opacity: 0, y: -12, filter: 'blur(6px)', duration: 0.5, ease: 'power2.in' })
        .set(brief, { k: 0 })
        .to(brief, { k: 0.9, duration: 0.05 })
        .to(brief, { k: 0.08, duration: 0.07 })
        .to(brief, { k: 0.7, duration: 0.04, delay: 0.09 })
        .to(brief, { k: 0.15, duration: 0.08 })
        .to(brief, { k: 1, duration: 0.9, ease: 'power2.out', delay: 0.18 })
        .fromTo('.brief-title .ch',
          { opacity: 0, scale: 2.4, rotate: () => gsap.utils.random(-14, 14), filter: 'blur(10px)' },
          {
            opacity: 1, scale: 1, rotate: () => gsap.utils.random(-2.5, 2.5), filter: 'blur(0px)', duration: 0.2, ease: 'power4.in',
            stagger: { each: 0.075, onComplete() { gsap.fromTo('.brief-title', { x: gsap.utils.random(-5, 5), y: gsap.utils.random(-4, 4) }, { x: 0, y: 0, duration: 0.18, ease: 'power2.out' }) } },
          }, '-=0.6')
        .fromTo('.brief-kicker', { opacity: 0, letterSpacing: '0.6em' }, { opacity: 1, letterSpacing: '0.22em', duration: 0.9, ease: 'expo.out' }, '-=0.2')
        .fromTo('.brief-sub', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, '-=0.6')
        .fromTo('.brief-cta > *', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'expo.out' }, '-=0.5')
    }, root)
    // stop, don't revert: the lamp and title must keep their final state when the phase moves on
    return () => ctx.kill()
  }, [phase, reduced])

  const [done, setDone] = useState(false)
  // 3. take the case: one continuous camera move from desk to board, office lamp comes on as we arrive
  const enter = useCallback(() => {
    if (phase !== 'ready' || !warm) return
    sessionStorage.setItem('briefed', '1')
    setPhase('leaving')
    useStore.getState().start()
    if (reduced) { brief.t = 1; brief.k = 0; lamp.k = 1; setDone(true); return }
    gsap.timeline({ onComplete: () => setDone(true) })
      .to('.brief-stage', { opacity: 0, y: -40, filter: 'blur(8px)', duration: 0.7, ease: 'power2.in' }, 0)
      .to(brief, { t: 1, duration: 2.9, ease: 'power2.inOut' }, 0.15)
      .to(brief, { k: 0, duration: 1.4, ease: 'power1.in' }, 0.9)
      .set(lamp, { k: 0 }, 0)
      .to(lamp, { k: 0.8, duration: 0.05 }, 1.7)
      .to(lamp, { k: 0.06, duration: 0.08 })
      .to(lamp, { k: 0.6, duration: 0.05, delay: 0.1 })
      .to(lamp, { k: 0.12, duration: 0.08 })
      .to(lamp, { k: 1, duration: 1.1, ease: 'power2.out', delay: 0.15 })
  }, [phase, warm, reduced])

  useEffect(() => {
    if (phase !== 'ready') return
    const k = (e: KeyboardEvent) => { if (e.key === 'Enter') enter() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [phase, enter])

  // once the camera has arrived the intro is removed entirely, so nothing invisible sits over the board
  if (done) return null
  const showTitle = phase === 'reveal' || phase === 'ready' || phase === 'leaving'
  return (
    <div
      ref={root}
      className={`brief ${phase} ${started && phase !== 'leaving' ? 'gone' : ''}`}
      onClick={phase === 'typing' ? skip : undefined}
      aria-hidden={started}
    >
      {(phase === 'typing' || phase === 'reveal') && (
        <>
          <div className="typed" role="status" aria-live="polite">
            {typed.map((t, i) => (
              <p key={i} className={i === typed.length - 1 ? 'cur' : 'done'}>
                {i === 0 && <span className="prompt">&gt;</span>}{t}
                {i === typed.length - 1 && <span className="caret" />}
              </p>
            ))}
          </div>
          {phase === 'typing' && <button className="brief-skip" onClick={skip}>press any key to skip</button>}
        </>
      )}
      {showTitle && (
        <div className="brief-stage">
          <div className="brief-kicker">PORTFOLIO · <b>2026</b></div>
          <h1 className="brief-title" aria-label={TITLE}>
            {TITLE.split('').map((c, i) => (
              <span key={i} className="ch" style={{ backgroundImage: `url(${grunge.current})`, backgroundPosition: `${-i * 97}px ${-(i % 3) * 61}px` }}>{c === ' ' ? '\u00a0' : c}</span>
            ))}
          </h1>
          <p className="brief-sub">Designer &amp; developer · CSE at Karunya</p>
          <div className="brief-cta">
            <button className="take" onClick={enter} disabled={!warm || phase !== 'ready'}>
              <span>{warm ? 'ENTER' : 'LOADING…'}</span>
              <Fingerprint />
            </button>
            <a className="skip" href="/resume.html" onClick={(e) => e.stopPropagation()}>or view the résumé →</a>
          </div>
        </div>
      )}
    </div>
  )
}
