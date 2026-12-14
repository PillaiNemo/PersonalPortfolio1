import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { subject, timeline } from '../content'
import { useStore } from '../store'
import { Shell } from './common'

export function PhoneCall() {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useStore((s) => s.reduced)
  useLayoutEffect(() => {
    if (reduced) return
    const ctx = gsap.context(() => {
      gsap.from('.call', { y: 80, rotate: 3, opacity: 0, duration: 0.9, ease: 'expo.out' })
      gsap.from('.call .lines a', { x: -20, opacity: 0, stagger: 0.07, delay: 0.3, duration: 0.6, ease: 'expo.out' })
    }, ref)
    return () => ctx.revert()
  }, [reduced])
  return (
    <Shell label="Contact">
      <div className="center-card" ref={ref}>
        <div className="call">
          <div className="ring">RING · RING · CONNECTED</div>
          <h2>THE SUSPECT PICKED UP.</h2>
          <p>Open to internships and interesting problems. Leave a message after the beep.</p>
          <div className="lines">
            <a href={`mailto:${subject.email}`}><span>Email</span><span>{subject.email}</span></a>
            <a href={subject.github} target="_blank" rel="noreferrer"><span>GitHub</span><span>PillaiNemo ↗</span></a>
            <a href={subject.linkedin} target="_blank" rel="noreferrer"><span>LinkedIn</span><span>namrata-pillai ↗</span></a>
            <a href={subject.resume} target="_blank" rel="noreferrer"><span>Résumé</span><span>PDF ↓</span></a>
          </div>
        </div>
      </div>
    </Shell>
  )
}

export function Timeline() {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useStore((s) => s.reduced)
  useLayoutEffect(() => {
    if (reduced) return
    const ctx = gsap.context(() => {
      gsap.from('.tl-item', { y: 60, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'expo.out' })
    }, ref)
    return () => ctx.revert()
  }, [reduced])
  return (
    <Shell label="Timeline">
      <div ref={ref}>
        <div className="ov-head">
          <div className="ov-kicker">EVIDENCE · THE TIMELINE</div>
          <h2 className="ov-title">2024 — 2028</h2>
          <div className="ov-sub">Scroll sideways. The trail is still warm.</div>
        </div>
        <div className="tl">
          {timeline.map((t, i) => (
            <div key={i} className={`tl-item ${i === 3 || i === 5 ? 'hi' : ''}`}>
              <div className="d">{t.d}</div>
              <div className="e">{t.e}</div>
            </div>
          ))}
        </div>
      </div>
    </Shell>
  )
}
