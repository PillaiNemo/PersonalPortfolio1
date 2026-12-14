import { useEffect, useRef, useState } from 'react'
import { cases, interrogation, type CaseId } from '../content'
import { useStore } from '../store'
import { Shell } from './common'

type Line = { who: 'q' | 'a'; text: string; cite?: CaseId; typing?: boolean }

function answer(q: string) {
  const s = q.toLowerCase()
  let best = null as (typeof interrogation)[number] | null
  let score = 0
  for (const qa of interrogation) {
    const n = qa.keys.filter((k) => s.includes(k)).length
    if (n > score) { score = n; best = qa }
  }
  return best ?? { a: 'No comment, detective. Check the board.', keys: [], q }
}

export function Interrogation() {
  const reduced = useStore((s) => s.reduced)
  const asked = useStore((s) => s.asked)
  const openReport = useStore((s) => s.openReport)
  const [lines, setLines] = useState<Line[]>([
    { who: 'a', text: 'You again. Fine. Ask your questions, detective. I’ve got nothing to hide. Mostly.' },
  ])
  const [val, setVal] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const busy = lines.some((l) => l.typing)

  useEffect(() => { end.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'end' }) }, [lines, reduced])

  const ask = (q: string) => {
    if (!q.trim() || busy) return
    const r = answer(q)
    asked()
    setVal('')
    setLines((ls) => [...ls, { who: 'q', text: q }, { who: 'a', text: '', cite: r.cite, typing: true }])
    const full = r.a
    if (reduced) {
      setLines((ls) => ls.map((l, i) => (i === ls.length - 1 ? { ...l, text: full, typing: false } : l)))
      return
    }
    let i = 0
    const tick = () => {
      i += 2
      setLines((ls) => ls.map((l, k) => (k === ls.length - 1 ? { ...l, text: full.slice(0, i), typing: i < full.length } : l)))
      if (i < full.length) window.setTimeout(tick, 18)
    }
    window.setTimeout(tick, 450)
  }

  return (
    <Shell className="room" label="Interrogation room">
      <div className="room-inner">
        <div className="rec"><span><b>●</b> REC · TAPE 01 · INTERVIEW WITH SUBJECT</span><span>answers are drafts</span></div>
        {lines.map((l, i) => (
          <div key={i} className={`line ${l.who}`}>
            <span className="who-l">{l.who === 'q' ? 'Q' : 'A'}</span>
            <div>
              <div className="txt">{l.text}{l.typing && <span style={{ color: 'var(--signal)' }}>▍</span>}</div>
              {l.cite && !l.typing && (
                <button className="cite" onClick={() => openReport(l.cite!)}>
                  → pull {cases.find((c) => c.id === l.cite)?.no} from the board
                </button>
              )}
            </div>
          </div>
        ))}
        <div ref={end} />
        <div className="chips">
          {interrogation.map((qa) => (
            <button key={qa.q} className="chip" onClick={() => ask(qa.q)} disabled={busy}>{qa.q}</button>
          ))}
        </div>
        <form className="ask" onSubmit={(e) => { e.preventDefault(); ask(val) }}>
          <label htmlFor="ask" style={{ position: 'absolute', left: -9999 }}>Ask the suspect a question</label>
          <input id="ask" value={val} onChange={(e) => setVal(e.target.value)} placeholder="Ask the suspect anything…" autoComplete="off" />
          <button type="submit" disabled={busy}>Ask</button>
        </form>
      </div>
    </Shell>
  )
}
