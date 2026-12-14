import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { woodTex } from './textures'
import { coffeeTex, evidenceLabelTex, markerTex, newspaperTex, polaroidTex, reportTex, ringTex, smokeTex } from './briefTextures'
import { kraftTex } from './textures'
import { useStore } from '../store'

// The briefing desk: the detective's own desk, seen from above before they look up at the board.
// brief.k = desk-lamp level, brief.t = camera move from desk to office (0 → 1). Both driven by GSAP in Intro.
export const brief = { k: 0, t: 0 }
export const DESK = new THREE.Vector3(0, 0.9, 5.6)
export const BRIEF_FOV_FIT = { h: 2.05, w: 2.6 } // world units of desk that must stay in frame

const Y = DESK.y + 0.001

function useFontsReady() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    let live = true
    Promise.all([
      document.fonts.load('80px Anton'),
      document.fonts.load('40px Caveat'),
      document.fonts.load('20px "JetBrains Mono"'),
    ]).catch(() => null).then(() => { if (live) setOk(true) })
    return () => { live = false }
  }, [])
  return ok
}

// A prop lying on the desk. Lifts and turns a touch under the cursor, like paper you're about to pick up.
function Prop({ x, z, rot = 0, lift = 0, children }: { x: number; z: number; rot?: number; lift?: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  const [hot, setHot] = useState(false)
  const started = useStore((s) => s.started)
  useFrame((_, dt) => {
    if (!g.current) return
    const k = Math.min(1, dt * 7)
    const ty = Y + lift + (hot ? 0.035 : 0)
    g.current.position.y += (ty - g.current.position.y) * k
    g.current.rotation.y += ((hot ? rot + 0.04 : rot) - g.current.rotation.y) * k
  })
  return (
    <group
      ref={g}
      position={[DESK.x + x, Y + lift, DESK.z + z]}
      rotation={[0, rot, 0]}
      onPointerOver={(e) => { e.stopPropagation(); if (!started) setHot(true) }}
      onPointerOut={() => setHot(false)}
    >
      {children}
    </group>
  )
}

function Sheet({ map, w, h, y = 0, color = '#ffffff', rough = 0.92, decal = false }: { map: THREE.Texture; w: number; h: number; y?: number; color?: string; rough?: number; decal?: boolean }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} castShadow={!decal} receiveShadow>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={map} color={color} roughness={rough} side={THREE.DoubleSide} transparent={decal} depthWrite={!decal} />
    </mesh>
  )
}

function Str({ a, b }: { a: [number, number]; b: [number, number] }) {
  const { pos, len, ang } = useMemo(() => {
    const dx = b[0] - a[0], dz = b[1] - a[1]
    return { pos: [DESK.x + (a[0] + b[0]) / 2, Y + 0.03, DESK.z + (a[1] + b[1]) / 2] as [number, number, number], len: Math.hypot(dx, dz), ang: Math.atan2(-dz, dx) }
  }, [a, b])
  return (
    <group position={pos} rotation={[0, ang, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.0032, 0.0032, len, 6]} />
        <meshStandardMaterial color="#ff5a1f" emissive="#ff5a1f" emissiveIntensity={0.25} roughness={0.6} />
      </mesh>
    </group>
  )
}

function Pin({ at }: { at: [number, number] }) {
  return (
    <mesh position={[DESK.x + at[0], Y + 0.03, DESK.z + at[1]]} castShadow>
      <sphereGeometry args={[0.014, 16, 16]} />
      <meshStandardMaterial color="#c2410c" roughness={0.3} metalness={0.2} />
    </mesh>
  )
}

function Magnifier() {
  return (
    <group rotation={[0, 0.6, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} castShadow>
        <torusGeometry args={[0.15, 0.016, 16, 64]} />
        <meshStandardMaterial color="#9c7a3c" metalness={0.9} roughness={0.28} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.145, 48]} />
        <meshPhysicalMaterial color="#d8ecff" transparent opacity={0.14} roughness={0.02} metalness={0} clearcoat={1} clearcoatRoughness={0} envMapIntensity={2} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0.32, 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.026, 0.3, 16]} />
        <meshStandardMaterial color="#2a1a10" roughness={0.45} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0.17, 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.04, 16]} />
        <meshStandardMaterial color="#9c7a3c" metalness={0.9} roughness={0.3} />
      </mesh>
    </group>
  )
}

function EvidenceBag() {
  return (
    <group>
      <Sheet map={evidenceLabelTex()} w={0.26} h={0.13} y={0.006} />
      <mesh position={[0.02, 0.012, 0.11]} castShadow>
        <boxGeometry args={[0.13, 0.018, 0.045]} />
        <meshStandardMaterial color="#1c1c1e" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0.1, 0.012, 0.11]} castShadow>
        <boxGeometry args={[0.035, 0.012, 0.03]} />
        <meshStandardMaterial color="#bfc3c7" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.026, 0.03]}>
        <planeGeometry args={[0.38, 0.46]} />
        <meshPhysicalMaterial color="#e8eef2" transparent opacity={0.16} roughness={0.25} clearcoat={1} clearcoatRoughness={0.15} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.03, -0.19]}>
        <boxGeometry args={[0.38, 0.006, 0.02]} />
        <meshStandardMaterial color="#c2410c" roughness={0.5} />
      </mesh>
    </group>
  )
}

function Marker({ n }: { n: string }) {
  const map = markerTex(n)
  return (
    <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0.045, 0]} castShadow>
      <cylinderGeometry args={[0.07, 0.07, 0.12, 3, 1]} />
      <meshStandardMaterial map={map} roughness={0.55} />
    </mesh>
  )
}

function Mug() {
  return (
    <group>
      <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.085, 0.075, 0.11, 32, 1, true]} />
        <meshStandardMaterial color="#e9e4da" roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.085, 0]}>
        <circleGeometry args={[0.08, 32]} />
        <meshStandardMaterial map={coffeeTex()} roughness={0.08} />
      </mesh>
      <mesh rotation={[0, 0, 0]} position={[0.1, 0.06, 0]} castShadow>
        <torusGeometry args={[0.03, 0.009, 10, 24, Math.PI]} />
        <meshStandardMaterial color="#e9e4da" roughness={0.35} />
      </mesh>
    </group>
  )
}

function Pen() {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh position={[0, 0.01, 0]} castShadow>
        <cylinderGeometry args={[0.009, 0.009, 0.3, 12]} />
        <meshStandardMaterial color="#121212" roughness={0.25} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.16, 0]} castShadow>
        <coneGeometry args={[0.009, 0.025, 12]} />
        <meshStandardMaterial color="#b08d4a" metalness={0.9} roughness={0.3} />
      </mesh>
    </group>
  )
}

function DeskLamp() {
  const spot = useRef<THREE.SpotLight>(null)
  const neon = useRef<THREE.PointLight>(null)
  const fill = useRef<THREE.PointLight>(null)
  const bulb = useRef<THREE.MeshStandardMaterial>(null)
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.copy(DESK); return o }, [])
  const { pointer, size } = useThree()
  const head = useMemo(() => new THREE.Vector3(DESK.x + 1.15, DESK.y + 0.62, DESK.z - 0.62), [])
  useFrame((st, dt) => {
    const k = brief.k
    const flick = 1 + Math.sin(st.clock.elapsedTime * 47) * 0.006 + (Math.random() < 0.003 ? -0.25 : 0)
    if (spot.current) {
      spot.current.intensity = 60 * k * flick
      spot.current.shadow.autoUpdate = brief.t < 1
    }
    if (fill.current) fill.current.intensity = 1.4 * k
    if (neon.current) neon.current.intensity = (1.6 + Math.sin(st.clock.elapsedTime * 1.3) * 0.25) * k
    if (bulb.current) bulb.current.emissiveIntensity = 1.2 * k
    // flashlight: the lamp's pool follows the cursor across the desk, with a little lag
    const aspect = size.width / size.height
    const tx = DESK.x + pointer.x * 0.55 * Math.min(aspect, 1.8)
    const tz = DESK.z - pointer.y * 0.45
    const l = Math.min(1, dt * 2.2)
    target.position.x += (tx - target.position.x) * l
    target.position.z += (tz - target.position.z) * l
  })
  return (
    <group>
      <primitive object={target} />
      <group position={head} rotation={[0, -0.75, 0.9]}>
        <mesh castShadow>
          <coneGeometry args={[0.2, 0.26, 40, 1, true]} />
          <meshStandardMaterial color="#141210" metalness={0.75} roughness={0.32} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <sphereGeometry args={[0.055, 20, 20]} />
          <meshStandardMaterial ref={bulb} color="#fff3dc" emissive="#ffcf8a" emissiveIntensity={0} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.32, 0]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 0.5, 10]} />
          <meshStandardMaterial color="#141210" metalness={0.7} roughness={0.35} />
        </mesh>
      </group>
      <spotLight
        ref={spot}
        position={[head.x - 0.1, head.y - 0.05, head.z + 0.1]}
        target={target}
        angle={0.78}
        penumbra={0.85}
        decay={1.4}
        distance={5}
        color="#ffd6a3"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.015}
      />
      <pointLight ref={fill} position={[DESK.x - 0.4, DESK.y + 1.4, DESK.z + 0.2]} color="#c9a27a" distance={4} decay={1.5} />
      <pointLight ref={neon} position={[DESK.x + 1.9, DESK.y + 0.7, DESK.z - 1.1]} color="#ff2a1a" distance={2.8} decay={1.6} />
    </group>
  )
}

function Smoke() {
  const tex = smokeTex()
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const seeds = useMemo(() => [0, 1, 2, 3].map((i) => ({ x: 0.9 - i * 0.55, z: -0.5 + (i % 2) * 0.6, s: 1.1 + i * 0.25, r: i * 1.7 })), [])
  useFrame((st) => {
    const t = st.clock.elapsedTime
    refs.current.forEach((m, i) => {
      if (!m) return
      const sd = seeds[i]
      m.rotation.z = sd.r + t * 0.03 * (i % 2 ? 1 : -1)
      m.position.x = DESK.x + sd.x + Math.sin(t * 0.07 + i) * 0.25
      m.position.z = DESK.z + sd.z + Math.cos(t * 0.05 + i) * 0.15
      ;(m.material as THREE.MeshBasicMaterial).opacity = 0.09 * brief.k * (1 - brief.t)
    })
  })
  return (
    <>
      {seeds.map((sd, i) => (
        <mesh key={i} ref={(m) => { refs.current[i] = m }} rotation={[-Math.PI / 2, 0, sd.r]} position={[DESK.x + sd.x, DESK.y + 0.35 + i * 0.08, DESK.z + sd.z]} scale={sd.s}>
          <planeGeometry args={[1.6, 1.6]} />
          <meshBasicMaterial map={tex} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} color="#ffe2c0" />
        </mesh>
      ))}
    </>
  )
}

export function Briefing() {
  const fonts = useFontsReady()
  const wood = woodTex()
  return (
    <group>
      <mesh position={[DESK.x, DESK.y - 0.03, DESK.z]} receiveShadow>
        <boxGeometry args={[5, 0.06, 5.5]} />
        <meshStandardMaterial map={wood} color="#5d4636" roughness={0.5} metalness={0.05} />
      </mesh>
      <DeskLamp />
      <Smoke />
      {fonts && (
        <>
          {/* left: newspapers, polaroids on a string, magnifier */}
          <Prop x={-1.38} z={-0.42} rot={0.22}><Sheet map={newspaperTex(0)} w={0.86} h={1.1} /></Prop>
          <Prop x={-1.42} z={0.58} rot={-0.16} lift={0.004}><Sheet map={newspaperTex(1)} w={0.86} h={1.1} /></Prop>
          <Prop x={-0.62} z={-0.62} rot={-0.14} lift={0.01}><Sheet map={polaroidTex('court', 'basketball')} w={0.3} h={0.36} /></Prop>
          <Prop x={-1.0} z={-0.12} rot={0.12} lift={0.012}><Sheet map={polaroidTex('laptop', 'late build')} w={0.3} h={0.36} /></Prop>
          <Prop x={-0.22} z={-0.8} rot={0.2} lift={0.008}><Sheet map={polaroidTex('street', 'coimbatore')} w={0.3} h={0.36} /></Prop>
          <Pin at={[-0.62, -0.75]} /><Pin at={[-1.0, -0.26]} /><Pin at={[-0.22, -0.94]} />
          <Str a={[-0.62, -0.75]} b={[-1.0, -0.26]} />
          <Str a={[-0.62, -0.75]} b={[-0.22, -0.94]} />
          <Prop x={-0.78} z={0.6} lift={0.006}><Magnifier /></Prop>
          <Prop x={-0.12} z={0.74} rot={-0.25} lift={0.004}><EvidenceBag /></Prop>
          {/* right: case folder with the incident report, marker, coffee, pen */}
          <Prop x={1.12} z={0.48} rot={0.08}><Sheet map={kraftTex()} w={0.9} h={1.05} color="#d9c7a6" /></Prop>
          <Prop x={1.08} z={0.46} rot={-0.06} lift={0.006}><Sheet map={reportTex()} w={0.66} h={0.86} /></Prop>
          <Prop x={1.42} z={-0.1} rot={0.5} lift={0.002}><Marker n="1" /></Prop>
          <Prop x={0.7} z={-0.66} lift={0.002}><Mug /></Prop>
          <Prop x={0.42} z={-0.5} rot={0.4}><Sheet map={ringTex()} w={0.24} h={0.24} decal /></Prop>
          <Prop x={0.42} z={0.78} rot={0.35} lift={0.004}><Pen /></Prop>
        </>
      )}
    </group>
  )
}

if (import.meta.env.DEV) (window as unknown as { __brief: typeof brief }).__brief = brief
