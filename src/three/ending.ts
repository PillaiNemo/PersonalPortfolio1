import gsap from 'gsap'
import { useStore } from '../store'

// Shared state for the closing sequence; 3D components read it every frame.
export const end = { lit: 0, flip: 0, stamp: 0 }
if (useStore.getState().solved) { end.lit = 1; end.flip = 1; end.stamp = 1 }

let tl: gsap.core.Timeline | null = null

function finish() {
  tl?.kill()
  tl = null
  window.removeEventListener('pointerdown', skip, true)
  window.removeEventListener('keydown', skip, true)
}

function land() {
  end.lit = 1; end.flip = 1; end.stamp = 1
  useStore.setState({ solved: true, ending: false, overlay: 'solve' })
}

function skip(e: Event) {
  e.preventDefault()
  e.stopPropagation()
  finish()
  useStore.getState().bump()
  land()
}

// Pull back to the room, snap the lights on, flip every card in a wave, stamp the file closed.
export function runEnding() {
  const s = useStore.getState()
  if (s.ending) return
  useStore.setState({ ending: true, focus: 'room', open: null, report: null, overlay: null, palette: false, hot: null, hoverLabel: null })
  if (s.reduced) { land(); return }
  end.flip = 0
  end.stamp = 0
  tl = gsap.timeline({ onComplete: finish })
    .to(end, { lit: 1, duration: 0.12, ease: 'steps(3)' }, 0.75)
    .to(end, { flip: 1, duration: 1.3, ease: 'none' }, 0.9)
    .to(end, { stamp: 1, duration: 0.22, ease: 'power4.in', onComplete: () => useStore.getState().bump() }, 2.2)
    .call(land, [], 2.75)
  // any click or key skips straight to the end
  window.setTimeout(() => {
    window.addEventListener('pointerdown', skip, true)
    window.addEventListener('keydown', skip, true)
  }, 0)
}

// "Back to the office": the case stays closed, the room goes dark again.
export function backToOffice() {
  useStore.setState({ overlay: null, focus: 'room' })
  gsap.to(end, { lit: 0, duration: 0.9, ease: 'power2.inOut' })
}
