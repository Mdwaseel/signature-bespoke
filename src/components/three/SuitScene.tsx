import { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Html, Lightformer, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { token } from '@/lib/utils'
import { assembly, annotations, groupOf, type Group } from '@/lib/assembly'

const MODEL = '/models/suit.glb'
// The suit export lost the body of the form (an unapplied subdivision), so the
// torso comes from a separate export of the original mannequin file.
const TORSO = '/models/torso.glb'
useGLTF.preload(MODEL)
useGLTF.preload(TORSO)

type Part = {
  node: THREE.Object3D
  group: Group
  index: number // stagger index within the group
  rest: THREE.Vector3
  from: THREE.Vector3 // exploded offset
  mats: THREE.Material[]
  wire: THREE.Mesh | null
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const smooth = (t: number) => {
  const x = clamp01(t)
  return x * x * (3 - 2 * x)
}

/** Where each group flies in from, relative to its own resting place. */
function explodeFrom(group: Group, centre: THREE.Vector3): THREE.Vector3 {
  const sx = Math.sign(centre.x) || 1
  switch (group) {
    case 'shirt': return new THREE.Vector3(0, -0.55, 0.35)
    case 'tie': return new THREE.Vector3(0, 0.6, 0.45)
    // The cut pieces arrive from the cutting table, down and to the left of the form.
    case 'jacket': return new THREE.Vector3(-0.8, -0.4, 0.5)
    case 'lapels': return new THREE.Vector3(-0.5, -0.2, 0.4)
    case 'sleeves': return new THREE.Vector3(-0.7 + (sx > 0 ? 0.25 : 0), -0.35, 0.3)
    case 'pockets': return new THREE.Vector3(-0.5, -0.3, centre.z >= 0 ? 0.35 : -0.35)
    case 'buttons': return new THREE.Vector3(0, 0, 0.25)
    case 'square': return new THREE.Vector3(0.2, 0.45, 0.3)
  }
}

function Suit() {
  const { scene } = useGLTF(MODEL)
  const torsoGltf = useGLTF(TORSO)
  const root = useRef<THREE.Group>(null)
  const labelRefs = useRef<(HTMLDivElement | null)[]>([])

  const { model, parts, labels, height, seam } = useMemo(() => {
    const model = scene.clone(true)
    const parts: Part[] = []
    const counters: Record<string, number> = {}
    const wireMat = new THREE.MeshBasicMaterial({ color: token('gold', '#c9a24c'), wireframe: true, transparent: true, opacity: 0, depthWrite: false })

    for (const node of model.children) {
      const group = groupOf(node.name)
      if (group === 'base') {
        node.traverse((o) => {
          const m = o as THREE.Mesh
          if (!m.isMesh) return
          const mat = m.material as THREE.MeshStandardMaterial
          mat.envMapIntensity = 0.9
          m.castShadow = true
          m.receiveShadow = true
          if (m.name === 'Torso') m.visible = false
        })
        const body = torsoGltf.scene.getObjectByName('Torso') as THREE.Mesh | undefined
        if (body) {
          const jersey = new THREE.MeshPhysicalMaterial({
            color: '#141416', roughness: 0.94, sheen: 1, sheenRoughness: 0.8, sheenColor: new THREE.Color('#57534c'), envMapIntensity: 0.8,
          })
          const mesh = new THREE.Mesh(body.geometry, jersey)
          mesh.name = 'Torso_Body'
          mesh.castShadow = true
          mesh.receiveShadow = true
          node.add(mesh)
        }
        continue
      }
      if (!group) continue
      const box = new THREE.Box3().setFromObject(node)
      const centre = box.getCenter(new THREE.Vector3())
      const mats: THREE.Material[] = []
      let wire: THREE.Mesh | null = null
      const meshes: THREE.Mesh[] = []
      node.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.isMesh) meshes.push(m)
      })
      for (const m of meshes) {
        m.castShadow = true
        m.receiveShadow = true
        const list = Array.isArray(m.material) ? m.material : [m.material]
        const cloned = list.map((mat) => {
          const c = (mat as THREE.MeshStandardMaterial).clone()
          c.transparent = true
          c.opacity = 0
          c.envMapIntensity = 0.85
          return c
        })
        m.material = Array.isArray(m.material) ? cloned : cloned[0]
        mats.push(...cloned)
        if (m === node && group !== 'buttons') {
          wire = new THREE.Mesh(m.geometry, wireMat.clone())
          wire.renderOrder = 2
          m.add(wire)
        }
      }
      const index = (counters[group] = (counters[group] ?? 0) + 1) - 1
      parts.push({ node, group, index, rest: node.position.clone(), from: explodeFrom(group, centre), mats, wire })
    }

    const labels = annotations.map((a) => {
      const node = model.getObjectByName(a.mesh)
      const pos = node ? new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3()) : new THREE.Vector3()
      return { ...a, anchor: pos.clone(), position: pos.clone() }
    })

    // The back seam, read off the seam mesh: its vertices sorted into bands by height give the centre line of the back.
    const seamMesh = model.getObjectByName('Back_Centre_Seam') as THREE.Mesh | undefined
    const seam: THREE.Vector3[] = []
    if (seamMesh) {
      const pos = seamMesh.geometry.attributes.position
      const bb = seamMesh.geometry.boundingBox ?? (seamMesh.geometry.computeBoundingBox(), seamMesh.geometry.boundingBox!)
      const bands = 26
      const acc = Array.from({ length: bands }, () => ({ x: 0, y: 0, z: 0, n: 0 }))
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i)
        const b = Math.min(bands - 1, Math.floor(((y - bb.min.y) / (bb.max.y - bb.min.y)) * bands))
        acc[b].x += pos.getX(i); acc[b].y += y; acc[b].z += pos.getZ(i); acc[b].n++
      }
      for (let b = bands - 1; b >= 0; b--) if (acc[b].n) seam.push(new THREE.Vector3(acc[b].x / acc[b].n, acc[b].y / acc[b].n, acc[b].z / acc[b].n))
    }

    const box = new THREE.Box3().setFromObject(model)
    const size = box.getSize(new THREE.Vector3())
    const centre = box.getCenter(new THREE.Vector3())
    const s = 3.3 / size.y
    model.position.set(-centre.x * s, -box.min.y * s - 1.75, -centre.z * s)
    model.scale.setScalar(s)
    if (import.meta.env.DEV) (window as unknown as { __suit: THREE.Object3D }).__suit = model
    return { model, parts, labels, height: size.y, seam }
  }, [scene, torsoGltf])

  const { camera, size } = useThree()
  const spin = useRef(0)
  const camPos = useRef(new THREE.Vector3(assembly.camX, assembly.camY, assembly.camZ))
  const look = useRef(new THREE.Vector3(0, 0, 0))
  const buttonCount = useMemo(() => parts.filter((p) => p.group === 'buttons').length, [parts])

  useFrame((state, dt) => {
    const g = root.current
    if (!g) return
    const k = 1 - Math.pow(0.004, dt)
    const t = state.clock.elapsedTime

    // Turn the form; one full revolution across the sequence, with a breath of idle sway.
    const targetSpin = -0.3 + assembly.spin * Math.PI * 2
    spin.current += (targetSpin - spin.current) * k
    g.rotation.y = spin.current + Math.sin(t * 0.5) * 0.04 * assembly.sway
    g.position.y = Math.sin(t * 0.7) * 0.015

    // Camera dolly and tilt. Narrow screens stand further back so the form
    // sits between the heading and the stage copy.
    const aspect = size.width / size.height
    const back = aspect < 0.8 ? 1.75 : aspect < 1.1 ? 1.3 : 1
    camPos.current.lerp(new THREE.Vector3(assembly.camX, assembly.camY + (back - 1) * 0.3, assembly.camZ * back), k)
    camera.position.copy(camPos.current)
    look.current.lerp(new THREE.Vector3(assembly.lookX, assembly.lookY + (back - 1) * 0.25, 0), k)
    camera.lookAt(look.current)

    for (const p of parts) {
      let raw = assembly[p.group]
      if (p.group === 'buttons') {
        // Buttons arrive one after another.
        const span = 0.55
        const start = (p.index / Math.max(1, buttonCount - 1)) * (1 - span)
        raw = clamp01((raw - start) / span)
      }
      const e = easeOut(clamp01(raw))
      const visible = raw > 0.002
      p.node.visible = visible
      if (!visible) continue
      p.node.position.set(p.rest.x + p.from.x * (1 - e), p.rest.y + p.from.y * (1 - e), p.rest.z + p.from.z * (1 - e))
      if (p.group === 'buttons') {
        const s = 0.2 + 0.8 * e
        p.node.scale.setScalar(s)
      } else if (p.group === 'jacket') {
        p.node.scale.setScalar(1 + 0.05 * (1 - e))
      } else if (p.group === 'sleeves') {
        p.node.rotation.z = Math.sign(p.from.x) * -0.35 * (1 - e)
      } else if (p.group === 'lapels' || p.group === 'pockets' || p.group === 'square') {
        p.node.rotation.y = Math.sign(p.from.x || 1) * 0.5 * (1 - e)
      }
      const solid = smooth((raw - 0.3) / 0.6)
      const done = raw > 0.995
      for (const m of p.mats) {
        m.opacity = solid
        if (m.transparent === done) m.transparent = !done
      }
      if (p.wire) {
        const wm = p.wire.material as THREE.MeshBasicMaterial
        wm.opacity = Math.sin(clamp01(raw) * Math.PI) * 0.85
        p.wire.visible = raw < 0.995
      }
    }

    labels.forEach((l, i) => {
      const el = labelRefs.current[i]
      if (!el) return
      const v = assembly[l.group]
      const o = smooth((v - 0.75) / 0.25) * (1 - smooth((assembly.spin - 0.35) / 0.1) * (1 - smooth((assembly.spin - 0.72) / 0.1)))
      el.style.opacity = String(o)
      el.style.transform = `translateY(${(1 - o) * 10}px)`
    })
  })

  return (
    <group ref={root}>
      <primitive object={model}>
        {seam.length > 2 && <Needle seam={seam} />}
      </primitive>
      <group position={model.position} scale={model.scale}>
        {labels.map((l, i) => (
          <Html key={l.mesh} position={l.position} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
            <div
              ref={(el) => { labelRefs.current[i] = el }}
              className="absolute top-0 hidden -translate-y-1/2 items-center gap-3 whitespace-nowrap opacity-0 will-change-[opacity,transform] md:flex"
              style={{ left: 0, marginTop: `${l.offset[1] * -40}px` }}
            >
              <span className="block h-px bg-gold-deep/80" style={{ width: `${70 + l.offset[0] * 60}px` }} />
              <span className="rounded-full bg-ivory/90 px-3 py-1 text-[15px] italic text-green-900 shadow-[0_0_0_1px_rgba(143,111,43,0.25)] md:text-[17px]">{l.label}</span>
            </div>
          </Html>
        ))}
      </group>
      {/* Small marker dots on the garment itself */}
      {labels.map((l, i) => (
        <mesh key={`dot-${i}`} position={l.anchor.clone().multiplyScalar(model.scale.x).add(model.position)} scale={0.012 * (height / 1.5)}>
          <sphereGeometry args={[1, 12, 12]} />
          <meshBasicMaterial color={token('gold', '#c9a24c')} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * The needle. A tailor's basting needle works down the back seam with a
 * white thread: it dips in and out of the cloth as assembly.stitch runs from
 * 0 to 1, the thread is drawn behind it and shows as a line of stitches where
 * it rides above the cloth. Everything is in the model's own space.
 */
function Needle({ seam }: { seam: THREE.Vector3[] }) {
  const STITCHES = 16
  const SEGS = 240
  const { curve, length, thread, free, needle, steel, white } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(seam, false, 'catmullrom', 0.3)
    const length = curve.getLength()
    // The thread hugs the seam, rising above the cloth and dipping under it, stitch by stitch.
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= SEGS; i++) {
      const u = i / SEGS
      const p = curve.getPointAt(u)
      const lift = 0.004 + 0.006 * Math.sin(u * STITCHES * Math.PI * 2)
      pts.push(new THREE.Vector3(p.x, p.y, p.z - lift))
    }
    const path = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1)
    const thread = new THREE.TubeGeometry(path, SEGS, 0.0038, 7, false)
    thread.setDrawRange(0, 0)
    const free = new THREE.BufferGeometry()
    const needle = new THREE.CylinderGeometry(0.0036, 0.0005, 0.26, 12, 1)
    needle.translate(0, 0.13, 0)
    const steel = new THREE.MeshPhysicalMaterial({ color: '#e6e8ea', metalness: 1, roughness: 0.18, clearcoat: 0.5, envMapIntensity: 1.6 })
    const white = new THREE.MeshStandardMaterial({ color: '#f3ecdc', roughness: 0.85 })
    return { curve, length, thread, free, needle, steel, white }
  }, [seam])

  const group = useRef<THREE.Group>(null)
  const needleRef = useRef<THREE.Mesh>(null)
  const freeRef = useRef<THREE.Mesh>(null)
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(0, 0, -1), q: new THREE.Quaternion(), m: new THREE.Matrix4(), eye: new THREE.Vector3(), tail: new THREE.Vector3() }), [])

  useFrame(() => {
    const g = group.current
    const nd = needleRef.current
    if (!g || !nd) return
    const raw = assembly.stitch
    const u = clamp01(raw)
    thread.setDrawRange(0, Math.floor(u * SEGS) * 7 * 6)
    const working = raw > 0.001 && raw < 0.999
    nd.visible = working
    if (freeRef.current) freeRef.current.visible = working
    if (!working) return
    const { p, t, n, q, m, eye, tail } = tmp
    curve.getPointAt(u, p)
    curve.getTangentAt(u, t)
    const phase = u * STITCHES * Math.PI * 2
    // The needle rocks: steep as it enters, shallow as it comes through, always leaning along the seam.
    const pitch = 0.55 + 0.4 * Math.sin(phase)
    const dip = 0.012 * Math.max(0, -Math.sin(phase))
    const axis = new THREE.Vector3().copy(n).multiplyScalar(Math.cos(pitch)).addScaledVector(t, -Math.sin(pitch)).normalize()
    m.lookAt(new THREE.Vector3(), axis.clone().negate(), new THREE.Vector3(0, 1, 0))
    q.setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2))
    nd.quaternion.copy(q)
    nd.position.copy(p).addScaledVector(n, -0.004).addScaledVector(axis, -dip)
    // The free thread runs from the eye of the needle back to the last stitch, sagging a little.
    eye.copy(nd.position).addScaledVector(axis, 0.245)
    tail.copy(p).addScaledVector(n, 0.008)
    const mid = eye.clone().lerp(tail, 0.5).add(new THREE.Vector3(0, -0.02, -0.01))
    const path = new THREE.QuadraticBezierCurve3(eye, mid, tail)
    const tube = new THREE.TubeGeometry(path, 10, 0.0028, 6, false)
    if (freeRef.current) {
      freeRef.current.geometry.dispose()
      freeRef.current.geometry = tube
    }
  })

  return (
    <group ref={group}>
      <mesh geometry={thread} material={white} castShadow />
      <mesh ref={freeRef} geometry={free} material={white} />
      <mesh ref={needleRef} geometry={needle} material={steel} castShadow>
        {/* the eye */}
        <mesh position={[0, 0.245, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.0052, 0.0016, 8, 16]} />
          <primitive object={steel} attach="material" />
        </mesh>
      </mesh>
      {void length}
    </group>
  )
}

export function SuitScene({ active = true }: { active?: boolean }) {
  return (
    <Canvas
      dpr={[1, 2]}
      shadows
      frameloop={active ? 'always' : 'never'}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0.2, 7.4], fov: 28, near: 0.1, far: 40 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
      }}
    >
      <Suspense fallback={null}>
        <Suit />
        <ContactShadows position={[0, -1.77, 0]} opacity={0.45} scale={8} blur={2.6} far={3} color="#2a2416" />
        <Environment resolution={512} frames={1}>
          <color attach="background" args={['#d9d2c2']} />
          <Lightformer intensity={2.4} color="#fff6e3" position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 6, 1]} />
          <Lightformer intensity={2.6} color="#ffffff" position={[-5, 2, 3]} rotation={[0, Math.PI / 2, 0]} scale={[4, 6, 1]} />
          <Lightformer intensity={1.4} color="#e8cc84" position={[5, 1, -1]} rotation={[0, -Math.PI / 2, 0]} scale={[3, 6, 1]} />
          <Lightformer intensity={1} color="#efe7d6" position={[0, 0, -6]} scale={[10, 10, 1]} />
        </Environment>
        <spotLight position={[-3, 6, 5]} intensity={45} angle={0.45} penumbra={1} color="#fff2d8" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} />
        <directionalLight position={[4, 2, -3]} intensity={1.4} color="#e8cc84" />
        <ambientLight intensity={0.25} />
      </Suspense>
    </Canvas>
  )
}
