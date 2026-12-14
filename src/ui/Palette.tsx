import { useEffect, useMemo, useState } from 'react'
import { cases } from '../content'
import { runEnding } from '../three/ending'
import { useStore, type ObjectId, type Overlay } from '../store'

type Item = { label: string; hint: string; run: () => void }

export function Palette() {
  const open = useStore((s) => s.palette)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const items = useMemo<Item[]>(() => {
    const s = useStore.getState
    const obj = (id: ObjectId, label: string) => ({ label, hint: 'board', run: () => s().openObject(id) })
    const ov = (o: Overlay, label: string, hint: string) => ({ label, hint, run: () => s().setOverlay(o) })
    return [
      obj('who', 'About'), obj('education', 'Education'), obj('projects', 'Projects'), obj('experience', 'Experience'),
      obj('skills', 'Skills · trace a string'), obj('wins', 'Hackathons'), obj('leadership', 'Student organizations'),
      ...cases.map((c) => ({ label: `${c.no} · ${c.title}`, hint: 'report', run: () => s().openReport(c.id) })),
      ov('interrogate', 'Question the suspect', 'tape recorder'), ov('phone', 'Contact', 'phone'), ov('timeline', 'Timeline', 'desk'),
      { label: 'Close the case', hint: 'ending', run: () => runEnding() },
      { label: 'Lights off / on', hint: 'switch', run: () => s().toggleLights() },
      { label: 'Plain résumé (skip mode)', hint: 'page', run: () => { window.location.href = '/resume.html' } },
    ]
  }, [])
  const list = items.filter((i) => i.label.toLowerCase().includes(q.toLowerCase()))

  useEffect(() => { setSel(0) }, [q, open])
  useEffect(() => { if (!open) setQ('') }, [open])

  if (!open) return null
  const go = (i: Item | undefined) => {
    if (!i) return
    useStore.setState({ palette: false, open: null, report: null, overlay: null })
    i.run()
  }
  return (
    <div className="palette" onClick={(e) => { if (e.target === e.currentTarget) useStore.getState().setPalette(false) }}>
      <div className="palette-box" role="dialog" aria-label="Jump to evidence">
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Jump to evidence…"
          aria-label="Search evidence"
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel((x) => Math.min(list.length - 1, x + 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setSel((x) => Math.max(0, x - 1)) }
            if (e.key === 'Enter') go(list[sel])
          }}
        />
        <ul>
          {list.map((i, k) => (
            <li key={i.label}><button className={k === sel ? 'sel' : ''} onMouseEnter={() => setSel(k)} onClick={() => go(i)}><span>{i.label}</span><span>{i.hint}</span></button></li>
          ))}
          {!list.length && <li style={{ padding: 14, color: 'var(--muted)', fontSize: 14 }}>No such lead, detective.</li>}
        </ul>
      </div>
    </div>
  )
}
