import { create } from 'zustand'
import type { CaseId } from './content'

export type ObjectId = 'who' | 'education' | 'projects' | 'experience' | 'skills' | 'wins' | 'leadership'
export type Overlay = 'interrogate' | 'phone' | 'timeline' | 'solve' | null
export type Focus = 'room' | 'board' | ObjectId

export const CLUES: Record<string, string> = {
  who: 'Opened About',
  education: 'Opened Education',
  campus: 'Opened case #01',
  habitx: 'Opened case #02',
  news: 'Opened case #03',
  experience: 'Opened the experience envelope',
  string: 'Pulled a skill string',
  wins: 'Opened Hackathons',
  leadership: 'Opened Student organizations',
  timeline: 'Read the timeline',
  ask3: 'Asked the suspect 3 questions',
  phone: 'Picked up the phone',
}
export const TOTAL_CLUES = Object.keys(CLUES).length
export const SOLVE_AT = 6

type Toast = { id: number; text: string }

type State = {
  started: boolean
  focus: Focus
  open: ObjectId | null
  report: CaseId | null
  overlay: Overlay
  palette: boolean
  lightsOff: boolean
  solved: boolean
  clues: string[]
  toasts: Toast[]
  hoverLabel: string | null
  hot: ObjectId | null
  ending: boolean
  kb: boolean
  seen: ObjectId[]
  shake: number
  shotAt: number
  questions: number
  reduced: boolean
  start: () => void
  warm: boolean
  openObject: (id: ObjectId) => void
  closeObject: () => void
  openReport: (id: CaseId) => void
  closeReport: () => void
  setOverlay: (o: Overlay) => void
  setPalette: (v: boolean) => void
  toggleLights: () => void
  clue: (id: string) => void
  setHover: (l: string | null) => void
  setHot: (id: ObjectId | null, kb?: boolean) => void
  bump: () => void
  shoot: () => void
  asked: () => void
  solve: () => void
  back: () => void
}

let toastId = 0

// Progress survives a reload: which cards were reviewed, and whether the file was closed.
const saved: { seen?: ObjectId[]; solved?: boolean } = (() => {
  try { return JSON.parse(localStorage.getItem('np-file') || '{}') } catch { return {} }
})()

export const useStore = create<State>((set, get) => ({
  started: false,
  warm: false,
  focus: 'room',
  open: null,
  report: null,
  overlay: null,
  palette: false,
  lightsOff: false,
  solved: saved.solved ?? false,
  clues: [],
  toasts: [],
  hoverLabel: null,
  hot: null,
  ending: false,
  kb: false,
  seen: saved.seen ?? [],
  shake: 0,
  shotAt: 0,
  questions: 0,
  reduced: typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  start: () => set({ started: true }),
  openObject: (id) => {
    const seen = get().seen.includes(id) ? get().seen : [...get().seen, id]
    set({ focus: id, open: null, report: null, overlay: null, hoverLabel: null, hot: null, kb: false, seen })
    // the board item sets `open` when its flight arrives; this is only a fallback (reduced motion, no 3D)
    window.setTimeout(() => { if (get().focus === id && !get().open) set({ open: id }) }, get().reduced ? 0 : 1400)
    if (id !== 'projects' && id !== 'skills') get().clue(id)
  },
  closeObject: () => set({ open: null, report: null, focus: 'board' }),
  openReport: (id) => { set({ report: id }); get().clue(id === 'hopeafrica' || id === 'edunet' ? 'experience' : id) },
  closeReport: () => set({ report: null }),
  setOverlay: (o) => {
    set({ overlay: o, hoverLabel: null })
    if (o === 'phone') get().clue('phone')
    if (o === 'timeline') get().clue('timeline')
  },
  setPalette: (v) => set({ palette: v }),
  toggleLights: () => set((s) => ({ lightsOff: !s.lightsOff })),
  clue: (id) => {
    const s = get()
    if (!CLUES[id] || s.clues.includes(id)) return
    const t = { id: ++toastId, text: `+1 clue · ${CLUES[id]}` }
    set({ clues: [...s.clues, id], toasts: [...s.toasts, t] })
    window.setTimeout(() => set((st) => ({ toasts: st.toasts.filter((x) => x.id !== t.id) })), 2600)
  },
  setHover: (l) => set({ hoverLabel: l }),
  setHot: (id, kb = false) => set({ hot: id, kb }),
  bump: () => set({ shake: performance.now() }),
  shoot: () => {
    if (performance.now() - get().shotAt < 3600) return
    set({ shotAt: performance.now() })
    window.setTimeout(() => {
      const t = { id: ++toastId, text: 'Swish. Not a clue. Just showing off.' }
      set((st) => ({ toasts: [...st.toasts, t] }))
      window.setTimeout(() => set((st) => ({ toasts: st.toasts.filter((x) => x.id !== t.id) })), 2600)
    }, 1300)
  },
  asked: () => {
    const n = get().questions + 1
    set({ questions: n })
    if (n >= 3) get().clue('ask3')
  },
  solve: () => { set({ solved: true }); get().bump() },
  back: () => {
    const s = get()
    if (s.palette) return set({ palette: false })
    if (s.report) return set({ report: null })
    if (s.overlay) return set({ overlay: null })
    if (s.open || (s.focus !== 'room' && s.focus !== 'board')) return set({ open: null, focus: 'board' })
    if (s.focus === 'board') return set({ focus: 'room' })
  },
}))

useStore.subscribe((s) => {
  try { localStorage.setItem('np-file', JSON.stringify({ seen: s.seen, solved: s.solved })) } catch { /* private mode */ }
})

if (import.meta.env.DEV) (window as unknown as { __s: typeof useStore }).__s = useStore
