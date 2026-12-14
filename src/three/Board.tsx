import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { type RopeCtl } from './Rope'
import { placeCursor } from '../ui/cursor'
import { end } from './ending'
import { FONTS } from './fonts'
import { corkTex, envelopeTex, kraftTex, paperTex, silhouetteTex, woodTex } from './textures'
import { useStore, TOTAL_CLUES, type ObjectId } from '../store'
import { subject, uvNotes } from '../content'

export const BOARD_POS = new THREE.Vector3(0, 2.15, -1.42)
export const BOARD_W = 3.6
export const BOARD_H = 2.2

// About sits in the middle; everything else is strung to it.
export const OBJECTS: { id: ObjectId; label: string; pos: [number, number]; rot: number; pin: [number, number]; stamp: [number, number]; scale?: number }[] = [
  { id: 'who', label: 'About', pos: [0, 0.02], rot: 0.02, pin: [0, 0.335], stamp: [0.15, -0.14] },
  { id: 'education', label: 'Education', pos: [0, 0.75], rot: -0.03, pin: [0, 0.93], stamp: [0.17, -0.07], scale: 0.8 },
  { id: 'projects', label: 'Projects', pos: [-1.22, 0.5], rot: -0.04, pin: [-1.22, 0.75], stamp: [0.2, -0.06], scale: 0.95 },
  { id: 'experience', label: 'Experience', pos: [1.22, 0.5], rot: 0.05, pin: [1.22, 0.73], stamp: [0.17, 0.07], scale: 0.95 },
  { id: 'skills', label: 'Skills', pos: [-1.22, -0.5], rot: -0.05, pin: [-1.4, -0.23], stamp: [0.13, 0.02], scale: 0.9 },
  { id: 'wins', label: 'Hackathons', pos: [0, -0.74], rot: 0.04, pin: [0, -0.54], stamp: [0.1, -0.12], scale: 0.8 },
  { id: 'leadership', label: 'Student organizations', pos: [1.22, -0.5], rot: -0.06, pin: [1.22, -0.23], stamp: [0.12, 0.11], scale: 0.9 },
]
// Strings run straight and taut from under the About card to under each card; no pins at the ends.
const STRINGS: { id: ObjectId; a: [number, number]; b: [number, number] }[] = [
  { id: 'education', a: [0.02, 0.1], b: [0.03, 0.72] },
  { id: 'projects', a: [-0.05, 0.12], b: [-1.15, 0.48] },
  { id: 'experience', a: [0.05, 0.12], b: [1.15, 0.47] },
  { id: 'skills', a: [-0.05, -0.08], b: [-0.99, -0.43] },
  { id: 'leadership', a: [0.05, -0.08], b: [1.15, -0.46] },
  { id: 'wins', a: [-0.02, -0.1], b: [-0.02, -0.72] },
]

// A length of red cotton string lying flat on the cork, tucked under the cards at both ends.
function Thread({ a, b }: { a: [number, number]; b: [number, number] }) {
  const { pos, len, rot } = useMemo(() => {
    const dx = b[0] - a[0], dy = b[1] - a[1]
    return { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.006] as [number, number, number], len: Math.hypot(dx, dy), rot: Math.atan2(dy, dx) }
  }, [a, b])
  // cylinders run along Y; turn it to lie along the string's direction
  return (
    <mesh position={pos} rotation={[0, 0, rot - Math.PI / 2]} castShadow receiveShadow>
      <cylinderGeometry args={[0.0038, 0.0038, len, 6, 1]} />
      <meshStandardMaterial color="#b3261a" roughness={0.85} />
    </mesh>
  )
}

// Shared with the camera/lens: which item is in the air and where it is.
export const pick = { id: null as ObjectId | null, world: new THREE.Vector3(), k: 0 }
const FLY: Partial<Record<ObjectId, number>> = {}
const ROPES: Record<ObjectId, RopeCtl> = Object.fromEntries(OBJECTS.map((o) => [o.id, { tight: 0, slack: 1.022, pluck: 0 }])) as Record<ObjectId, RopeCtl>

const ink = '#1e1a16'

function useBusy() {
  return useStore((s) => !!(s.open || s.report || s.overlay || s.palette || !s.started))
}

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

// One board item. The outer group sits on the pin, so the paper hinges there: it tilts toward the
// cursor, swings when you let go, and on click unpins and flies to the camera.
function Evidence({ id, label, pos, rot, pin, scale = 1, children }: { id: ObjectId; label: string; pos: [number, number]; rot: number; pin: [number, number]; scale?: number; children: ReactNode }) {
  const outer = useRef<THREE.Group>(null)
  const busy = useBusy()
  const hot = useStore((s) => s.hot === id)
  const kb = useStore((s) => s.kb)
  const picked = useStore((s) => s.focus === id)
  const open = useStore((s) => s.open === id)
  const reduced = useStore((s) => s.reduced)
  const openObject = useStore((s) => s.openObject)
  const sim = useRef({ a: rot, v: 0, tx: 0, ty: 0, fly: 0, hot: false })
  const v = useMemo(() => ({
    home: new THREE.Vector3(pin[0], pin[1], 0.03),
    off: new THREE.Vector3(pos[0] - pin[0], pos[1] - pin[1], 0),
    cam: new THREE.Vector3(), dir: new THREE.Vector3(), tgt: new THREE.Vector3(), w: new THREE.Vector3(), local: new THREE.Vector3(),
  }), [pin, pos])
  const ptr = useRef({ x: 0, y: 0 })

  useFrame((st, rawDt) => {
    const g = outer.current
    if (!g) return
    const dt = Math.min(rawDt, 1 / 30)
    const s = sim.current
    const rope = ROPES[id]

    // flight: 0 on the board, 1 held in front of the camera, 1.35 = passed through the lens (panel takes over)
    const goal = reduced ? 0 : picked ? (open ? 1.35 : 1) : 0
    const speed = goal > s.fly ? 1.65 : 1.5
    const fdt = Math.min(rawDt, 0.1)
    s.fly += THREE.MathUtils.clamp(goal - s.fly, -fdt * speed, fdt * speed)
    // hand over to the panel the moment the item arrives in front of the lens
    if (picked && !open && s.fly >= 1) useStore.setState({ open: id })
    FLY[id] = s.fly
    const e = ease(Math.min(1, s.fly))

    // hinge spring around the pin
    const hovering = hot && !picked
    if (hovering !== s.hot) {
      if (!hovering) s.v += (Math.random() > 0.5 ? 1 : -1) * 0.9 // let go: it swings
      s.hot = hovering
    }
    s.v += (-(s.a - rot) * 60 - s.v * 4.2) * dt
    s.a += s.v * dt
    const tx = hovering && !kb ? ptr.current.y * -0.22 : 0
    const ty = hovering && !kb ? ptr.current.x * 0.28 : 0
    s.tx += (tx - s.tx) * Math.min(1, dt * 10)
    s.ty += (ty - s.ty) * Math.min(1, dt * 10)

    // where the camera wants it: centred, ~1.35 units in front of the lens
    st.camera.getWorldPosition(v.cam)
    st.camera.getWorldDirection(v.dir)
    const D = s.fly <= 1 ? 1.35 : THREE.MathUtils.lerp(1.35, -0.25, (s.fly - 1) / 0.35)
    v.tgt.copy(v.cam).addScaledVector(v.dir, D).sub(BOARD_POS).sub(v.off)

    g.position.lerpVectors(v.home, v.tgt, e)
    g.position.z += Math.sin(Math.PI * e) * 0.35 + (hovering ? 0.05 : 0)
    // closing wave: cards flip over on their pins, top row first
    const wave = THREE.MathUtils.clamp((end.flip - ((0.95 - pos[1]) / 1.9) * 0.55) / 0.45, 0, 1)
    g.rotation.set(s.tx * (1 - e), s.ty * (1 - e) + Math.sin(Math.PI * e) * 0.45 + ease(wave) * Math.PI * 2, s.a * (1 - e))
    const sc = 1 + (hovering ? 0.04 : 0)
    g.scale.setScalar(g.scale.x + (sc - g.scale.x) * Math.min(1, dt * 8))

    // the string: taut on hover, slack while the item is off the board
    rope.tight = hovering ? 0.65 : 0
    rope.slack = s.fly > 0.02 ? 1.09 : 1.022

    if (s.fly > 0.01) {
      pick.id = id
      v.w.copy(v.off).applyEuler(g.rotation).add(g.position).add(BOARD_POS)
      pick.world.copy(v.w)
      pick.k = e
    } else if (pick.id === id) {
      pick.id = null
      pick.k = 0
    }
  })

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (busy) return
    if (useStore.getState().hot !== id) ROPES[id].pluck++
    useStore.setState({ hot: id, kb: false, hoverLabel: label })
  }
  const move = (e: ThreeEvent<PointerEvent>) => {
    if (!outer.current) return
    v.local.copy(e.point).sub(BOARD_POS).sub(outer.current.position).sub(v.off)
    ptr.current.x = THREE.MathUtils.clamp(v.local.x / 0.35, -1, 1)
    ptr.current.y = THREE.MathUtils.clamp(v.local.y / 0.35, -1, 1)
  }
  const out = () => {
    if (useStore.getState().hot === id) useStore.setState({ hot: null, hoverLabel: null })
  }
  useEffect(() => { if (busy && useStore.getState().hot === id) useStore.setState({ hot: null, hoverLabel: null }) }, [busy, id])
  return (
    <group ref={outer} position={[pin[0], pin[1], 0.03]} rotation={[0, 0, rot]}>
      <group
        position={[pos[0] - pin[0], pos[1] - pin[1], 0]}
        scale={scale}
        onPointerOver={over}
        onPointerMove={move}
        onPointerOut={out}
        onClick={(e) => { e.stopPropagation(); if (busy) return; out(); openObject(id) }}
      >
        {children}
      </group>
    </group>
  )
}

const developVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
`
const developFrag = /* glsl */ `
uniform sampler2D map; uniform float progress; uniform float time;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec3 photo = texture2D(map, vUv).rgb;
  float g = dot(photo, vec3(0.299,0.587,0.114));
  vec3 sepia = vec3(g*1.08, g*0.95, g*0.78);
  float n = noise(vUv*6.0 + time*0.05)*0.6 + noise(vUv*18.0)*0.4;
  float d = 1.0 - smoothstep(progress - 0.15, progress + 0.15, n);
  d = clamp(progress < 0.02 ? 0.0 : d, 0.0, 1.0);
  vec3 developed = mix(sepia, photo, smoothstep(0.6, 1.0, progress));
  vec3 blank = vec3(0.16,0.14,0.12) + 0.04*noise(vUv*40.0);
  gl_FragColor = vec4(mix(blank, developed, d), 1.0);
  #include <colorspace_fragment>
}
`

export function usePortrait() {
  const [tex, setTex] = useState<THREE.Texture>(() => silhouetteTex())
  useEffect(() => {
    new THREE.TextureLoader().load(subject.portrait, (t) => { t.colorSpace = THREE.SRGBColorSpace; setTex(t) }, undefined, () => {})
  }, [])
  return tex
}

function Polaroid() {
  const tex = usePortrait()
  const hot = useStore((s) => s.hot === 'who' || s.seen.includes('who'))
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, progress: { value: 0 }, time: { value: 0 } },
    vertexShader: developVert, fragmentShader: developFrag,
  }), [tex])
  const developed = useRef(false)
  useFrame((st, dt) => {
    if (hot) developed.current = true
    const target = developed.current ? 1 : 0
    mat.uniforms.progress.value += (target - mat.uniforms.progress.value) * Math.min(1, dt * 0.9)
    mat.uniforms.time.value = st.clock.elapsedTime
  })
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.6, 0.008]} />
        <meshStandardMaterial map={paperTex()} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.045, 0.005]} material={mat}>
        <planeGeometry args={[0.42, 0.42]} />
      </mesh>
      <Label y={-0.225} size={0.075} z={0.006}>ABOUT</Label>
    </group>
  )
}

function Label({ children, y = -0.15, size = 0.085, color = ink, x = 0, z = 0.012 }: { children: string; y?: number; size?: number; color?: string; x?: number; z?: number }) {
  return <Text font={FONTS.anton} fontSize={size} position={[x, y, z]} color={color} anchorX="center">{children}</Text>
}

function Folders() {
  const k = kraftTex()
  return (
    <group>
      {[[0.04, -0.03, 0.1, -0.004], [0.02, -0.015, 0.05, -0.002], [0, 0, -0.02, 0]].map(([x, y, r, z], i) => (
        <group key={i} position={[x, y, z]} rotation={[0, 0, r]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.48, 0.006]} />
            <meshStandardMaterial map={k} color={i === 2 ? '#ffffff' : '#d9ccb4'} roughness={0.9} />
          </mesh>
          <mesh position={[-0.22, 0.255, 0]} castShadow>
            <boxGeometry args={[0.22, 0.05, 0.006]} />
            <meshStandardMaterial map={k} roughness={0.9} />
          </mesh>
        </group>
      ))}
      <Text font={FONTS.mono} fontSize={0.032} position={[-0.31, 0.17, 0.008]} anchorX="left" color="#4a4038">CASE FILES · 3</Text>
      <Label y={-0.13} size={0.11}>PROJECTS</Label>
    </group>
  )
}

function Envelope() {
  return (
    <group>
      <mesh position={[0.05, 0.04, -0.004]} rotation={[0, 0, 0.08]} castShadow>
        <boxGeometry args={[0.7, 0.46, 0.005]} />
        <meshStandardMaterial map={envelopeTex()} color="#d8cfbd" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.46, 0.006]} />
        <meshStandardMaterial map={envelopeTex()} roughness={0.9} />
      </mesh>
      <Label y={-0.16} size={0.08}>EXPERIENCE</Label>
    </group>
  )
}

function Bag() {
  const tags = ['#ff5a1f', '#efeae0', '#c9a227', '#efeae0', '#8fb3c9']
  return (
    <group>
      {tags.map((c, i) => (
        <mesh key={i} position={[-0.15 + (i % 3) * 0.15, -0.05 - Math.floor(i / 3) * 0.14, -0.01]} rotation={[0, 0, (i - 2) * 0.3]}>
          <boxGeometry args={[0.13, 0.06, 0.004]} />
          <meshStandardMaterial color={c} roughness={0.6} />
        </mesh>
      ))}
      <mesh castShadow>
        <boxGeometry args={[0.56, 0.62, 0.03]} />
        <meshPhysicalMaterial color="#f4efe6" transmission={0.92} roughness={0.18} thickness={0.05} ior={1.35} transparent opacity={0.9} clearcoat={1} clearcoatRoughness={0.2} />
      </mesh>
      <mesh position={[0, 0.29, 0.017]}>
        <boxGeometry args={[0.56, 0.05, 0.004]} />
        <meshStandardMaterial color="#b3361b" roughness={0.6} />
      </mesh>
      <Text font={FONTS.anton} fontSize={0.042} position={[0, 0.29, 0.02]} color="#efeae0" anchorX="center" anchorY="middle">SKILLS</Text>
    </group>
  )
}

// Education: a plain square card.
function Certificate() {
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.5, 0.004]} />
        <meshStandardMaterial map={paperTex()} color="#efe9dc" roughness={0.9} />
      </mesh>
      <Label y={0} size={0.09} z={0.004}>EDUCATION</Label>
    </group>
  )
}

// Hackathons: a square sticky note, slightly curled at the bottom corner.
function Note() {
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.5, 0.004]} />
        <meshStandardMaterial color="#d9b84a" roughness={0.85} />
      </mesh>
      <mesh position={[0.2, -0.2, 0.012]} rotation={[0.5, -0.5, 0.78]} castShadow>
        <planeGeometry args={[0.09, 0.06]} />
        <meshStandardMaterial color="#c7a43c" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.22, 0.003]}>
        <planeGeometry args={[0.5, 0.06]} />
        <meshStandardMaterial color="#c9a63a" roughness={0.9} />
      </mesh>
      <Label y={0.02} size={0.085} z={0.004}>HACKATHONS</Label>
      <Text font={FONTS.caveat} fontSize={0.055} position={[0, -0.1, 0.004]} color="#3a2f14" anchorX="center">3rd of 700 teams</Text>
    </group>
  )
}

function Badge() {
  return (
    <group>
      <RoundedBox args={[0.5, 0.62, 0.02]} radius={0.03} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial color="#efeae0" roughness={0.5} />
      </RoundedBox>
      <mesh position={[0, 0.25, 0.012]}>
        <boxGeometry args={[0.12, 0.025, 0.004]} />
        <meshStandardMaterial color="#121110" />
      </mesh>
      <mesh position={[0, 0.06, 0.012]}>
        <planeGeometry args={[0.2, 0.22]} />
        <meshStandardMaterial color="#3b352e" />
      </mesh>
      <mesh position={[0, -0.14, 0.012]}>
        <planeGeometry args={[0.5, 0.06]} />
        <meshStandardMaterial color="#ff5a1f" />
      </mesh>
      <Text font={FONTS.anton} fontSize={0.05} lineHeight={1} position={[0, -0.24, 0.012]} color={ink} anchorX="center" anchorY="middle" textAlign="center">
        {'STUDENT\nORGANIZATIONS'}
      </Text>
    </group>
  )
}

function Pin({ p, id }: { p: [number, number]; id?: ObjectId }) {
  const m = useRef<THREE.Mesh>(null)
  const st = useRef({ z: 0.06, vz: 0, s: 1, out: false })
  useFrame((_, rawDt) => {
    if (!m.current || !id) return
    const dt = Math.min(rawDt, 1 / 30)
    const f = FLY[id] ?? 0
    const s = st.current
    const out = f > 0.04
    if (out && !s.out) s.vz = 1.6 // pops
    if (!out && s.out) { s.vz = -1.2; ROPES[id].pluck++ } // pushed back in: string twangs
    s.out = out
    const zGoal = out ? 0.22 : 0.06
    s.vz += ((zGoal - s.z) * 120 - s.vz * 10) * dt
    s.z += s.vz * dt
    s.s += ((out ? 0 : 1) - s.s) * Math.min(1, dt * (out ? 5 : 14))
    m.current.position.z = s.z
    m.current.scale.setScalar(Math.max(0.001, s.s))
  })
  return (
    <mesh ref={m} position={[p[0], p[1], 0.06]} castShadow>
      <sphereGeometry args={[0.022, 16, 16]} />
      <meshStandardMaterial color="#c0301b" roughness={0.3} metalness={0.2} />
    </mesh>
  )
}

// "REVIEWED" rubber stamp with a tick, drawn once.
let stampT: THREE.CanvasTexture | null = null
function stampTex() {
  if (stampT) return stampT
  const cv = document.createElement('canvas')
  cv.width = 512; cv.height = 192
  const c = cv.getContext('2d')!
  c.strokeStyle = c.fillStyle = '#c0301b'
  c.lineWidth = 10
  c.strokeRect(12, 22, 488, 148)
  c.lineWidth = 16; c.lineCap = 'round'; c.lineJoin = 'round'
  c.beginPath(); c.moveTo(48, 98); c.lineTo(84, 134); c.lineTo(148, 58); c.stroke()
  c.font = '400 92px Anton'
  c.textBaseline = 'middle'
  c.fillText('REVIEWED', 172, 100)
  // ink wear
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 900; i++) { c.globalAlpha = Math.random() * 0.6; c.fillRect(Math.random() * 512, Math.random() * 192, 2 + Math.random() * 3, 1 + Math.random() * 2) }
  stampT = new THREE.CanvasTexture(cv)
  stampT.colorSpace = THREE.SRGBColorSpace
  stampT.anisotropy = 4
  return stampT
}

function Stamp({ id, at, rot }: { id: ObjectId; at: [number, number]; rot: number }) {
  const seen = useStore((s) => s.seen.includes(id))
  const m = useRef<THREE.Mesh>(null)
  const k = useRef(0)
  useFrame((_, dt) => {
    if (!m.current) return
    const back = (FLY[id] ?? 0) < 0.03
    const want = seen && back ? 1 : 0
    k.current = want ? Math.min(1, k.current + dt * 3.2) : 0
    const e = k.current
    m.current.visible = e > 0
    const mat = m.current.material as THREE.MeshBasicMaterial
    mat.opacity = Math.min(1, e * 2.2) * 0.9
    m.current.scale.setScalar(1 + (1 - ease(e)) * 0.9)
  })
  return (
    <mesh ref={m} position={[at[0], at[1], 0.075]} rotation={[0, 0, rot]} visible={false}>
      <planeGeometry args={[0.3, 0.1125]} />
      <meshBasicMaterial map={stampTex()} transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

// CASE CLOSED, stamped across the About photo at the end.
let closedT: THREE.CanvasTexture | null = null
function closedTex() {
  if (closedT) return closedT
  const cv = document.createElement('canvas')
  cv.width = 1024; cv.height = 300
  const c = cv.getContext('2d')!
  c.strokeStyle = c.fillStyle = '#c0301b'
  c.lineWidth = 16
  c.strokeRect(18, 30, 988, 240)
  c.lineWidth = 5
  c.strokeRect(42, 54, 940, 192)
  c.font = '400 150px Anton'
  c.textAlign = 'center'; c.textBaseline = 'middle'
  c.fillText('CASE CLOSED', 512, 156)
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 1800; i++) { c.globalAlpha = Math.random() * 0.7; c.fillRect(Math.random() * 1024, Math.random() * 300, 2 + Math.random() * 4, 1 + Math.random() * 3) }
  closedT = new THREE.CanvasTexture(cv)
  closedT.colorSpace = THREE.SRGBColorSpace
  closedT.anisotropy = 4
  return closedT
}

function ClosedStamp() {
  const m = useRef<THREE.Mesh>(null)
  useFrame(() => {
    if (!m.current) return
    const k = end.stamp
    m.current.visible = k > 0.001
    m.current.scale.setScalar(1 + (1 - k) * 2.4)
    ;(m.current.material as THREE.MeshBasicMaterial).opacity = Math.min(1, k * 1.5) * 0.92
  })
  return (
    <mesh ref={m} position={[0, -0.02, 0.1]} rotation={[0, 0, 0.17]} visible={false}>
      <planeGeometry args={[0.78, 0.23]} />
      <meshBasicMaterial map={closedTex()} transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

// Handwritten tally of clues found, chalked onto the cork in the top-right corner.
function Tally() {
  const n = useStore((s) => s.clues.length)
  const marks = useMemo(() => Array.from({ length: TOTAL_CLUES }, (_, i) => {
    const g = Math.floor(i / 5), j = i % 5
    const r = Math.sin(i * 12.9898) * 0.5
    return j === 4
      ? { x: 1.12 + g * 0.2 + 0.04, y: 0.96, len: 0.16, rot: -1.0 + r * 0.1 }
      : { x: 1.12 + g * 0.2 + j * 0.026, y: 0.96 + r * 0.008, len: 0.11, rot: r * 0.12 }
  }), [])
  return (
    <group>
      <Text font={FONTS.caveat} fontSize={0.07} position={[1.02, 0.955, 0.012]} anchorX="right" color="#e9e4da" fillOpacity={0.7}>clues</Text>
      {marks.map((m, i) => <Mark key={i} {...m} on={i < n} />)}
      <Text font={FONTS.caveat} fontSize={0.055} position={[1.12, 0.87, 0.012]} anchorX="left" color="#e9e4da" fillOpacity={0.5}>{`${n} of ${TOTAL_CLUES}`}</Text>
    </group>
  )
}

function Mark({ x, y, len, rot, on }: { x: number; y: number; len: number; rot: number; on: boolean }) {
  const m = useRef<THREE.Mesh>(null)
  const k = useRef(on ? 1 : 0)
  useFrame((_, dt) => {
    if (!m.current) return
    k.current += ((on ? 1 : 0) - k.current) * Math.min(1, dt * 5)
    m.current.scale.y = Math.max(0.001, k.current)
    m.current.visible = k.current > 0.01
  })
  return (
    <group position={[x, y + len / 2, 0.012]} rotation={[0, 0, rot]}>
      <mesh ref={m} position={[0, 0, 0]}>
        <planeGeometry args={[0.009, len]} />
        <meshBasicMaterial color="#e9e4da" transparent opacity={0.75} />
      </mesh>
    </group>
  )
}

// Arrow keys walk the board (3 × 2 grid), Enter opens.
function KeyNav() {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const s = useStore.getState()
      if (!s.started || s.open || s.report || s.overlay || s.palette) return
      if (e.target instanceof Element && e.target.closest('input, textarea, button, a')) return
      const dirs: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
      if (dirs[e.key]) {
        e.preventDefault()
        const cur = OBJECTS.find((o) => o.id === s.hot)
        const [dx, dy] = dirs[e.key]
        let o = OBJECTS[0]
        if (cur) {
          // nearest item in the pressed direction (screen y grows downward, board y upward)
          let best = Infinity
          for (const c of OBJECTS) {
            if (c === cur) continue
            const vx = c.pos[0] - cur.pos[0], vy = -(c.pos[1] - cur.pos[1])
            const along = vx * dx + vy * dy
            if (along <= 0.05) continue
            const score = along + Math.abs(vx * dy - vy * dx) * 2.2
            if (score < best) { best = score; o = c }
          }
          if (best === Infinity) o = cur
        }
        ROPES[o.id].pluck++
        useStore.setState({ hot: o.id, kb: true, hoverLabel: o.label, focus: s.focus === 'room' ? 'board' : s.focus })
      } else if ((e.key === 'Enter' || e.key === ' ') && s.hot && s.kb) {
        e.preventDefault()
        s.openObject(s.hot)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  // park the lens cursor on the keyboard-selected item
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame((st) => {
    const s = useStore.getState()
    if (!s.kb || !s.hot) return
    const o = OBJECTS.find((x) => x.id === s.hot)!
    v.set(o.pos[0], o.pos[1], 0.05).add(BOARD_POS).project(st.camera)
    const r = st.gl.domElement.getBoundingClientRect()
    placeCursor(r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (-v.y * 0.5 + 0.5) * r.height)
  })
  return null
}

function UVNotes() {
  const off = useStore((s) => s.lightsOff)
  const spots: [number, number, number][] = [[-0.62, -0.92, 0.12], [0.62, 0.95, -0.1], [0.72, -0.98, 0.06]]
  return (
    <group visible={off}>
      {uvNotes.map((n, i) => (
        <Text key={n} font={FONTS.caveat} fontSize={0.075} position={[spots[i][0], spots[i][1], 0.012]} rotation={[0, 0, spots[i][2]]} color="#b98cff">
          {n}
          <meshBasicMaterial color="#c9a2ff" toneMapped={false} />
        </Text>
      ))}
    </group>
  )
}

export function Board() {
  const cork = corkTex()
  const wood = woodTex()
  return (
    <group position={BOARD_POS}>
      <mesh receiveShadow position={[0, 0, -0.03]}>
        <boxGeometry args={[BOARD_W, BOARD_H, 0.04]} />
        <meshStandardMaterial map={cork} roughness={1} />
      </mesh>
      {[[0, BOARD_H / 2 + 0.04, BOARD_W + 0.16, 0.08], [0, -BOARD_H / 2 - 0.04, BOARD_W + 0.16, 0.08]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, 0.08]} />
          <meshStandardMaterial map={wood} roughness={0.7} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (BOARD_W / 2 + 0.04), 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.08, BOARD_H, 0.08]} />
          <meshStandardMaterial map={wood} roughness={0.7} />
        </mesh>
      ))}
      {STRINGS.map((g) => <Thread key={g.id} a={g.a} b={g.b} />)}
      {OBJECTS.map((o) => (
        <group key={o.id}>
          <Pin p={o.pin} id={o.id} />
          <Stamp id={o.id} at={[o.pos[0] + o.stamp[0], o.pos[1] + o.stamp[1]]} rot={o.rot * 2 - 0.18} />
          <Evidence id={o.id} label={o.label} pos={o.pos} rot={o.rot} pin={o.pin} scale={o.scale}>
            {o.id === 'who' && <Polaroid />}
            {o.id === 'projects' && <Folders />}
            {o.id === 'experience' && <Envelope />}
            {o.id === 'skills' && <Bag />}
            {o.id === 'wins' && <Note />}
            {o.id === 'education' && <Certificate />}
            {o.id === 'leadership' && <Badge />}
          </Evidence>
        </group>
      ))}
      <UVNotes />
      <ClosedStamp />
      <KeyNav />
    </group>
  )
}
