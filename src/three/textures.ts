import * as THREE from 'three'

// Procedural textures drawn at runtime (no image files). Swap for photo scans later if wanted.

const cache = new Map<string, THREE.Texture>()

function make(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, repeat = 1) {
  if (cache.has(key)) return cache.get(key)!
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d')!
  draw(ctx, w, h)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat !== 1) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(repeat, repeat)
  }
  cache.set(key, t)
  return t
}

function rand(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

function speckle(c: CanvasRenderingContext2D, w: number, h: number, base: string, dots: [string, number][], n: number, size: [number, number], seed = 7) {
  const r = rand(seed)
  c.fillStyle = base
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < n; i++) {
    const [col, a] = dots[Math.floor(r() * dots.length)]
    c.globalAlpha = a * (0.4 + r() * 0.6)
    c.fillStyle = col
    const s = size[0] + r() * (size[1] - size[0])
    c.beginPath()
    c.ellipse(r() * w, r() * h, s, s * (0.5 + r() * 0.8), r() * Math.PI, 0, Math.PI * 2)
    c.fill()
  }
  c.globalAlpha = 1
}

export const corkTex = () =>
  make('cork', 1024, 1024, (c, w, h) => {
    speckle(c, w, h, '#7a5c3e', [['#5a3f27', 0.7], ['#9c7a55', 0.6], ['#3e2a18', 0.5], ['#b38f66', 0.35]], 26000, [0.8, 3.2], 11)
  }, 1)

export const kraftTex = () =>
  make('kraft', 512, 512, (c, w, h) => {
    speckle(c, w, h, '#c4ae8c', [['#a8916e', 0.35], ['#d8c4a2', 0.35], ['#8c7656', 0.25]], 5000, [0.5, 1.6], 3)
    c.strokeStyle = 'rgba(80,60,40,0.12)'
    for (let i = 0; i < 40; i++) { c.beginPath(); c.moveTo(0, i * 13 + 4); c.lineTo(w, i * 13 + 6); c.stroke() }
  })

export const paperTex = () =>
  make('paper', 512, 512, (c, w, h) => {
    speckle(c, w, h, '#ece6da', [['#d6cdbb', 0.3], ['#fffaf0', 0.4]], 3000, [0.5, 1.5], 5)
  })

export const wallTex = () =>
  make('wall', 1024, 1024, (c, w, h) => {
    speckle(c, w, h, '#2a2420', [['#1d1916', 0.6], ['#3a322b', 0.5], ['#141110', 0.4]], 30000, [0.6, 2.6], 21)
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, 'rgba(0,0,0,0.35)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  }, 1)

export const woodTex = () =>
  make('wood', 1024, 1024, (c, w, h) => {
    c.fillStyle = '#2b1d14'
    c.fillRect(0, 0, w, h)
    const r = rand(9)
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = `rgba(${20 + r() * 40},${12 + r() * 25},${8 + r() * 15},${0.25 + r() * 0.35})`
      c.lineWidth = 1 + r() * 3
      const y = r() * h
      c.beginPath()
      c.moveTo(0, y)
      for (let x = 0; x <= w; x += 64) c.lineTo(x, y + Math.sin(x * 0.01 + i) * 6 + (r() - 0.5) * 4)
      c.stroke()
    }
  })

export const ballTex = () =>
  make('ball', 512, 256, (c, w, h) => {
    speckle(c, w, h, '#c4581f', [['#a8461a', 0.5], ['#d86a2c', 0.4]], 6000, [0.6, 1.4], 4)
    c.strokeStyle = '#1a0e08'
    c.lineWidth = 5
    c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke()
    c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke()
    c.beginPath(); c.ellipse(w / 4, h / 2, w / 9, h / 2, 0, 0, Math.PI * 2); c.stroke()
    c.beginPath(); c.ellipse((3 * w) / 4, h / 2, w / 9, h / 2, 0, 0, Math.PI * 2); c.stroke()
  })

export const envelopeTex = () =>
  make('envelope', 512, 340, (c, w, h) => {
    speckle(c, w, h, '#e7dfcf', [['#cfc4ae', 0.3]], 2000, [0.5, 1.3], 8)
    c.strokeStyle = 'rgba(90,70,50,0.45)'
    c.lineWidth = 3
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w / 2, h * 0.52); c.lineTo(w, 0); c.stroke()
    c.beginPath(); c.moveTo(0, h); c.lineTo(w * 0.42, h * 0.48); c.stroke()
    c.beginPath(); c.moveTo(w, h); c.lineTo(w * 0.58, h * 0.48); c.stroke()
    c.fillStyle = '#8a1c12'
    c.beginPath(); c.arc(w / 2, h * 0.52, 26, 0, Math.PI * 2); c.fill()
  })

// Placeholder suspect portrait: a drawn silhouette, replaced by public/evidence/portrait.jpg when present.
export const silhouetteTex = () =>
  make('silhouette', 512, 640, (c, w, h) => {
    const g = c.createRadialGradient(w * 0.35, h * 0.3, 20, w * 0.5, h * 0.5, w * 0.9)
    g.addColorStop(0, '#6b5a4a')
    g.addColorStop(1, '#1a1512')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#0d0b0a'
    c.beginPath(); c.ellipse(w / 2, h * 0.4, w * 0.17, h * 0.17, 0, 0, Math.PI * 2); c.fill()
    c.beginPath(); c.ellipse(w / 2, h * 0.98, w * 0.42, h * 0.36, 0, Math.PI, 0); c.fill()
    c.fillRect(w * 0.44, h * 0.52, w * 0.12, h * 0.12)
  })
