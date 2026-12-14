import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { cases } from '../content'
import { useStore } from '../store'

export function Report() {
  const id = useStore((s) => s.report)
  const close = useStore((s) => s.closeReport)
  const reduced = useStore((s) => s.reduced)
  const ref = useRef<HTMLDivElement>(null)
  const c = cases.find((x) => x.id === id)

  useLayoutEffect(() => {
    if (!c || reduced || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.from('.report', { yPercent: 40, rotate: -2, opacity: 0, duration: 1, ease: 'expo.out' })
      gsap.from('.report .reveal', { y: 24, opacity: 0, duration: 0.8, stagger: 0.05, delay: 0.25, ease: 'expo.out' })
      gsap.fromTo('.report .stamp', { scale: 2.6, opacity: 0, rotate: -10 }, { scale: 1, opacity: 0.85, rotate: 9, duration: 0.35, delay: 0.75, ease: 'power4.in' })
    }, ref)
    return () => ctx.revert()
  }, [c, reduced])

  if (!c) return null
  return (
    <div className="report-wrap" ref={ref} role="dialog" aria-label={`${c.title} case report`} onClick={(e) => { if (e.target === e.currentTarget) close() }}>
      <button className="pill close" style={{ position: 'fixed', top: 18, left: 22, zIndex: 26 }} onClick={close}>← back to the evidence <span className="kbd">esc</span></button>
      <article className="report">
        <div className="stamp">EVIDENCE</div>
        <div>
          <div className="meta reveal">{c.no} · {c.kind} · {c.when}</div>
          <h2 className="reveal">{c.title.toUpperCase()}</h2>
          <p className="lede reveal">{c.one}</p>
          <div className="row reveal"><span>THE PROBLEM</span><span>{c.problem}</span></div>
          <div className="row reveal"><span>THE APPROACH</span><span>{c.approach}</span></div>
          <div className="row reveal"><span>THE RESULT</span><span>{c.result}</span></div>
          <div className="tags reveal">{c.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
          <div className="actions reveal">
            <a className="btn dark" href={c.demo || '#'} target={c.demo ? '_blank' : undefined} rel="noreferrer">Run live demo →</a>
            {c.source && <a className="btn" href={c.source} target="_blank" rel="noreferrer">View source</a>}
          </div>
        </div>
        <div className="exhibits">
          <div className="exhibit reveal">[ screen recording · {c.title} ]</div>
          <div className="exhibit-row">
            {['A', 'B', 'C'].map((x) => <div key={x} className="exhibit reveal">exhibit {x}</div>)}
          </div>
        </div>
      </article>
    </div>
  )
}
