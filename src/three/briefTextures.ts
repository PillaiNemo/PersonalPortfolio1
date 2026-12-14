import * as THREE from 'three'

// Canvas-drawn props for the briefing desk. All text is real copy (no lorem / gibberish),
// and the headlines double as the first clues about the subject.

const cache = new Map<string, THREE.Texture>()

function rand(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

function make(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, transparent = false) {
  if (cache.has(key)) return cache.get(key)!
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const c = cv.getContext('2d')!
  if (!transparent) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h) }
  draw(c, w, h)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  cache.set(key, t)
  return t
}

export const DISPLAY = 'Anton, Impact, sans-serif'
export const MONO = '"JetBrains Mono", ui-monospace, monospace'
export const HAND = 'Caveat, cursive'
export const SERIF = 'Georgia, "Times New Roman", serif'

function paper(c: CanvasRenderingContext2D, w: number, h: number, base: string, seed: number, age = 1) {
  const r = rand(seed)
  c.fillStyle = base
  c.fillRect(0, 0, w, h)
  // fibres + speckle
  for (let i = 0; i < 2600 * age; i++) {
    c.globalAlpha = 0.04 + r() * 0.06
    c.fillStyle = r() > 0.5 ? '#7a6a55' : '#ffffff'
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
  }
  // edge burn / vignette
  const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(1, `rgba(70,45,20,${0.35 * age})`)
  c.globalAlpha = 1
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  // a fold line
  c.globalAlpha = 0.12
  c.fillStyle = '#000'
  c.fillRect(0, h * (0.45 + r() * 0.1), w, 2)
  c.globalAlpha = 1
}

function textBars(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, lh = 14, color = 'rgba(40,34,28,0.55)') {
  const r = rand(seed)
  c.fillStyle = color
  for (let yy = y; yy < y + h - lh; yy += lh) {
    const end = r() < 0.12 ? w * (0.3 + r() * 0.5) : w
    let xx = x
    while (xx < x + end) {
      const ww = 10 + r() * 38
      c.fillRect(xx, yy, Math.min(ww, x + end - xx), lh * 0.42)
      xx += ww + 5
    }
  }
}

function noirPhoto(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, kind: 'court' | 'laptop' | 'stage' | 'street', seed: number) {
  const r = rand(seed)
  c.save()
  c.beginPath(); c.rect(x, y, w, h); c.clip()
  const g = c.createLinearGradient(x, y, x, y + h)
  g.addColorStop(0, '#2b2722'); g.addColorStop(1, '#0e0c0a')
  c.fillStyle = g; c.fillRect(x, y, w, h)
  const glow = (gx: number, gy: number, rad: number, a: number) => {
    const rg = c.createRadialGradient(gx, gy, 0, gx, gy, rad)
    rg.addColorStop(0, `rgba(255,226,180,${a})`); rg.addColorStop(1, 'rgba(255,226,180,0)')
    c.fillStyle = rg; c.fillRect(x, y, w, h)
  }
  c.fillStyle = '#060504'
  if (kind === 'court') {
    glow(x + w * 0.7, y + h * 0.1, w * 0.7, 0.55)
    c.fillRect(x + w * 0.62, y + h * 0.18, w * 0.05, h * 0.9) // pole
    c.fillRect(x + w * 0.38, y + h * 0.16, w * 0.32, h * 0.2) // backboard
    c.strokeStyle = '#060504'; c.lineWidth = w * 0.02
    c.beginPath(); c.ellipse(x + w * 0.45, y + h * 0.4, w * 0.08, w * 0.025, 0, 0, Math.PI * 2); c.stroke()
    c.beginPath(); c.arc(x + w * 0.22, y + h * 0.62, w * 0.07, 0, Math.PI * 2); c.fill() // ball mid-air
  } else if (kind === 'laptop') {
    glow(x + w * 0.5, y + h * 0.55, w * 0.6, 0.6)
    c.fillStyle = 'rgba(210,235,255,0.85)'
    c.fillRect(x + w * 0.25, y + h * 0.3, w * 0.5, h * 0.32)
    c.fillStyle = 'rgba(20,40,60,0.8)'
    for (let i = 0; i < 7; i++) c.fillRect(x + w * 0.29, y + h * (0.34 + i * 0.035), w * (0.1 + r() * 0.3), h * 0.012)
    c.fillStyle = '#060504'
    c.beginPath(); c.moveTo(x + w * 0.15, y + h * 0.7); c.lineTo(x + w * 0.85, y + h * 0.7); c.lineTo(x + w * 0.95, y + h * 0.78); c.lineTo(x + w * 0.05, y + h * 0.78); c.fill()
    c.fillStyle = 'rgba(255,220,170,0.7)'; c.font = `${w * 0.07}px ${MONO}`; c.fillText('02:13', x + w * 0.06, y + h * 0.14)
  } else if (kind === 'stage') {
    glow(x + w * 0.5, y, w * 0.8, 0.7)
    c.fillStyle = '#060504'
    for (let i = 0; i < 4; i++) { const px = x + w * (0.2 + i * 0.2); c.beginPath(); c.arc(px, y + h * 0.55, w * 0.06, 0, Math.PI * 2); c.fill(); c.fillRect(px - w * 0.07, y + h * 0.6, w * 0.14, h * 0.4) }
    c.fillRect(x, y + h * 0.85, w, h * 0.15)
  } else {
    glow(x + w * 0.3, y + h * 0.3, w * 0.5, 0.5)
    for (let i = 0; i < 6; i++) c.fillRect(x + i * w * 0.18, y + h * (0.2 + r() * 0.3), w * 0.14, h)
    c.fillStyle = 'rgba(255,200,140,0.6)'
    for (let i = 0; i < 14; i++) c.fillRect(x + r() * w, y + h * (0.3 + r() * 0.4), w * 0.02, h * 0.02)
  }
  // film grain
  for (let i = 0; i < 1600; i++) { c.globalAlpha = r() * 0.12; c.fillStyle = r() > 0.5 ? '#fff' : '#000'; c.fillRect(x + r() * w, y + r() * h, 2, 2) }
  c.globalAlpha = 1
  c.restore()
}

export const newspaperTex = (variant: 0 | 1) =>
  make(`news${variant}`, 1100, 1400, (c, w, h) => {
    paper(c, w, h, '#d8d0c0', 11 + variant, 1.2)
    c.fillStyle = '#1a1612'
    c.textAlign = 'center'
    c.font = `bold 92px ${SERIF}`
    c.fillText('The Midnight Ledger', w / 2, 118)
    c.fillRect(50, 140, w - 100, 4)
    c.font = `22px ${MONO}`
    c.fillText(variant ? 'CAMPUS · 2026' : 'TECH · 2025', w / 2, 178)
    c.fillRect(50, 192, w - 100, 2)
    c.textAlign = 'left'
    const heads = variant
      ? ['CAMPUS HUB GOES', 'LIVE FOR 2,000+', 'Hope Africa University, 2026']
      : ['3RD PLACE OF', '700 TEAMS', 'G-Hacks Hackathon 2025']
    c.font = `118px ${DISPLAY}`
    c.fillText(heads[0], 50, 330)
    c.fillText(heads[1], 50, 455)
    c.font = `italic 34px ${SERIF}`
    c.fillText(heads[2], 50, 515)
    noirPhoto(c, 50, 560, 560, 400, variant ? 'laptop' : 'stage', 31 + variant)
    c.font = `italic 20px ${SERIF}`
    c.fillText(variant ? 'Campus Hub, front end and design system.' : 'The team on stage at G-Hacks.', 50, 990)
    textBars(c, 640, 560, 410, 760, 5 + variant, 18)
    textBars(c, 50, 1020, 560, 330, 9 + variant, 18)
  })

export const polaroidTex = (kind: 'court' | 'laptop' | 'street', caption: string) =>
  make(`pol-${kind}`, 520, 620, (c, w, h) => {
    paper(c, w, h, '#ece6da', 3, 0.5)
    noirPhoto(c, 34, 34, w - 68, w - 68, kind, kind.length * 7)
    c.fillStyle = '#2a241e'
    c.font = `44px ${HAND}`
    c.textAlign = 'center'
    c.fillText(caption, w / 2, h - 46)
  })

export const reportTex = () =>
  make('report', 1000, 1300, (c, w, h) => {
    paper(c, w, h, '#ebe4d4', 21, 0.8)
    c.fillStyle = '#1e1a16'
    c.font = `78px ${DISPLAY}`
    c.fillText('PROFILE', 60, 130)
    c.font = `22px ${MONO}`
    c.fillText('FILE NP-2028', 62, 172)
    c.fillRect(60, 192, w - 120, 3)
    const rows: [string, string][] = [
      ['NAME', 'Namrata Pillai'],
      ['ROLE', 'Designer & developer'],
      ['STUDY', 'B.Tech CSE, Karunya'],
      ['TOOLS', 'React, Three.js, Figma'],
      ['BASED IN', 'Coimbatore, India'],
      ['STATUS', 'Open to internships'],
    ]
    rows.forEach(([k, v], i) => {
      const y = 270 + i * 112
      c.font = `22px ${MONO}`
      c.fillStyle = '#6b6156'
      c.fillText(k, 62, y)
      c.fillStyle = 'rgba(30,26,22,0.35)'
      c.fillRect(340, y + 12, w - 400, 2)
      c.fillStyle = '#1b2a4a'
      c.font = `54px ${HAND}`
      c.fillText(v, 350, y + 2)
    })
    // stamp
    c.save()
    c.translate(w - 270, h - 260)
    c.rotate(-0.22)
    c.strokeStyle = 'rgba(194,65,12,0.85)'
    c.lineWidth = 8
    c.strokeRect(-150, -60, 300, 120)
    c.fillStyle = 'rgba(194,65,12,0.85)'
    c.font = `78px ${DISPLAY}`
    c.textAlign = 'center'
    c.fillText('ON FILE', 0, 28)
    c.restore()
    // fingerprint
    fingerprint(c, 170, h - 190, 70, 'rgba(40,30,22,0.5)')
    // coffee ring
    c.strokeStyle = 'rgba(110,70,30,0.28)'
    c.lineWidth = 12
    c.beginPath(); c.arc(w - 220, 300, 110, 0.3, Math.PI * 1.8); c.stroke()
  })

export function fingerprint(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.save()
  c.translate(x, y)
  c.strokeStyle = color
  c.lineWidth = 2.5
  for (let i = 1; i < 14; i++) {
    c.beginPath()
    c.ellipse(0, 0, (r * i) / 14, (r * 1.3 * i) / 14, 0.15, 0.2 + i * 0.1, Math.PI * 2 - 0.3 - (i % 3) * 0.2)
    c.stroke()
  }
  c.restore()
}

export const evidenceLabelTex = () =>
  make('evlabel', 600, 300, (c, w, h) => {
    paper(c, w, h, '#f1ece2', 41, 0.2)
    c.fillStyle = '#c2410c'
    c.fillRect(0, 0, w, 60)
    c.fillStyle = '#fff'
    c.font = `40px ${DISPLAY}`
    c.fillText('EVIDENCE', 24, 45)
    c.fillStyle = '#1e1a16'
    c.font = `24px ${MONO}`
    c.fillText('ITEM 07 · USB DRIVE', 24, 110)
    c.fillText('FILE NP-2028', 24, 150)
    c.fillStyle = '#1b2a4a'
    c.font = `44px ${HAND}`
    c.fillText('resume.pdf', 24, 230)
  })

export const markerTex = (n: string) =>
  make(`marker${n}`, 256, 256, (c, w, h) => {
    c.fillStyle = '#e3b23c'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#16130f'
    c.font = `170px ${DISPLAY}`
    c.textAlign = 'center'
    c.fillText(n, w / 2, h / 2 + 62)
  })

export const smokeTex = () =>
  make('smoke', 256, 256, (c, w, h) => {
    const r = rand(77)
    for (let i = 0; i < 60; i++) {
      const x = w / 2 + (r() - 0.5) * w * 0.5, y = h / 2 + (r() - 0.5) * h * 0.5, rad = 20 + r() * 70
      const g = c.createRadialGradient(x, y, 0, x, y, rad)
      g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g; c.fillRect(0, 0, w, h)
    }
  }, true)

export const coffeeTex = () =>
  make('coffee', 256, 256, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2)
    g.addColorStop(0, '#1c0f07'); g.addColorStop(0.85, '#2a170b'); g.addColorStop(1, '#5a3a20')
    c.fillStyle = g; c.fillRect(0, 0, w, h)
    c.strokeStyle = 'rgba(255,230,200,0.15)'; c.lineWidth = 3
    c.beginPath(); c.arc(w / 2 - 20, h / 2 - 20, 40, 0, Math.PI * 1.2); c.stroke()
  })

export const ringTex = () =>
  make('ring', 256, 256, (c, w, h) => {
    c.strokeStyle = 'rgba(60,30,10,0.35)'
    c.lineWidth = 9
    c.beginPath(); c.arc(w / 2, h / 2, w * 0.4, 0.4, Math.PI * 1.9); c.stroke()
    c.lineWidth = 3
    c.beginPath(); c.arc(w / 2 + 4, h / 2 + 3, w * 0.37, 1, Math.PI * 1.4); c.stroke()
  }, true)

// Grunge fill for the DOM title (background-clip: text). Returns a data URL.
let grunge = ''
export function grungeURL() {
  if (grunge) return grunge
  const cv = document.createElement('canvas')
  cv.width = 900; cv.height = 400
  const c = cv.getContext('2d')!
  const r = rand(123)
  c.fillStyle = '#ece5d6'
  c.fillRect(0, 0, 900, 400)
  for (let i = 0; i < 5000; i++) {
    c.globalAlpha = r() * 0.25
    c.fillStyle = r() > 0.35 ? '#8a7d6a' : '#fffaf0'
    const s = r() * 3
    c.fillRect(r() * 900, r() * 400, s, s)
  }
  c.globalAlpha = 0.5
  c.strokeStyle = '#6d604e'
  for (let i = 0; i < 26; i++) {
    c.lineWidth = 0.5 + r()
    c.beginPath()
    const x = r() * 900, y = r() * 400
    c.moveTo(x, y)
    c.lineTo(x + (r() - 0.5) * 160, y + (r() - 0.5) * 60)
    c.stroke()
  }
  for (let i = 0; i < 40; i++) {
    c.globalAlpha = 0.2 + r() * 0.5
    c.fillStyle = '#1a1612'
    c.beginPath(); c.ellipse(r() * 900, r() * 400, 1 + r() * 6, 1 + r() * 3, r() * 3, 0, Math.PI * 2); c.fill()
  }
  grunge = cv.toDataURL('image/png')
  return grunge
}
