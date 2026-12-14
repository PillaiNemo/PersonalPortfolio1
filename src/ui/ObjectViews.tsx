import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { cases, certs, education, leadership, skills, subject, wins } from '../content'
import { useStore, type ObjectId } from '../store'
import { Polaroid, Shell } from './common'

function useEnter(sel: string, deps: unknown[] = []) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useStore((s) => s.reduced)
  useLayoutEffect(() => {
    if (reduced || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.from('.ov-head > *', { y: 40, opacity: 0, duration: 0.9, stagger: 0.06, ease: 'expo.out' })
      gsap.from(sel, { y: 160, rotate: (i) => (i % 2 ? 8 : -8), opacity: 0, duration: 1.1, stagger: 0.09, ease: 'expo.out', delay: 0.1, clearProps: 'transform,opacity,rotate' })
    }, ref)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return ref
}

function Head({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <div className="ov-head">
      <div className="ov-kicker">{kicker}</div>
      <h2 className="ov-title">{title}</h2>
      {sub && <div className="ov-sub">{sub}</div>}
    </div>
  )
}

function Projects() {
  const openReport = useStore((s) => s.openReport)
  const ref = useEnter('.folder')
  const list = cases.filter((c) => c.kind === 'PROJECT')
  return (
    <div ref={ref}>
      <Head kicker="EVIDENCE · CASE FILES · 3" title="PROJECTS" sub="Pick a folder, detective." />
      <div className="fan">
        {list.map((c, i) => (
          <button key={c.id} className="folder" style={{ ["--r" as string]: `${(i - 1) * 3}deg` }} onClick={() => openReport(c.id)}>
            <div className="shot">[ screenshot · {c.title} ]</div>
            <div className="no">{c.no} · {c.when}</div>
            <div className="t">{c.title.toUpperCase()}</div>
            <div className="one">{c.one}</div>
            <div className="open">open the file →</div>
          </button>
        ))}
      </div>
    </div>
  )
}

function Experience() {
  const openReport = useStore((s) => s.openReport)
  const ref = useEnter('.folder')
  const list = cases.filter((c) => c.kind === 'INTERNSHIP')
  return (
    <div ref={ref}>
      <Head kicker="EVIDENCE · SEALED ENVELOPES · 2" title="EXPERIENCE" sub="Two internships. Both delivered." />
      <div className="fan">
        {list.map((c, i) => (
          <button key={c.id} className="folder env" style={{ ["--r" as string]: `${i ? 2 : -2}deg` }} onClick={() => openReport(c.id)}>
            <div className="shot" />
            <div className="no">{c.no} · {c.when}</div>
            <div className="t">{c.title.toUpperCase()}</div>
            <div className="one">{c.one}</div>
            <div className="open">break the seal →</div>
          </button>
        ))}
      </div>
    </div>
  )
}

type Path = { d: string; key: string }

function Skills() {
  const [on, setOn] = useState<string | null>(null)
  const [paths, setPaths] = useState<Path[]>([])
  const wrap = useRef<HTMLDivElement>(null)
  const clue = useStore((s) => s.clue)
  const openReport = useStore((s) => s.openReport)
  const reduced = useStore((s) => s.reduced)
  const ref = useEnter('.skill, .case-card')

  const pull = (sk: string) => {
    const next = on === sk ? null : sk
    setOn(next)
    if (next) clue('string')
  }

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el || !on) { setPaths([]); return }
    const draw = () => {
      const box = el.getBoundingClientRect()
      const from = el.querySelector(`[data-skill="${on}"]`)?.getBoundingClientRect()
      if (!from) return
      const ps: Path[] = []
      cases.forEach((c) => {
        if (!c.tags.includes(on)) return
        const to = el.querySelector(`[data-case="${c.id}"]`)?.getBoundingClientRect()
        if (!to) return
        const x1 = from.right - box.left, y1 = from.top + from.height / 2 - box.top
        const x2 = to.left - box.left, y2 = to.top + to.height / 2 - box.top
        const sag = Math.min(80, Math.abs(x2 - x1) * 0.18) + 20
        ps.push({ key: c.id, d: `M${x1},${y1} Q${(x1 + x2) / 2},${Math.max(y1, y2) + sag} ${x2},${y2}` })
      })
      setPaths(ps)
    }
    draw()
    // tags may still be settling from the entry animation: keep the strings attached for a moment
    const t0 = performance.now()
    let raf = 0
    const follow = () => { draw(); if (performance.now() - t0 < 1800) raf = requestAnimationFrame(follow) }
    raf = requestAnimationFrame(follow)
    window.addEventListener('resize', draw)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', draw) }
  }, [on])

  useLayoutEffect(() => {
    if (reduced || !on) return
    const id = requestAnimationFrame(() => {
      wrap.current?.querySelectorAll('path').forEach((p) => {
        gsap.fromTo(p, { strokeDasharray: 1200, strokeDashoffset: 1200 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power3.out' })
      })
    })
    return () => cancelAnimationFrame(id)
  }, [on, reduced])

  return (
    <div ref={ref}>
      <Head kicker="SKILL TAGS" title="SKILLS" sub="Pull a tag. The string shows where it was used." />
      <div className="trace" ref={wrap}>
        <svg aria-hidden="true">
          {paths.map((p) => (
            <path key={p.key} d={p.d} fill="none" stroke="#ff5a1f" strokeWidth="2.5" strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 6px rgba(255,90,31,0.6))' }} />
          ))}
        </svg>
        <div className="skill-list">
          {skills.map((s, i) => (
            <button key={s} data-skill={s} className={`skill ${on === s ? 'on' : ''}`} style={{ ['--r' as string]: `${((i * 37) % 7) - 3}deg` }} onClick={() => pull(s)} aria-pressed={on === s}>
              {s}
            </button>
          ))}
          <div style={{ flexBasis: '100%', marginTop: 24, fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--muted)' }}>
            ALSO IN THE BAG: {certs.join(' · ')}
          </div>
        </div>
        <div className="case-list">
          {cases.map((c) => {
            const lit = on ? c.tags.includes(on) : false
            return (
              <button key={c.id} data-case={c.id} className={`case-card ${on && !lit ? 'dim' : ''} ${lit ? 'lit' : ''}`} onClick={() => openReport(c.id)}>
                <span><span className="no">{c.no} · {c.kind}</span><br /><span className="t">{c.title.toUpperCase()}</span></span>
                <span className="no">open →</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Wins() {
  const ref = useEnter('.medal-card')
  return (
    <div ref={ref}>
      <Head kicker="EVIDENCE · STICKY NOTE" title="HACKATHONS" />
      <div className="cards">
        {wins.map((w) => (
          <div key={w.title} className="medal-card">
            <div className="disc" />
            <h3>{w.title.toUpperCase()}</h3>
            <div className="sub">{w.sub}</div>
            <div className="photo-slot">[ photo from the day ]</div>
            <p>{w.note}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function Education() {
  const ref = useEnter('.medal-card')
  return (
    <div ref={ref}>
      <Head kicker="EVIDENCE · CERTIFICATE" title="EDUCATION" />
      <div className="cards">
        {education.map((e) => (
          <div key={e.title} className="medal-card">
            <div className="sub">{e.when}</div>
            <h3>{e.title.toUpperCase()}</h3>
            <div className="sub">{e.where}</div>
            <p>{e.note}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function Leadership() {
  const ref = useEnter('.badge-card')
  return (
    <div ref={ref}>
      <Head kicker="EVIDENCE · ID BADGES" title="STUDENT ORGANIZATIONS" />
      <div className="cards">
        {leadership.map((l) => (
          <div key={l.title} className="badge-card">
            <div className="clip" />
            <div className="photo-slot" style={{ background: '#d6cec0', color: '#45403a' }}>[ event photo ]</div>
            <div className="bar" />
            <h3>{l.title.toUpperCase()}</h3>
            <div className="sub">{l.org} · {l.when}</div>
            <p>{l.note}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function Who() {
  const ref = useEnter('.polaroid, .dossier .row')
  return (
    <div ref={ref}>
      <Head kicker="EXHIBIT 0 · ABOUT" title="ABOUT" />
      <div className="who">
        <Polaroid caption={subject.name} />
        <div className="dossier">
          <div className="row"><span>NAME</span><span>{subject.name}</span></div>
          <div className="row"><span>LOCATION</span><span>{subject.location}</span></div>
          {subject.traits.map(([k, v]) => <div className="row" key={k}><span>{k.toUpperCase()}</span><span>{v}</span></div>)}
          <div className="row"><span>MOTIVE</span><span>{subject.role}</span></div>
        </div>
      </div>
    </div>
  )
}

const VIEWS: Record<ObjectId, () => JSX.Element> = { who: Who, education: Education, projects: Projects, experience: Experience, skills: Skills, wins: Wins, leadership: Leadership }
const LABELS: Record<ObjectId, string> = { who: 'About', education: 'Education', projects: 'Projects', experience: 'Experience', skills: 'Skills', wins: 'Hackathons', leadership: 'Student organizations' }

export function ObjectView() {
  const open = useStore((s) => s.open)
  if (!open) return null
  const V = VIEWS[open]
  return (
    <Shell label={LABELS[open]} key={open}>
      <V />
    </Shell>
  )
}
