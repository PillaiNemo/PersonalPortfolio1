import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { FONTS } from './fonts'
import { lamp } from './Room'
import { useStore } from '../store'

// Page 02 · The Office: the room around the board.
// A rain-streaked window with blinds, a neon sign outside striping the room with light,
// lightning now and then, a live wall clock and a filing cabinet.

export const office = { flash: 0, neon: 1 }

export const WIN = { x: -3.05, y: 2.35, z: -1.49, w: 1.35, h: 1.75 }

// ---------- window glass: city bokeh + rain, all procedural ----------
const glassVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`
const glassFrag = /* glsl */ `
varying vec2 vUv;
uniform float t, neon, flash, k;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
vec3 bokeh(vec2 uv, float scale, float seed){
  vec2 g = uv * scale; vec2 id = floor(g); vec2 f = fract(g) - 0.5;
  float r = h(id + seed);
  if (r < 0.55) return vec3(0.0);
  vec2 o = vec2(h(id + seed + 1.7), h(id + seed + 9.1)) - 0.5;
  float d = length(f - o * 0.6);
  float a = smoothstep(0.38, 0.05, d) * (0.4 + 0.6 * h(id + seed + 4.0));
  vec3 c = mix(vec3(1.0, 0.72, 0.42), vec3(0.55, 0.7, 1.0), step(0.8, r));
  c = mix(c, vec3(1.0, 0.25, 0.15), step(0.93, r));
  return c * a * (0.75 + 0.25 * sin(t * (0.5 + r) + r * 20.0));
}
void main(){
  vec2 uv = vUv;
  // rain: running streaks that bend the view a little
  float cols = 70.0;
  float cx = floor(uv.x * cols);
  float sp = 0.25 + h(vec2(cx, 3.0)) * 0.6;
  float y = fract(uv.y + t * sp * 0.35 + h(vec2(cx, 7.0)));
  float streak = smoothstep(0.08, 0.0, abs(fract(uv.x * cols) - 0.5) - 0.12) * smoothstep(0.0, 0.25, y) * smoothstep(0.55, 0.25, y) * step(0.6, h(vec2(cx, 11.0)));
  vec2 bend = vec2(streak * 0.012, 0.0);
  // static droplets
  vec2 dg = uv * vec2(28.0, 36.0); vec2 di = floor(dg); vec2 df = fract(dg) - 0.5;
  float drop = step(0.82, h(di)) * smoothstep(0.22, 0.12, length(df));
  bend += df * drop * 0.02;
  vec2 u = uv + bend;
  // city: dark sky into a warm street glow
  vec3 col = mix(vec3(0.05, 0.035, 0.03), vec3(0.008, 0.01, 0.02), u.y);
  col += vec3(0.25, 0.08, 0.05) * smoothstep(0.55, 0.0, u.y) * 0.6;
  col += bokeh(u, 9.0, 1.0) * 0.55 + bokeh(u + 0.3, 5.0, 7.0) * 0.4 + bokeh(u * 1.3, 15.0, 3.0) * 0.3;
  // the neon sign across the street (upper right of the window)
  vec2 n = (u - vec2(0.72, 0.74)) * vec2(1.0, 2.2);
  float sign = smoothstep(0.2, 0.0, abs(length(n) - 0.12)) * 0.8 + smoothstep(0.35, 0.0, length(n)) * 0.5;
  col += vec3(1.0, 0.18, 0.08) * sign * neon;
  // rain catches light
  col += vec3(0.6, 0.7, 0.8) * (streak * 0.35 + drop * 0.25);
  col += vec3(0.75, 0.82, 1.0) * flash * 1.6;
  col *= 0.35 + 0.65 * k;
  gl_FragColor = vec4(col, 1.0);
}`

function Glass() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, neon: { value: 1 }, flash: { value: 0 }, k: { value: 1 } },
    vertexShader: glassVert, fragmentShader: glassFrag, toneMapped: false,
  }), [])
  useFrame((st) => {
    mat.uniforms.t.value = st.clock.elapsedTime
    mat.uniforms.neon.value = office.neon
    mat.uniforms.flash.value = office.flash
    mat.uniforms.k.value = 0.6 + 0.4 * lamp.k
  })
  return (
    <mesh position={[WIN.x, WIN.y, WIN.z - 0.02]} material={mat}>
      <planeGeometry args={[WIN.w, WIN.h]} />
    </mesh>
  )
}

function Blinds() {
  const n = 17
  const slats = useMemo(() => Array.from({ length: n }, (_, i) => WIN.y + WIN.h / 2 - 0.12 - i * ((WIN.h - 0.2) / n)), [])
  return (
    <group>
      {slats.map((y, i) => (
        <mesh key={i} position={[WIN.x, y, WIN.z + 0.04]} rotation={[0.95, 0, 0]}>
          <boxGeometry args={[WIN.w - 0.04, 0.075, 0.004]} />
          <meshStandardMaterial color="#cfc6b4" roughness={0.6} />
        </mesh>
      ))}
      {[-0.4, 0.4].map((x) => (
        <mesh key={x} position={[WIN.x + x, WIN.y, WIN.z + 0.05]}>
          <cylinderGeometry args={[0.003, 0.003, WIN.h - 0.1, 6]} />
          <meshStandardMaterial color="#8a8070" />
        </mesh>
      ))}
      <mesh position={[WIN.x, WIN.y + WIN.h / 2 - 0.04, WIN.z + 0.05]}>
        <boxGeometry args={[WIN.w + 0.04, 0.06, 0.06]} />
        <meshStandardMaterial color="#b9b09e" roughness={0.5} />
      </mesh>
    </group>
  )
}

function Frame() {
  const wood = '#2a1f18'
  const t = 0.07
  return (
    <group position={[WIN.x, WIN.y, WIN.z + 0.02]}>
      {[[0, WIN.h / 2 + t / 2, WIN.w + t * 2, t], [0, -WIN.h / 2 - t / 2, WIN.w + t * 2 + 0.12, t * 1.4], [-WIN.w / 2 - t / 2, 0, t, WIN.h], [WIN.w / 2 + t / 2, 0, t, WIN.h], [0, 0, 0.035, WIN.h]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, i === 1 ? 0.04 : 0]} receiveShadow>
          <boxGeometry args={[w, h, i === 1 ? 0.14 : 0.06]} />
          <meshStandardMaterial color={wood} roughness={0.55} />
        </mesh>
      ))}
    </group>
  )
}

// The neon sign's light comes in through the window. A projected stripe texture (light cookie)
// makes it land as blind stripes; the wall casts the shadow that keeps it inside the window shape.
function stripes() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 256
  const c = cv.getContext('2d')!
  c.fillStyle = '#000'
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 18; i++) {
    const g = c.createLinearGradient(0, 0, 256, 0)
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.2, '#fff'); g.addColorStop(0.8, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 8 + i * 14, 256, 7)
  }
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function NeonLight() {
  const spot = useRef<THREE.SpotLight>(null)
  const flashLight = useRef<THREE.DirectionalLight>(null)
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.set(-1.5, 0.9, -0.55); return o }, [])
  const cookie = useMemo(stripes, [])
  // lightning comes through the window and rakes across the board: strings and pins throw hard shadows
  const boardTarget = useMemo(() => { const o = new THREE.Object3D(); o.position.set(0, 2.15, -1.42); return o }, [])
  useEffect(() => { if (spot.current) spot.current.map = cookie }, [cookie])
  useFrame((st) => {
    const t = st.clock.elapsedTime
    // neon: steady hum with the odd stutter
    const stutter = Math.sin(t * 0.7) > 0.985 ? (Math.random() > 0.5 ? 0.1 : 1) : 1
    office.neon = (0.85 + Math.sin(t * 2.1) * 0.08) * stutter
    if (spot.current) spot.current.intensity = 70 * office.neon * (0.5 + 0.5 * lamp.k) + office.flash * 40
    const fl = flashLight.current
    if (fl) {
      fl.intensity = office.flash * 5
      // only re-render this shadow map while lightning is actually lighting the room
      const live = office.flash > 0.01
      fl.shadow.autoUpdate = live
      if (live) fl.shadow.needsUpdate = true
    }
  })
  return (
    <group>
      <primitive object={target} />
      <spotLight
        ref={spot}
        position={[WIN.x - 1.2, WIN.y + 1.1, WIN.z - 1.6]}
        target={target}
        angle={0.5}
        penumbra={0.35}
        decay={1.1}
        distance={12}
        color="#ff4a2a"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.001}
      />
      <primitive object={boardTarget} />
      <directionalLight
        ref={flashLight}
        position={[-4.4, 3.6, 1.4]}
        target={boardTarget}
        color="#bcd0ff"
        intensity={0}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.01}
        shadow-camera-left={-2.4}
        shadow-camera-right={2.4}
        shadow-camera-top={1.8}
        shadow-camera-bottom={-1.8}
        shadow-camera-near={0.5}
        shadow-camera-far={10}
      />
    </group>
  )
}

// Lightning, every 12–28 s: a double flash, the room lights up blue for a beat.
function Lightning() {
  const reduced = useStore((s) => s.reduced)
  useEffect(() => {
    if (reduced) return
    let id = 0
    const strike = () => {
      const seq: [number, number][] = [[1, 60], [0.15, 90], [0.8, 50], [0, 0]]
      let i = 0
      const step = () => {
        office.flash = seq[i][0]
        const wait = seq[i][1]
        i++
        if (i < seq.length) id = window.setTimeout(step, wait)
        else id = window.setTimeout(strike, 12000 + Math.random() * 16000)
      }
      step()
    }
    id = window.setTimeout(strike, 7000 + Math.random() * 5000)
    return () => window.clearTimeout(id)
  }, [reduced])
  useFrame((_, dt) => { if (office.flash > 0 && office.flash < 0.15) office.flash = Math.max(0, office.flash - dt * 2) })
  return null
}

function Clock() {
  const h = useRef<THREE.Mesh>(null)
  const m = useRef<THREE.Mesh>(null)
  const s = useRef<THREE.Mesh>(null)
  const face = useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 512
    const c = cv.getContext('2d')!
    c.fillStyle = '#e9e2d2'
    c.beginPath(); c.arc(256, 256, 256, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#1e1a16'
    for (let i = 0; i < 60; i++) {
      c.save(); c.translate(256, 256); c.rotate((i / 60) * Math.PI * 2)
      const big = i % 5 === 0
      c.fillRect(-(big ? 5 : 1.5), -232, big ? 10 : 3, big ? 34 : 14)
      c.restore()
    }
    c.font = '34px "JetBrains Mono", monospace'
    c.textAlign = 'center'
    c.fillStyle = '#6b6156'
    c.fillText('NP · 2028', 256, 340)
    const t = new THREE.CanvasTexture(cv)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  useFrame(() => {
    const d = new Date()
    const sec = d.getSeconds() + d.getMilliseconds() / 1000
    const min = d.getMinutes() + sec / 60
    const hr = (d.getHours() % 12) + min / 60
    if (s.current) s.current.rotation.z = -(Math.floor(sec) / 60) * Math.PI * 2 // ticks, doesn't sweep
    if (m.current) m.current.rotation.z = -(min / 60) * Math.PI * 2
    if (h.current) h.current.rotation.z = -(hr / 12) * Math.PI * 2
  })
  const hand = (ref: React.RefObject<THREE.Mesh>, len: number, w: number, color: string, z: number) => (
    <mesh ref={ref} position={[0, 0, z]}>
      <boxGeometry args={[w, len, 0.004]} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
  return (
    <group position={[3.05, 3.15, -1.46]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.27, 0.27, 0.05, 48]} />
        <meshStandardMaterial color="#1a1512" roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.026]}>
        <circleGeometry args={[0.24, 48]} />
        <meshStandardMaterial map={face} roughness={0.7} emissiveMap={face} emissive="#ffffff" emissiveIntensity={0.12} />
      </mesh>
      <group position={[0, 0, 0.03]}>
        <group>{hand(h, 0.26, 0.018, '#1e1a16', 0)}</group>
        <group>{hand(m, 0.38, 0.012, '#1e1a16', 0.003)}</group>
        <group>{hand(s, 0.4, 0.004, '#c2410c', 0.006)}</group>
      </group>
      <mesh position={[0, 0, 0.04]}>
        <circleGeometry args={[0.012, 16]} />
        <meshStandardMaterial color="#c2410c" />
      </mesh>
    </group>
  )
}

function Cabinet() {
  const metal = '#3c4640'
  return (
    <group position={[3.3, 0, -1.12]} rotation={[0, -0.12, 0]}>
      <RoundedBox args={[0.66, 1.36, 0.62]} radius={0.015} smoothness={3} position={[0, 0.68, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={metal} metalness={0.55} roughness={0.42} />
      </RoundedBox>
      {[0, 1, 2].map((i) => {
        const open = i === 0 ? 0.14 : 0
        const y = 1.12 - i * 0.42
        return (
          <group key={i} position={[0, y, 0.31 + open]}>
            <RoundedBox args={[0.6, 0.38, 0.03]} radius={0.01} smoothness={2} castShadow receiveShadow>
              <meshStandardMaterial color={metal} metalness={0.55} roughness={0.38} />
            </RoundedBox>
            <mesh position={[0, -0.06, 0.025]}>
              <boxGeometry args={[0.18, 0.03, 0.03]} />
              <meshStandardMaterial color="#b8b2a6" metalness={0.9} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.07, 0.017]}>
              <planeGeometry args={[0.16, 0.07]} />
              <meshStandardMaterial color="#efeae0" roughness={0.9} />
            </mesh>
            <Text font={FONTS.mono} fontSize={0.026} position={[0, 0.07, 0.019]} color="#1e1a16">{['2024', '2025', '2026'][i]}</Text>
            {open > 0 && [-0.18, -0.1, 0.02, 0.12].map((x, j) => (
              <mesh key={j} position={[x, 0.17, -0.12]} rotation={[0.1 * (j % 2 ? 1 : -1), 0, 0]} castShadow>
                <boxGeometry args={[0.06, 0.16, 0.26]} />
                <meshStandardMaterial color={j % 2 ? '#c9b79c' : '#d9cfb9'} roughness={0.9} />
              </mesh>
            ))}
          </group>
        )
      })}
    </group>
  )
}

export function Office() {
  return (
    <group>
      <Glass />
      <Frame />
      <Blinds />
      <NeonLight />
      <Lightning />
      <Clock />
      <Cabinet />
    </group>
  )
}
