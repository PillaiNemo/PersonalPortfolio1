import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Live controls a board item writes every frame: how taut, how slack, and when to pluck it.
export type RopeCtl = { tight: number; slack: number; pluck: number }

type Props = {
  ctl?: RopeCtl
  from: THREE.Vector3
  to: THREE.Vector3
  slack?: number
  tight?: boolean
  glow?: boolean
  width?: number
  getFrom?: () => THREE.Vector3
  getTo?: () => THREE.Vector3
}

const SEG = 18

// Verlet-integrated string rendered as a camera-facing ribbon on the board plane.
export function Rope({ from, to, slack = 1.022, tight = false, glow = false, width = 0.0065, getFrom, getTo, ctl }: Props) {
  const pts = useMemo(() => {
    const a: THREE.Vector3[] = []
    for (let i = 0; i <= SEG; i++) a.push(from.clone().lerp(to, i / SEG))
    return a
  }, [from, to])
  const prev = useMemo(() => pts.map((p) => p.clone()), [pts])
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 2 * 3), 3))
    const idx: number[] = []
    for (let i = 0; i < SEG; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3
      idx.push(a, b, c, b, d, c)
    }
    g.setIndex(idx)
    return g
  }, [])
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const k = useRef(tight ? 1 : 0)
  const sl = useRef(slack)
  const plucked = useRef(0)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const A = getFrom ? getFrom() : from
    const B = getTo ? getTo() : to
    const want = Math.max(tight ? 1 : 0, ctl ? ctl.tight : 0)
    k.current += (want - k.current) * Math.min(1, dt * 6)
    sl.current += ((ctl ? ctl.slack : slack) - sl.current) * Math.min(1, dt * 3)
    const restLen = (A.distanceTo(B) * (sl.current - (sl.current - 1.0) * k.current)) / SEG
    // pluck: kick the middle of the string sideways so it twangs
    if (ctl && ctl.pluck !== plucked.current) {
      plucked.current = ctl.pluck
      const nx = -(B.y - A.y), ny = B.x - A.x, nl = Math.hypot(nx, ny) || 1
      for (let i = 1; i < SEG; i++) {
        const a = Math.sin((Math.PI * i) / SEG) * 0.012
        prev[i].x -= (nx / nl) * a
        prev[i].y -= (ny / nl) * a
      }
    }
    const gravity = -0.00035 * (1 - k.current * 0.9)
    for (let i = 1; i < SEG; i++) {
      const p = pts[i], q = prev[i]
      tmp.copy(p).sub(q).multiplyScalar(0.9)
      q.copy(p)
      p.add(tmp)
      p.y += gravity
      p.x += Math.sin(t * 0.8 + i * 0.4) * 0.00006
      p.z = THREE.MathUtils.lerp(A.z, B.z, i / SEG) + 0.004
    }
    pts[0].copy(A)
    pts[SEG].copy(B)
    for (let it = 0; it < 40; it++) {
      for (let i = 0; i < SEG; i++) {
        const a = pts[i], b = pts[i + 1]
        tmp.copy(b).sub(a)
        const d = tmp.length() || 1e-6
        const diff = (d - restLen) / d
        if (d < restLen) continue
        tmp.multiplyScalar(diff * 0.5)
        if (i !== 0) a.add(tmp)
        if (i + 1 !== SEG) b.sub(tmp)
      }
      pts[0].copy(A)
      pts[SEG].copy(B)
    }
    const pos = geo.attributes.position as THREE.BufferAttribute
    const w = width * (1 + k.current * 0.4)
    for (let i = 0; i <= SEG; i++) {
      const p = pts[i]
      const n = pts[Math.min(i + 1, SEG)].clone().sub(pts[Math.max(i - 1, 0)]).normalize()
      const nx = -n.y * w, ny = n.x * w
      pos.setXYZ(i * 2, p.x + nx, p.y + ny, p.z)
      pos.setXYZ(i * 2 + 1, p.x - nx, p.y - ny, p.z)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
    if (mat.current) mat.current.emissiveIntensity = 0.25 + k.current * 1.4 + (glow ? 0.6 : 0)
  })

  return (
    <mesh geometry={geo} castShadow frustumCulled={false}>
      <meshStandardMaterial ref={mat} color="#ff5a1f" emissive="#ff3d00" emissiveIntensity={0.25} roughness={0.7} side={THREE.DoubleSide} />
    </mesh>
  )
}
