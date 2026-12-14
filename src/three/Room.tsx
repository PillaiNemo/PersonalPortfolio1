import { useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { FONTS } from './fonts'
import { ballTex, kraftTex, wallTex, woodTex } from './textures'
import { useStore } from '../store'
import { Office, WIN } from './Office'
import { end } from './ending'

// Shared lamp level, animated by GSAP on start (flicker) and by the light switch.
export const lamp = { k: 0 }

export const LAMP_POS = new THREE.Vector3(0.25, 3.75, 0.55)

function useHot(label: string, onClick: () => void) {
  const [hot, setHot] = useState(false)
  const busy = useStore((s) => !!(s.open || s.report || s.overlay || s.palette || !s.started))
  const setLabel = useStore((s) => s.setHover)
  return {
    hot,
    bind: {
      onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (busy) return; setHot(true); setLabel(label); document.body.style.cursor = 'pointer' },
      onPointerOut: () => { setHot(false); setLabel(null); document.body.style.cursor = '' },
      onClick: (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (busy) return; setHot(false); setLabel(null); document.body.style.cursor = ''; onClick() },
    },
  }
}

function Dust() {
  const count = 700
  const ref = useRef<THREE.Points>(null)
  const { geo, seeds } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(count * 3)
    const s = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const h = Math.random()
      const r = Math.sqrt(Math.random()) * (0.2 + h * 1.5)
      const a = Math.random() * Math.PI * 2
      p[i * 3] = LAMP_POS.x + Math.cos(a) * r
      p[i * 3 + 1] = LAMP_POS.y - 0.3 - h * 3.2
      p[i * 3 + 2] = LAMP_POS.z + Math.sin(a) * r * 0.7 - h * 0.9
      s[i] = Math.random() * 100
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return { geo: g, seeds: s }
  }, [])
  const base = useMemo(() => (geo.attributes.position.array as Float32Array).slice(), [geo])
  const mat = useRef<THREE.PointsMaterial>(null)
  useFrame((st) => {
    const t = st.clock.elapsedTime
    const arr = geo.attributes.position.array as Float32Array
    for (let i = 0; i < count; i++) {
      const s = seeds[i]
      arr[i * 3] = base[i * 3] + Math.sin(t * 0.13 + s) * 0.08
      arr[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.09 + s * 1.3) * 0.06
      arr[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.11 + s) * 0.06
    }
    geo.attributes.position.needsUpdate = true
    if (mat.current) mat.current.opacity = 0.55 * lamp.k
  })
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial ref={mat} size={0.012} color="#ffd9a8" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  )
}

const coneFrag = /* glsl */ `
varying vec2 vUv; uniform float k;
void main(){ float a = pow(vUv.y, 2.0) * 0.06 * k; gl_FragColor = vec4(1.0, 0.82, 0.6, a); }
`
const coneVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`

function Pendant() {
  const spot = useRef<THREE.SpotLight>(null)
  const bulb = useRef<THREE.MeshStandardMaterial>(null)
  const fill = useRef<THREE.PointLight>(null)
  const cone = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { k: { value: 0 } }, vertexShader: coneVert, fragmentShader: coneFrag,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }), [])
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.set(0, 1.6, -1.4); return o }, [])
  const off = useStore((s) => s.lightsOff)
  const swing = useRef<THREE.Group>(null)
  const sim = useMemo(() => ({ ax: 0, az: 0, vx: 0, vz: 0, px: 0, py: 0 }), [])
  const reduced = useStore((s) => s.reduced)
  useFrame((st, dt) => {
    // pendulum: cursor movement nudges the lamp; it swings back and settles
    const d = Math.min(dt, 0.05)
    const { pointer } = st
    const s0 = useStore.getState()
    const push = reduced || !s0.started ? 0 : s0.focus === 'room' ? 1 : 0.3
    const dx = pointer.x - sim.px, dy = pointer.y - sim.py
    sim.px = pointer.x; sim.py = pointer.y
    sim.vz += -dx * 0.55 * push
    sim.vx += dy * 0.3 * push
    sim.vz += (-sim.az * 9.8 / 1.7) * d - sim.vz * 0.9 * d
    sim.vx += (-sim.ax * 9.8 / 1.7) * d - sim.vx * 0.9 * d
    sim.az = THREE.MathUtils.clamp(sim.az + sim.vz * d, -0.35, 0.35)
    sim.ax = THREE.MathUtils.clamp(sim.ax + sim.vx * d, -0.25, 0.25)
    if (swing.current) swing.current.rotation.set(sim.ax, 0, sim.az)
    target.position.set(sim.az * 3.5, 1.6 + sim.ax * 2, -1.4)
    const flick = 1 + (Math.random() < 0.004 ? -0.35 : 0) + Math.sin(st.clock.elapsedTime * 50) * 0.004
    const k = lamp.k * (off ? 0 : 1) * flick
    if (spot.current) spot.current.intensity = 75 * k
    if (fill.current) fill.current.intensity = 2.6 * k
    if (bulb.current) bulb.current.emissiveIntensity = 6 * k
    cone.uniforms.k.value = k
  })
  return (
    <group>
      <primitive object={target} />
      <group ref={swing} position={[LAMP_POS.x, LAMP_POS.y + 1.7, LAMP_POS.z]}>
      <group position={[-LAMP_POS.x, -LAMP_POS.y - 1.7, -LAMP_POS.z]}>
      <mesh position={[LAMP_POS.x, LAMP_POS.y + 0.9, LAMP_POS.z]}>
        <cylinderGeometry args={[0.006, 0.006, 1.6]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[LAMP_POS.x, LAMP_POS.y + 0.05, LAMP_POS.z]} castShadow>
        <coneGeometry args={[0.28, 0.24, 48, 1, true]} />
        <meshStandardMaterial color="#1d2a22" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[LAMP_POS.x, LAMP_POS.y - 0.04, LAMP_POS.z]}>
        <sphereGeometry args={[0.07, 24, 24]} />
        <meshStandardMaterial ref={bulb} color="#fff1d6" emissive="#ffcf8a" emissiveIntensity={0} toneMapped={false} />
      </mesh>
      <spotLight
        ref={spot}
        position={[LAMP_POS.x, LAMP_POS.y - 0.05, LAMP_POS.z]}
        target={target}
        angle={0.62}
        penumbra={0.75}
        decay={1.6}
        distance={12}
        color="#ffd3a1"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <pointLight ref={fill} position={[LAMP_POS.x, LAMP_POS.y - 0.3, LAMP_POS.z + 0.6]} color="#ffb874" distance={6} decay={2} />
      <mesh position={[LAMP_POS.x, LAMP_POS.y - 1.75, LAMP_POS.z - 0.55]} rotation={[0.3, 0, 0]} material={cone}>
        <cylinderGeometry args={[0.07, 1.25, 3.4, 48, 1, true]} />
      </mesh>
      </group>
      </group>
    </group>
  )
}

function Phone() {
  const setOverlay = useStore((s) => s.setOverlay)
  const { hot, bind } = useHot('phone · contact', () => setOverlay('phone'))
  const hs = useRef<THREE.Group>(null)
  useFrame((st, dt) => {
    if (!hs.current) return
    const y = hot ? 0.16 + Math.sin(st.clock.elapsedTime * 30) * 0.004 : 0.1
    hs.current.position.y += (y - hs.current.position.y) * Math.min(1, dt * 10)
  })
  return (
    <group position={[-1.35, 0.93, -0.75]} rotation={[0, 0.35, 0]} {...bind}>
      <RoundedBox args={[0.42, 0.12, 0.32]} radius={0.04} smoothness={4} position={[0, 0.06, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#1a1311" roughness={0.3} metalness={0.1} />
      </RoundedBox>
      <mesh position={[0, 0.125, 0.04]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.09, 32]} />
        <meshStandardMaterial color="#d9d2c3" roughness={0.6} />
      </mesh>
      <group ref={hs} position={[0, 0.1, -0.08]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.035, 0.36, 8, 16]} />
          <meshStandardMaterial color="#1a1311" roughness={0.3} />
        </mesh>
      </group>
    </group>
  )
}

function Recorder() {
  const setOverlay = useStore((s) => s.setOverlay)
  const playing = useStore((s) => s.overlay === 'interrogate')
  const { bind } = useHot('tape recorder · question the suspect', () => setOverlay('interrogate'))
  const r1 = useRef<THREE.Mesh>(null)
  const r2 = useRef<THREE.Mesh>(null)
  const led = useRef<THREE.MeshStandardMaterial>(null)
  useFrame((st, dt) => {
    const sp = playing ? 3 : 0.15
    if (r1.current) r1.current.rotation.y += dt * sp
    if (r2.current) r2.current.rotation.y += dt * sp
    if (led.current) led.current.emissiveIntensity = playing ? 4 : 1.5 + Math.sin(st.clock.elapsedTime * 3) * 1.5
  })
  return (
    <group position={[1.25, 0.93, -0.7]} rotation={[0, -0.3, 0]} {...bind}>
      <RoundedBox args={[0.6, 0.1, 0.38]} radius={0.02} smoothness={3} position={[0, 0.05, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#2a2521" roughness={0.45} metalness={0.3} />
      </RoundedBox>
      {[-0.14, 0.14].map((x, i) => (
        <mesh key={x} ref={i ? r2 : r1} position={[x, 0.11, -0.03]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 0.02, 32]} />
          <meshStandardMaterial color="#4a443d" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0.22, 0.105, 0.13]}>
        <sphereGeometry args={[0.014, 12, 12]} />
        <meshStandardMaterial ref={led} color="#ff3d00" emissive="#ff3d00" toneMapped={false} />
      </mesh>
      <Text font={FONTS.mono} fontSize={0.025} rotation={[-Math.PI / 2, 0, 0]} position={[-0.05, 0.102, 0.13]} color="#e9e4da">REC · INTERROGATE</Text>
    </group>
  )
}

function TimelineFolder() {
  const setOverlay = useStore((s) => s.setOverlay)
  const { hot, bind } = useHot('timeline folder', () => setOverlay('timeline'))
  return (
    <group position={[-0.25, 0.935, -0.55]} rotation={[-Math.PI / 2, 0, 0.12]} {...bind}>
      <mesh castShadow receiveShadow position={[0, 0, hot ? 0.02 : 0]}>
        <boxGeometry args={[0.6, 0.4, 0.01]} />
        <meshStandardMaterial map={kraftTex()} roughness={0.9} />
      </mesh>
      <Text font={FONTS.anton} fontSize={0.07} position={[0, -0.05, 0.012 + (hot ? 0.02 : 0)]} color="#1e1a16">TIMELINE</Text>
      <Text font={FONTS.mono} fontSize={0.025} position={[0, 0.08, 0.012 + (hot ? 0.02 : 0)]} color="#4a4038">2024 — 2028</Text>
    </group>
  )
}

const BALL_HOME = new THREE.Vector3(1.75, 0.13, 0.25)
const BIN = new THREE.Vector3(-2.05, 0, 0.15)

function Basketball() {
  const shoot = useStore((s) => s.shoot)
  const shotAt = useStore((s) => s.shotAt)
  const { hot, bind } = useHot('a basketball?', () => shoot())
  const m = useRef<THREE.Mesh>(null)
  useFrame((st) => {
    if (!m.current) return
    const t = shotAt ? (performance.now() - shotAt) / 1000 : 99
    const p = m.current.position
    if (t < 1.2) {
      const u = t / 1.2
      p.lerpVectors(BALL_HOME, new THREE.Vector3(BIN.x, 0.6, BIN.z), u)
      p.y += Math.sin(u * Math.PI) * 2.2
      m.current.rotation.z += 0.2
      m.current.visible = true
    } else if (t < 1.6) {
      p.set(BIN.x, 0.6 - (t - 1.2) * 1.2, BIN.z)
    } else if (t < 3.5) {
      m.current.visible = false
    } else {
      m.current.visible = true
      p.copy(BALL_HOME)
      p.y += hot ? Math.abs(Math.sin(st.clock.elapsedTime * 6)) * 0.06 : 0
    }
  })
  return (
    <group>
      <mesh ref={m} position={BALL_HOME} castShadow {...bind}>
        <sphereGeometry args={[0.12, 32, 32]} />
        <meshStandardMaterial map={ballTex()} roughness={0.75} />
      </mesh>
      <mesh position={[BIN.x, 0.25, BIN.z]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.16, 0.5, 32, 1, true]} />
        <meshStandardMaterial color="#3a3530" metalness={0.5} roughness={0.5} side={THREE.DoubleSide} wireframe />
      </mesh>
    </group>
  )
}

function Switch() {
  const toggle = useStore((s) => s.toggleLights)
  const off = useStore((s) => s.lightsOff)
  const { bind } = useHot(off ? 'lights on' : 'lights off?', toggle)
  return (
    <group position={[2.35, 1.45, -1.44]} {...bind}>
      <RoundedBox args={[0.14, 0.22, 0.02]} radius={0.01} smoothness={3} castShadow>
        <meshStandardMaterial color="#d9d2c3" roughness={0.5} />
      </RoundedBox>
      <mesh position={[0, off ? -0.03 : 0.03, 0.02]} rotation={[off ? 0.4 : -0.4, 0, 0]}>
        <boxGeometry args={[0.035, 0.07, 0.03]} />
        <meshStandardMaterial color="#f1ece2" />
      </mesh>
    </group>
  )
}

function Desk() {
  const wood = woodTex()
  return (
    <group>
      <mesh position={[0, 0.9, -0.85]} castShadow receiveShadow>
        <boxGeometry args={[4.8, 0.06, 1.2]} />
        <meshStandardMaterial map={wood} roughness={0.55} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.6, -1.3]} receiveShadow>
        <boxGeometry args={[4.6, 0.55, 0.3]} />
        <meshStandardMaterial map={wood} color="#8a7a6a" roughness={0.7} />
      </mesh>
      {[-2.25, 2.25].map((x) => (
        <mesh key={x} position={[x, 0.45, -0.85]} castShadow receiveShadow>
          <boxGeometry args={[0.08, 0.9, 1.1]} />
          <meshStandardMaterial map={wood} roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0.75, 0.935, -0.45]} rotation={[-Math.PI / 2, 0, -0.25]} receiveShadow castShadow>
        <boxGeometry args={[0.42, 0.56, 0.008]} />
        <meshStandardMaterial color="#e9e3d6" roughness={0.9} />
      </mesh>
      <mesh position={[0.55, 0.97, -0.95]} castShadow>
        <cylinderGeometry args={[0.07, 0.06, 0.14, 24]} />
        <meshStandardMaterial color="#efeae0" roughness={0.35} />
      </mesh>
    </group>
  )
}

// Back wall with a hole cut for the window.
function makeBackWall() {
  const sh = new THREE.Shape()
  sh.moveTo(-7, -0.5); sh.lineTo(7, -0.5); sh.lineTo(7, 6.5); sh.lineTo(-7, 6.5); sh.closePath()
  const hole = new THREE.Path()
  const x0 = WIN.x - WIN.w / 2 - 0.02, x1 = WIN.x + WIN.w / 2 + 0.02, y0 = WIN.y - WIN.h / 2 - 0.02, y1 = WIN.y + WIN.h / 2 + 0.02
  hole.moveTo(x0, y0); hole.lineTo(x0, y1); hole.lineTo(x1, y1); hole.lineTo(x1, y0); hole.closePath()
  sh.holes.push(hole)
  const g = new THREE.ShapeGeometry(sh)
  const pos = g.attributes.position
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) { uv[i * 2] = (pos.getX(i) + 7) / 14; uv[i * 2 + 1] = (pos.getY(i) + 0.5) / 7 }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
}

export function Room() {
  const backWall = useMemo(makeBackWall, [])
  const wall = wallTex()
  const wood = woodTex()
  const off = useStore((s) => s.lightsOff)
  const uv = useRef<THREE.PointLight>(null)
  const amb = useRef<THREE.AmbientLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const main = useRef<THREE.PointLight>(null)
  useFrame((_, dt) => {
    if (uv.current) uv.current.intensity += ((off ? 2.2 : 0) - uv.current.intensity) * Math.min(1, dt * 4)
    if (amb.current) amb.current.intensity = 0.05 + lamp.k * (off ? 0.03 : 0.16) + end.lit * 0.9
    if (hemi.current) hemi.current.intensity = end.lit * 2.6
    if (main.current) main.current.intensity = end.lit * 38
  })
  return (
    <group>
      <ambientLight ref={amb} color="#b9a48c" intensity={0.05} />
      {/* the room's main light, switched on when the file is closed */}
      <hemisphereLight ref={hemi} color="#ffe2bd" groundColor="#4a3a2c" intensity={0} />
      <pointLight ref={main} position={[0, 5.2, 2.6]} color="#ffdcae" intensity={0} distance={16} decay={1.2} />
      <pointLight ref={uv} position={[0, 2.4, 0.6]} color="#6a3cff" intensity={0} distance={5} decay={1.5} />
      <mesh position={[0, 0, -1.5]} geometry={backWall} receiveShadow castShadow>
        <meshStandardMaterial map={wall} roughness={0.95} />
      </mesh>
      <Office />
      <mesh position={[-4, 3, 2]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[8, 7]} />
        <meshStandardMaterial map={wall} color="#8a8078" roughness={0.95} />
      </mesh>
      <mesh position={[4, 3, 2]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[8, 7]} />
        <meshStandardMaterial map={wall} color="#8a8078" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2]} receiveShadow>
        <planeGeometry args={[14, 8]} />
        <meshStandardMaterial map={wood} color="#6a5a4c" roughness={0.6} />
      </mesh>
      <Pendant />
      <Dust />
      <Desk />
      <Phone />
      <Recorder />
      <TimelineFolder />
      <Basketball />
      <Switch />
    </group>
  )
}
