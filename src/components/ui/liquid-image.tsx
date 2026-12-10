import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { cn } from '@/lib/utils'

/**
 * A photograph drawn through a WebGL shader. At rest it is a plain image;
 * under the cursor the cloth of the picture ripples and settles, like a hand
 * passing over suiting. Falls back to a normal <img> where WebGL is missing.
 */

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2 uMouse;
  uniform vec2 uVel;
  uniform float uHover;
  uniform float uTime;
  uniform vec2 uPlane;
  uniform vec2 uImage;
  varying vec2 vUv;

  vec2 cover(vec2 uv, vec2 plane, vec2 image) {
    float pr = plane.x / plane.y;
    float ir = image.x / image.y;
    vec2 s = pr > ir ? vec2(1.0, ir / pr) : vec2(pr / ir, 1.0);
    return (uv - 0.5) * s + 0.5;
  }

  void main() {
    vec2 uv = cover(vUv, uPlane, uImage);
    vec2 d = vUv - uMouse;
    float dist = length(d);
    float ring = smoothstep(0.45, 0.0, dist) * uHover;
    // A soft ripple that carries the cursor's direction of travel.
    vec2 push = normalize(d + 1e-4) * sin(dist * 18.0 - uTime * 4.0) * 0.012 * ring;
    vec2 drag = uVel * 0.18 * ring;
    vec2 off = push + drag;
    float r = texture2D(uTex, uv + off * 1.15).r;
    float g = texture2D(uTex, uv + off).g;
    float b = texture2D(uTex, uv + off * 0.85).b;
    vec3 col = vec3(r, g, b);
    col *= 1.0 - ring * 0.08;
    gl_FragColor = vec4(col, 1.0);
  }
`

function Plane({ src, hover, onFirstFrame }: { src: string; hover: React.MutableRefObject<{ x: number; y: number; vx: number; vy: number; on: number }>; onFirstFrame: () => void }) {
  const tex = useTexture(src)
  const { size, viewport } = useThree()
  const mat = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({
      uTex: { value: tex },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uVel: { value: new THREE.Vector2() },
      uHover: { value: 0 },
      uTime: { value: 0 },
      uPlane: { value: new THREE.Vector2(1, 1) },
      uImage: { value: new THREE.Vector2(1, 1) },
    }),
    [tex],
  )
  useEffect(() => {
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    const img = tex.image as HTMLImageElement
    uniforms.uImage.value.set(img.naturalWidth || img.width, img.naturalHeight || img.height)
  }, [tex, uniforms])
  const drawn = useRef(false)
  useFrame((_, dt) => {
    const m = mat.current
    if (!m) return
    if (!drawn.current) { drawn.current = true; requestAnimationFrame(onFirstFrame) }
    const h = hover.current
    uniforms.uTime.value += dt
    uniforms.uPlane.value.set(size.width, size.height)
    uniforms.uMouse.value.lerp(new THREE.Vector2(h.x, h.y), 1 - Math.pow(0.001, dt))
    uniforms.uVel.value.lerp(new THREE.Vector2(h.vx, h.vy), 1 - Math.pow(0.01, dt))
    uniforms.uHover.value += (h.on - uniforms.uHover.value) * (1 - Math.pow(0.002, dt))
    h.vx *= 0.9
    h.vy *= 0.9
  })
  return (
    <mesh scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} />
    </mesh>
  )
}

let webgl: boolean | null = null
function hasWebGL() {
  if (webgl !== null) return webgl
  try {
    const c = document.createElement('canvas')
    webgl = !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    webgl = false
  }
  return webgl
}

export function LiquidImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const hover = useRef({ x: 0.5, y: 0.5, vx: 0, vy: 0, on: 0 })
  const wrap = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [ok] = useState(() => hasWebGL())
  const [drawn, setDrawn] = useState(false)
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '30% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const onMove = (e: React.PointerEvent) => {
    const r = wrap.current!.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = 1 - (e.clientY - r.top) / r.height
    const h = hover.current
    h.vx = (x - h.x) * 4
    h.vy = (y - h.y) * 4
    h.x = x
    h.y = y
  }
  return (
    <div
      ref={wrap}
      className={cn('relative overflow-hidden', className)}
      onPointerMove={onMove}
      onPointerEnter={() => (hover.current.on = 1)}
      onPointerLeave={() => (hover.current.on = 0)}
    >
      <img src={src} alt={alt} loading="lazy" className={cn('h-full w-full object-cover transition-opacity duration-500', ok && drawn && 'opacity-0')} />
      {ok && (
        <div className="absolute inset-0">
          <Canvas
            dpr={[1, 1.5]}
            frameloop={visible ? 'always' : 'never'}
            gl={{ antialias: false, alpha: true, powerPreference: 'low-power' }}
            orthographic
            camera={{ position: [0, 0, 1], zoom: 1 }}
            onCreated={({ gl }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace
              gl.toneMapping = THREE.NoToneMapping
            }}
          >
            <Suspense fallback={null}>
              <Plane src={src} hover={hover} onFirstFrame={() => setDrawn(true)} />
            </Suspense>
          </Canvas>
        </div>
      )}
    </div>
  )
}
