import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { subject } from '../content'
import { useStore } from '../store'
import { backToOffice } from '../three/ending'

// The last screen: the lit office behind, name in the big title type, three ways to follow up.
export function Solve() {
  const reduced = useStore((s) => s.reduced)
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (reduced || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.from('.fin-title .ch', { yPercent: 110, opacity: 0, duration: 0.9, stagger: 0.035, ease: 'expo.out' })
      gsap.from('.fin > :not(.fin-title)', { y: 24, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'expo.out', delay: 0.35 })
    }, ref)
    return () => ctx.revert()
  }, [reduced])
  const name = subject.name.toUpperCase()
  return (
    <div className="finale" role="dialog" aria-label="Case closed" ref={ref}>
      <div className="fin">
        <div className="fin-kicker">CASE CLOSED · {subject.caseNo}</div>
        <h2 className="fin-title" aria-label={subject.name}>
          {[...name].map((c, i) => <span key={i} className="ch" aria-hidden>{c === ' ' ? '\u00a0' : c}</span>)}
        </h2>
        <p className="fin-sub">{subject.role}</p>
        <div className="fin-actions">
          <a className="btn dark" href={subject.resume} target="_blank" rel="noreferrer">Download résumé</a>
          <a className="btn" href={`mailto:${subject.email}`}>Email me</a>
          <span className="fin-links">
            <a href={subject.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a href={subject.github} target="_blank" rel="noreferrer">GitHub</a>
          </span>
        </div>
        <button className="fin-back" onClick={backToOffice}>← back to the office</button>
      </div>
    </div>
  )
}
