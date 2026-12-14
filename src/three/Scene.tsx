import type React from 'react'
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree, events as createEvents } from '@react-three/fiber'
import { Environment, Lightformer, AdaptiveDpr } from '@react-three/drei'
import { EffectComposer, Bloom, Noise, Vignette, DepthOfField, BrightnessContrast } from '@react-three/postprocessing'
import { BlendFunction, type DepthOfFieldEffect, type BrightnessContrastEffect } from 'postprocessing'
import * as THREE from 'three'
import { Board, BOARD_POS, pick } from './Board'
import { Room } from './Room'
import { Briefing, brief, DESK, BRIEF_FOV_FIT } from './Briefing'
import { useStore } from '../store'

const FOV = 38

function Rig() {
  const { camera, size, pointer } = useThree()
  const focus = useStore((s) => s.focus)
  const started = useStore((s) => s.started)
  const shake = useStore((s) => s.shake)
  const reduced = useStore((s) => s.reduced)
  const look = useRef(new THREE.Vector3(0, 1.7, -1.4))
  const goal = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3() }), [])

  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), qB: new THREE.Quaternion(), qR: new THREE.Quaternion(), pB: new THREE.Vector3(), pR: new THREE.Vector3(), lR: new THREE.Vector3(), sway: new THREE.Vector2() }), [])

  useFrame((st, dt) => {
    const aspect = size.width / size.height
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2))

    // Briefing: top-down over the desk, then one continuous rise-and-tilt up to the board.
    if (brief.t < 1) {
      const fit = Math.max(BRIEF_FOV_FIT.h, Math.min(BRIEF_FOV_FIT.w / aspect, 3.3))
      const H = fit / (2 * tan)
      if (!reduced) {
        const l = Math.min(1, dt * 1.5)
        tmp.sway.x += (pointer.x * 0.06 - tmp.sway.x) * l
        tmp.sway.y += (pointer.y * 0.04 - tmp.sway.y) * l
      }
      const breathe = reduced ? 0 : Math.sin(st.clock.elapsedTime * 0.4) * 0.015
      tmp.pB.set(DESK.x + tmp.sway.x, DESK.y + H + breathe, DESK.z - tmp.sway.y)
      tmp.m.lookAt(tmp.pB, new THREE.Vector3(DESK.x + tmp.sway.x * 0.5, DESK.y, DESK.z - tmp.sway.y * 0.5), new THREE.Vector3(0, 0, -1))
      tmp.qB.setFromRotationMatrix(tmp.m)
      const d = Math.max(6.6, 6.4 / (2 * tan * aspect))
      tmp.pR.set(0, 2.05, BOARD_POS.z + d)
      tmp.lR.set(0, 1.95, -1.4)
      tmp.m.lookAt(tmp.pR, tmp.lR, new THREE.Vector3(0, 1, 0))
      tmp.qR.setFromRotationMatrix(tmp.m)
      const e = brief.t
      // arc: rise off the desk first, then glide forward to the standing position
      const up = Math.sin(Math.min(1, e * 1.4) * Math.PI) * 0.35
      camera.position.lerpVectors(tmp.pB, tmp.pR, THREE.MathUtils.smoothstep(e, 0.15, 1))
      camera.position.y += up * (1 - e)
      camera.quaternion.slerpQuaternions(tmp.qB, tmp.qR, THREE.MathUtils.smootherstep(e, 0, 0.85))
      look.current.copy(tmp.lR)
      return
    }

    if (!started) {
      goal.pos.set(0, 1.9, 8.5)
      goal.look.set(0, 1.9, -1.4)
    } else if (focus === 'room') {
      const d = Math.max(6.6, 6.4 / (2 * tan * aspect))
      goal.pos.set(0, 2.05, BOARD_POS.z + d)
      goal.look.set(0, 1.95, -1.4)
    } else {
      // board view; when an item is picked up the camera stays here and the item comes to you
      const d = Math.max(2.45 / (2 * tan), 3.9 / (2 * tan * aspect))
      goal.pos.set(0, BOARD_POS.y, BOARD_POS.z + d)
      goal.look.copy(BOARD_POS)
    }
    const par = focus === 'room' ? 0.35 : 0.08
    if (!reduced) {
      goal.pos.x += pointer.x * par
      goal.pos.y += pointer.y * par * 0.5
    }
    const k = 1 - Math.exp(-dt * (started ? 2.4 : 1))
    camera.position.lerp(goal.pos, reduced ? 1 : k)
    look.current.lerp(goal.look, reduced ? 1 : k)
    const since = performance.now() - shake
    if (!reduced && since < 450) {
      const a = (1 - since / 450) * 0.035
      camera.position.x += (Math.random() - 0.5) * a
      camera.position.y += (Math.random() - 0.5) * a
    }
    camera.lookAt(look.current)
  })
  return null
}

// In-scene lens: when something is picked up or a panel is open, the board falls out of focus
// (real depth of field, focused on the item in your hand) and the room dims.
function Lens({ dof, bc }: { dof: React.RefObject<DepthOfFieldEffect>; bc: React.RefObject<BrightnessContrastEffect> }) {
  const k = useRef({ blur: 0, dim: 0 })
  useFrame(({ camera }, dt) => {
    const s = useStore.getState()
    const layered = !!(s.open || s.report || s.overlay)
    const held = pick.id && pick.k > 0.05 && !layered
    const finale = s.overlay === 'solve'
    const blurGoal = finale ? 0.15 : layered ? 1 : held ? pick.k : 0
    const l = Math.min(1, dt * 4)
    k.current.blur += (blurGoal - k.current.blur) * l
    k.current.dim += ((finale ? 0.2 : layered ? 1 : 0) - k.current.dim) * l
    const d = dof.current
    if (d) {
      d.bokehScale = k.current.blur * (layered ? 9 : 6)
      d.cocMaterial.worldFocusDistance = held ? Math.max(0.3, camera.position.distanceTo(pick.world)) : 0.4
      d.cocMaterial.worldFocusRange = held ? 0.6 : 0.2
    }
    const b = bc.current as unknown as { uniforms: Map<string, THREE.IUniform> } | null
    if (b) b.uniforms.get('brightness')!.value = -0.3 * k.current.dim
  })
  return null
}

// Compile every shader during the briefing so the first real frame of the office never stalls.
function Warmup() {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let live = true
    const id = window.setTimeout(() => {
      const done = () => { if (live) useStore.setState({ warm: true }) }
      const r = gl as THREE.WebGLRenderer & { compileAsync?: (s: THREE.Object3D, c: THREE.Camera) => Promise<unknown> }
      if (r.compileAsync) r.compileAsync(scene, camera).then(done, done)
      else { gl.compile(scene, camera); done() }
    }, 400)
    return () => { live = false; window.clearTimeout(id) }
  }, [gl, scene, camera])
  return null
}

function Debug() {
  const get = useThree((s) => s.get)
  if (import.meta.env.DEV) (window as unknown as { __r3f: typeof get }).__r3f = get
  return null
}

export function Scene() {
  const dof = useRef<DepthOfFieldEffect>(null)
  const bc = useRef<BrightnessContrastEffect>(null)
  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.75]}
      camera={{ fov: FOV, position: [0, 1.9, 8.5], near: 0.05, far: 40 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      events={(store) => {
        const base = createEvents(store)
        return {
          ...base,
          compute: (event, state) => {
            const r = state.gl.domElement.getBoundingClientRect()
            state.pointer.set(((event.clientX - r.left) / r.width) * 2 - 1, -((event.clientY - r.top) / r.height) * 2 + 1)
            state.raycaster.setFromCamera(state.pointer, state.camera)
          },
        }
      }}
      onPointerMissed={() => {
        const s = useStore.getState()
        if (s.open || s.report || s.overlay || s.palette) return
        if (s.focus !== 'room' && s.focus !== 'board') useStore.setState({ focus: 'board' })
      }}
    >
      <color attach="background" args={['#0b0a09']} />
      <fog attach="fog" args={['#0b0a09', 7, 16]} />
      <Environment resolution={128} frames={1} environmentIntensity={0.4}>
        <Lightformer form="rect" intensity={2} color="#ffd3a1" position={[0, 4, 2]} scale={[4, 1, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#8a7a6a" position={[-4, 2, 1]} scale={[2, 4, 1]} />
      </Environment>
      <Room />
      <Briefing />
      <Warmup />
      <Board />
      <Rig />
      <Lens dof={dof} bc={bc} />
      <Debug />
      <AdaptiveDpr pixelated={false} />
      <EffectComposer multisampling={0}>
        <DepthOfField ref={dof} worldFocusDistance={0.4} worldFocusRange={0.2} bokehScale={0} resolutionScale={0.5} />
        <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.2} intensity={0.7} />
        <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.35} />
        <Vignette offset={0.28} darkness={0.85} />
        <BrightnessContrast ref={bc as never} brightness={0} contrast={0} />
      </EffectComposer>
    </Canvas>
  )
}
