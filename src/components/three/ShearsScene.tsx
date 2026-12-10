import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { atelierShears, shearsState } from '@/lib/shearsState'
import { ScrollTrigger } from '@/lib/gsap'

const MODEL = '/models/shears.glb'
useGLTF.preload(MODEL)

if (typeof window !== "undefined") (window as unknown as { __shears: typeof shearsState }).__shears = shearsState
const pointer = { x: 0, y: 0 }
if (typeof window !== 'undefined') {
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1
  })
}

function Shears({ source }: { source: 'hero' | 'atelier' }) {
  const { scene } = useGLTF(MODEL)
  const group = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)

  const { model, halfA, halfB, materials } = useMemo(() => {
    const model = scene.clone(true)
    // Normalise: centre the object and scale its longest side to ~2.4 world units.
    const box = new THREE.Box3().setFromObject(model)
    const size = box.getSize(new THREE.Vector3())
    const centre = box.getCenter(new THREE.Vector3())
    const s = 3.3 / Math.max(size.x, size.y, size.z)
    model.position.sub(centre).multiplyScalar(s)
    model.scale.setScalar(s)
    const materials: THREE.MeshStandardMaterial[] = []
    model.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh) {
        const mat = m.material as THREE.MeshStandardMaterial
        mat.transparent = true
        mat.envMapIntensity = 2.2
        materials.push(mat)
        m.castShadow = false
      }
    })
    return {
      model,
      halfA: model.getObjectByName('Half_A') as THREE.Object3D | undefined,
      halfB: model.getObjectByName('Half_B') as THREE.Object3D | undefined,
      materials,
    }
  }, [scene])

  const cur = useRef({ ...shearsState })

  useFrame((state, dt) => {
    const g = group.current
    const i = inner.current
    if (!g || !i) return
    const k = 1 - Math.pow(0.001, dt) // frame-rate independent easing
    const c = cur.current
    const t = source === 'atelier' ? atelierShears : shearsState
    c.x += (t.x - c.x) * k
    c.y += (t.y - c.y) * k
    c.z += (t.z - c.z) * k
    c.rx += (t.rx - c.rx) * k
    c.ry += (t.ry - c.ry) * k
    c.rz += (t.rz - c.rz) * k
    c.open += (t.open - c.open) * k
    c.scale += (t.scale - c.scale) * k
    c.opacity += (t.opacity - c.opacity) * k

    // Measure the view at the camera's real distance: the store's viewport is
    // computed before the rig moves the camera back.
    const vp = state.viewport.getCurrentViewport(state.camera, [0, 0, 0])
    const mobile = state.size.width < 768
    const responsive = mobile ? 0.62 : Math.min(1, vp.width / 9)
    const time = state.clock.elapsedTime

    // One unit of x is a quarter of the viewport width, one unit of y is 30% of its height.
    g.position.set(
      mobile ? c.x * 0.35 : c.x * (vp.width / 2) * 0.5,
      (mobile ? c.y * 0.6 + 0.9 : c.y * (vp.height / 2) * 0.6) + Math.sin(time * 0.8) * 0.06,
      c.z,
    )
    g.scale.setScalar(c.scale * responsive)
    g.rotation.set(
      c.rx + Math.sin(time * 0.6) * 0.04 + pointer.y * 0.08,
      c.ry + Math.cos(time * 0.5) * 0.05 + pointer.x * 0.12,
      c.rz,
    )
    const angle = 0.08 + c.open * 0.42
    if (halfA) halfA.rotation.z = angle
    if (halfB) halfB.rotation.z = -angle
    g.visible = c.opacity > 0.02
    for (const m of materials) m.opacity = c.opacity
  })

  return (
    <group ref={group}>
      <group ref={inner}>
        <primitive object={model} />
      </group>
    </group>
  )
}

function Rig() {
  const { camera } = useThree()
  useEffect(() => {
    camera.position.set(0, 0, 7)
    camera.lookAt(0, 0, 0)
  }, [camera])
  return null
}

export function ShearsScene() {
  const [early, setEarly] = useState(true)
  const [atelier, setAtelier] = useState(false)
  useEffect(() => {
    // The shears leave the page as the chronicle arrives and come back to cut in the atelier.
    const a = ScrollTrigger.create({
      trigger: '#story',
      start: 'top 10%',
      end: () => `+=${document.documentElement.scrollHeight}`,
      onToggle: (self) => setEarly(!self.isActive),
    })
    // The atelier is pinned for 720% of the viewport, so measure the span by hand rather than from the element's natural height.
    const b = ScrollTrigger.create({ trigger: '#atelier', start: 'top bottom', end: () => `+=${window.innerHeight * 10.4}`, onToggle: (self) => setAtelier(self.isActive) })
    return () => { a.kill(); b.kill() }
  }, [])
  const active = early || atelier
  return (
    <div className="pointer-events-none fixed inset-0 z-30" aria-hidden="true" style={{ visibility: active ? 'visible' : 'hidden' }}>
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={[1, 1.75]}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: 32, near: 0.1, far: 50 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.2
        }}
      >
        <Rig />
        <Suspense fallback={null}>
          <Shears source={atelier ? 'atelier' : 'hero'} />
          <Environment resolution={256} frames={1}>
            <color attach="background" args={['#4a4a44']} />
            <Lightformer intensity={6} color="#fff1cf" position={[0, 4, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 3, 1]} />
            <Lightformer intensity={3} color="#ffffff" position={[0, 1, 6]} scale={[7, 7, 1]} />
            <Lightformer intensity={2.5} color="#cfd8dc" position={[-6, 0, 2]} rotation={[0, Math.PI / 2, 0]} scale={[6, 8, 1]} />
            <Lightformer intensity={1.2} color="#e8cc84" position={[-5, 1, 1]} rotation={[0, Math.PI / 2, 0]} scale={[6, 2, 1]} />
            <Lightformer intensity={2} color="#d7e6ea" position={[5, -1, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[5, 3, 1]} />
            <Lightformer intensity={0.6} color="#0f241c" position={[0, -5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[10, 10, 1]} />
            <Lightformer form="ring" intensity={4} color="#fff2cc" position={[2, 3, 6]} scale={1.6} />
          </Environment>
          <spotLight position={[4, 6, 6]} intensity={30} angle={0.5} penumbra={1} color="#f0d9a0" />
          <directionalLight position={[-4, -2, 3]} intensity={0.8} color="#b9d4d8" />
        </Suspense>
      </Canvas>
    </div>
  )
}
