import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, useGLTF } from '@react-three/drei'
import * as THREE from 'three'

const MODEL = '/models/crest-gold.glb'
useGLTF.preload(MODEL)

const pointer = { x: 0, y: 0 }
if (typeof window !== 'undefined') {
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1
  })
}

/** Scroll-driven state for a gold crest: GSAP writes it, the scene reads it each frame. */
export type GoldState = { turn: number; lift: number; opacity: number; scale: number }
export const createGoldState = (o: Partial<GoldState> = {}): GoldState => ({ turn: 0, lift: 0, opacity: 0, scale: 1, ...o })
/** The crest beside the manifesto. */
export const goldCrestState = createGoldState()
/** The crest at the close of the page. */
export const closeCrestState = createGoldState()

// The hand on the crest: a drag spins it, and it keeps turning with the speed it was given.
const newHand = () => ({ spin: 0, vel: 0, dragging: false, lastX: 0, lastT: 0 })

function Crest({ state }: { state: GoldState }) {
  const { scene } = useGLTF(MODEL)
  const hand = useRef(newHand()).current
  const group = useRef<THREE.Group>(null)
  const { model, material } = useMemo(() => {
    const m = scene.clone(true)
    const box = new THREE.Box3().setFromObject(m)
    const sz = box.getSize(new THREE.Vector3())
    const c = box.getCenter(new THREE.Vector3())
    const s = 4.1 / Math.max(sz.x, sz.y)
    m.position.set(-c.x * s, -c.y * s, -c.z * s)
    m.scale.setScalar(s)
    // Antique gold, polished where the light catches it.
    const material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#d4aa4f'),
      metalness: 1,
      roughness: 0.26,
      envMapIntensity: 1.3,
      clearcoat: 0.6,
      clearcoatRoughness: 0.25,
      transparent: true,
    })
    m.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) {
        mesh.material = material
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
    return { model: m, material }
  }, [scene])

  const { gl } = useThree()
  useEffect(() => {
    const el = gl.domElement
    const onMove = (e: PointerEvent) => {
      if (!hand.dragging) return
      const now = performance.now()
      const dx = e.clientX - hand.lastX
      hand.vel = (dx / Math.max(1, now - hand.lastT)) * 12
      hand.spin += dx * 0.012
      hand.lastX = e.clientX
      hand.lastT = now
    }
    const onDown = (e: PointerEvent) => { hand.dragging = true; hand.lastX = e.clientX; hand.lastT = performance.now(); hand.vel = 0; el.setPointerCapture(e.pointerId) }
    const onUp = () => { hand.dragging = false }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    return () => {
      hand.dragging = false
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
    }
  }, [gl])

  const light = useRef<THREE.SpotLight>(null)
  const opacity = useRef(0)
  useFrame((s, dt) => {
    const g = group.current
    if (!g) return
    const k = 1 - Math.pow(0.002, dt)
    const t = s.clock.elapsedTime
    if (!hand.dragging) {
      hand.spin += hand.vel * dt * 60 * 0.012
      hand.vel *= Math.pow(0.08, dt)
    }
    const targetY = state.turn * Math.PI * 2 + hand.spin + Math.sin(t * 0.35) * 0.16 + pointer.x * 0.35 - 0.25
    const targetX = pointer.y * -0.18 + Math.sin(t * 0.5) * 0.03 + 0.08
    g.rotation.y += (targetY - g.rotation.y) * k
    g.rotation.x += (targetX - g.rotation.x) * k
    g.position.y += (state.lift + Math.sin(t * 0.8) * 0.05 - g.position.y) * k
    g.scale.setScalar(g.scale.x + (state.scale - g.scale.x) * k)
    opacity.current += (state.opacity - opacity.current) * k
    material.opacity = opacity.current
    g.visible = opacity.current > 0.01
    if (light.current) light.current.position.set(Math.cos(t * 0.5) * 5, 3 + Math.sin(t * 0.4) * 2, 5)
  })
  return (
    <group ref={group}>
      <primitive object={model} />
      <spotLight ref={light} intensity={50} angle={0.6} penumbra={1} color="#fff1cf" castShadow />
    </group>
  )
}

/**
 * The gold crest of the House on a transparent canvas inside a section. It
 * turns with the scroll (goldCrestState.turn), leans toward the hand and
 * breathes while it waits. Rendered at full resolution: the model is the
 * client's own.
 */
export function GoldCrest({ className, state = goldCrestState }: { className?: string; state?: GoldState }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '30% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={wrap} className={className} aria-hidden="true" style={{ touchAction: 'pan-y', cursor: 'grab' }}>
      <Canvas
        dpr={[1, 2]}
        frameloop={visible ? 'always' : 'never'}
        shadows
        gl={{ alpha: true, antialias: true, premultipliedAlpha: false }}
        camera={{ position: [0, 0, 8.4], fov: 30 }}
        onCreated={({ gl, scene }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1
          gl.setClearColor(0x000000, 0)
          scene.background = null
        }}
        style={{ background: 'transparent' }}
      >
        <Suspense fallback={null}>
          <Crest state={state} />
          <Environment resolution={512} frames={1}>
            <color attach="background" args={['#1a1912']} />
            <Lightformer intensity={3.2} color="#fff1cf" position={[0, 5, 1]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 3, 1]} />
            <Lightformer intensity={2.2} color="#ffffff" position={[-6, 1, 3]} rotation={[0, Math.PI / 2, 0]} scale={[4, 8, 1]} />
            <Lightformer intensity={1.6} color="#e8cc84" position={[6, -1, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[4, 8, 1]} />
            <Lightformer intensity={1.2} color="#fff6e3" position={[0, -3, 6]} scale={[8, 2, 1]} />
            <Lightformer form="ring" intensity={3} color="#ffffff" position={[3, 4, 5]} scale={1.6} />
          </Environment>
          <directionalLight position={[-4, -2, 3]} intensity={0.5} color="#e8cc84" />
        </Suspense>
      </Canvas>
    </div>
  )
}
