import { useStore, type ObjectId } from '../store'

const OBJS: { id: ObjectId; t: string; bg: string; fg: string }[] = [
  { id: 'who', t: 'ABOUT', bg: '#3b352e', fg: '#e9e4da' },
  { id: 'education', t: 'EDUCATION', bg: '#efe6cf', fg: '#1e1a16' },
  { id: 'projects', t: 'PROJECTS', bg: '#c9b79c', fg: '#1e1a16' },
  { id: 'experience', t: 'EXPERIENCE', bg: '#efeae0', fg: '#1e1a16' },
  { id: 'skills', t: 'SKILLS', bg: '#4a3a2c', fg: '#efeae0' },
  { id: 'wins', t: 'HACKATHONS', bg: '#c9a227', fg: '#2f2410' },
  { id: 'leadership', t: 'STUDENT ORGS', bg: '#efeae0', fg: '#1e1a16' },
]

export function MobileBoard() {
  const s = useStore()
  if (!s.started || s.open || s.report || s.overlay) return null
  return (
    <div className="mobile">
      <div className="brief">Namrata Pillai · NP-2028<br />Pick anything to open it.</div>
      <div className="mgrid">
        {OBJS.map((o, i) => (
          <button key={o.id} className="mobj" style={{ background: o.bg, color: o.fg, transform: `rotate(${i % 2 ? 1.2 : -1.2}deg)` }} onClick={() => s.openObject(o.id)}>
            {o.t}
          </button>
        ))}
      </div>
      <div className="mdesk">
        <button onClick={() => s.setOverlay('interrogate')}>● interrogate</button>
        <button onClick={() => s.setOverlay('timeline')}>timeline</button>
        <button onClick={() => s.setOverlay('phone')}>phone</button>
      </div>
    </div>
  )
}
