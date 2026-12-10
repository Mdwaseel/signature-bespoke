import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { gsap, useGSAP } from '@/lib/gsap'
import { assembly, stages } from '@/lib/assembly'
import { atelierShears as shearsState } from '@/lib/shearsState'

const SuitScene = lazy(() => import('@/components/three/SuitScene').then((m) => ({ default: m.SuitScene })))

/**
 * The pattern chalked on the cloth, in a 1000 x 800 sheet. The shears cut
 * the pieces in this order; the pieces then leave the table for the form in
 * the order the garment is built.
 */
type Piece = { key: 'front' | 'back' | 'sleeve' | 'lapel' | 'pocket'; label: string; pts: [number, number][]; labelAt: [number, number] }
const PIECES: Piece[] = [
  { key: 'front', label: 'front', pts: [[40, 64], [220, 48], [230, 128], [200, 224], [220, 336], [240, 752], [60, 752], [30, 416]], labelAt: [96, 420] },
  { key: 'back', label: 'back', pts: [[270, 48], [480, 48], [500, 336], [470, 752], [290, 752], [250, 336]], labelAt: [336, 420] },
  { key: 'sleeve', label: 'sleeve', pts: [[530, 48], [760, 56], [780, 352], [730, 544], [560, 544], [510, 352]], labelAt: [600, 300] },
  { key: 'lapel', label: 'lapel', pts: [[810, 48], [960, 56], [970, 320], [820, 328]], labelAt: [850, 190] },
  { key: 'pocket', label: 'pocket', pts: [[820, 384], [970, 376], [970, 496], [820, 504]], labelAt: [856, 445] },
]
const toPath = (pts: [number, number][]) => `M${pts.map((p) => p.join(' ')).join(' L')} Z`
const perimeter = (pts: [number, number][]) => pts.reduce((sum, p, i) => sum + Math.hypot(pts[(i + 1) % pts.length][0] - p[0], pts[(i + 1) % pts.length][1] - p[1]), 0)

function Loading() {
  const { active, progress } = useProgress()
  if (!active) return null
  return (
    <p className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 text-[15px] italic text-green-800/60">
      Preparing the commission, {Math.round(progress)}%
    </p>
  )
}

export function Atelier() {
  const ref = useRef<HTMLElement>(null)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '80% 0px 80% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useGSAP(
    () => {
      const section = ref.current!
      const svg = section.querySelector<SVGSVGElement>('[data-cloth]')!
      const mm = gsap.matchMedia()

      mm.add({ wide: '(min-width: 768px)', narrow: '(max-width: 767px)' }, (ctx) => {
        const { wide } = ctx.conditions as { wide: boolean }
        // Reset so a refresh mid-page starts from a bare form on a chalked cloth.
        // The form stands to the right of centre so the copy on the left never sits behind it.
        const CAM_X = wide ? -1.05 : 0
        Object.assign(assembly, {
          shirt: 0, tie: 0, jacket: 0, lapels: 0, sleeves: 0, pockets: 0, buttons: 0, square: 0, stitch: 0, spin: 0,
          camZ: 7.4, camY: 0.2, camX: CAM_X, lookY: wide ? 0 : -0.35, lookX: CAM_X, sway: 1,
        })
        const SHIFT = wide ? -0.2 : -0.2 // the pieces are moved aside (viewport widths) once the form arrives
        const FORM_X = wide ? 0.66 : 0.5

        // Sheet units -> screen px, measured against the section so a pinned or
        // unpinned refresh gives the same answer.
        const sheetToPx = ([ux, uy]: [number, number]) => {
          const r = svg.getBoundingClientRect()
          const s = section.getBoundingClientRect()
          return { x: r.left - s.left + (ux / 1000) * r.width, y: r.top - s.top + (uy / 800) * r.height }
        }
        // Screen px -> the shears' own space (x: 25% of the viewport per unit, y: 30%, up positive).
        const toShears = (p: { x: number; y: number }) => ({ x: (p.x / window.innerWidth - 0.5) * 4, y: (0.5 - p.y / window.innerHeight) / 0.3 })
        const unitsPerPx = () => 1000 / svg.getBoundingClientRect().width

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: section, start: 'top top', end: '+=820%', pin: true, scrub: 0.9, invalidateOnRefresh: true },
        })

        // 1. The cloth, alone on the table. The pattern is chalked onto it. The
        // form is dressed in shirt and tie out of sight, ready for the pieces.
        tl.fromTo('[data-chalk]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, stagger: 0.04 }, 0)
        tl.fromTo('[data-chalk-label]', { opacity: 0 }, { opacity: 0.9, duration: 0.3, stagger: 0.12 }, 0.35)
        tl.fromTo('[data-chalk-note]', { opacity: 0 }, { opacity: 0.8, duration: 0.4 }, 0.9)
        tl.to(assembly, { shirt: 1, duration: 1.0 }, 0.3)
          .to(assembly, { tie: 1, duration: 0.8 }, 1.3)

        // 2. The cut. The shears travel the chalk, piece by piece; the cut edge
        // follows the blades and each piece lifts off the table once it is free.
        const CUT_START = 1.0
        const CUT_TIME = 2.6
        const total = PIECES.reduce((s, p) => s + perimeter(p.pts), 0)
        const SCALE = 0.6
        const pivot = (pt: [number, number], dir: [number, number]) => {
          // Keep the blades on the line: the model pivots on its screw, so sit the screw back along the direction of travel.
          const p = sheetToPx(pt)
          const len = Math.hypot(dir[0], dir[1]) || 1
          const tip = 0.15 * window.innerWidth * SCALE
          return toShears({ x: p.x - (dir[0] / len) * tip, y: p.y - (dir[1] / len) * tip })
        }
        const heading = (dir: [number, number]) => -Math.atan2(-dir[1], dir[0]) + 0.2

        let t = CUT_START
        if (wide) {
          const first = PIECES[0]
          const d0: [number, number] = [first.pts[1][0] - first.pts[0][0], first.pts[1][1] - first.pts[0][1]]
          tl.fromTo(
            shearsState,
            { x: -2.4, y: -2.0, z: 0, rx: -1.3, ry: 0.4, rz: 0, open: 0.6, scale: SCALE, opacity: 0 },
            { x: () => pivot(first.pts[0], d0).x, y: () => pivot(first.pts[0], d0).y, ry: heading(d0), opacity: 1, duration: 0.55, ease: 'power2.out', immediateRender: false },
            0.4,
          )
        }
        PIECES.forEach((piece, pi) => {
          const pts = piece.pts
          const perim = perimeter(pts)
          const share = (CUT_TIME * perim) / total
          const cut = section.querySelector<SVGPathElement>(`[data-cut="${piece.key}"]`)!
          let walked = 0
          const pieceStart = t
          for (let k = 0; k < pts.length; k++) {
            const a = pts[k]
            const b = pts[(k + 1) % pts.length]
            const dir: [number, number] = [b[0] - a[0], b[1] - a[1]]
            const len = Math.hypot(dir[0], dir[1])
            const dur = (share * len) / perim
            if (wide) {
              // Turn at the corner, then travel the edge with the blades working.
              tl.to(shearsState, { ry: heading(dir), duration: Math.min(0.05, dur * 0.3), ease: 'power2.inOut' }, t)
              tl.to(shearsState, { x: () => pivot(b, dir).x, y: () => pivot(b, dir).y, duration: dur }, t)
              const snips = Math.max(1, Math.round(len / 160))
              for (let s = 0; s < snips; s++) {
                const at = t + (dur * s) / snips
                tl.to(shearsState, { open: 1, duration: dur / snips / 2, ease: 'power2.out' }, at)
                tl.to(shearsState, { open: 0.08, duration: dur / snips / 2, ease: 'power3.in' }, at + dur / snips / 2)
              }
            }
            walked += len
            tl.to(cut, { strokeDashoffset: 1 - walked / perim, duration: dur }, t)
            t += dur
          }
          // Free of the cloth: the hole opens, the chalk fades, and the piece lifts.
          tl.to(`[data-hole="${piece.key}"]`, { opacity: 1, duration: 0.01 }, t)
          tl.to(`[data-piece="${piece.key}"]`, { opacity: 1, duration: 0.01 }, t)
          tl.to(`[data-chalk="${piece.key}"], [data-chalk-label="${piece.key}"]`, { opacity: 0, duration: 0.2 }, pieceStart + share * 0.5)
          tl.to(`[data-piece="${piece.key}"]`, { x: 6, y: -10, rotation: pi % 2 ? 1.2 : -1.2, duration: 0.18, ease: 'power2.out' }, t)
          tl.to(cut, { opacity: 0.35, duration: 0.3 }, t + 0.05)
          // Hop to the next piece.
          if (wide && pi < PIECES.length - 1) {
            const next = PIECES[pi + 1]
            const dn: [number, number] = [next.pts[1][0] - next.pts[0][0], next.pts[1][1] - next.pts[0][1]]
            tl.to(shearsState, { scale: SCALE * 1.15, open: 0.6, duration: 0.07, ease: 'power2.out' }, t)
            tl.to(shearsState, { x: () => pivot(next.pts[0], dn).x, y: () => pivot(next.pts[0], dn).y, ry: heading(dn), duration: 0.14, ease: 'power2.inOut' }, t)
            tl.to(shearsState, { scale: SCALE, duration: 0.07, ease: 'power2.in' }, t + 0.07)
          }
          t += 0.14
        })
        const CUT_END = t + 0.1 // about 3.85

        // 3. The reveal. The remnant is taken off the table, the cut pieces are
        // moved aside, and the dressed form comes in on the right with the copy.
        tl.to('[data-sheet]', { x: -1400, opacity: 0, duration: 0.55, ease: 'power2.in' }, CUT_END)
        tl.to('[data-cloth-wrap]', { xPercent: SHIFT * 100 * (100 / (wide ? 46 : 80)), duration: 0.6, ease: 'power2.inOut' }, CUT_END + 0.1)
        tl.fromTo('[data-form]', { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', immediateRender: false }, CUT_END + 0.2)
        tl.fromTo('[data-caption]', { opacity: 1 }, { opacity: 0, y: -16, duration: 0.3, ease: 'power2.in' }, CUT_END)
        tl.fromTo('[data-copy]', { opacity: 0 }, { opacity: 1, duration: 0.4 }, CUT_END + 0.5)
        const BUILD = CUT_END + 0.7

        // 4. The pieces leave the table for the form, in the order the jacket is built.
        const FLY: { key: Piece['key']; at: number; target: [number, number]; group: 'jacket' | 'lapels' | 'sleeves' | 'pockets'; dur: number }[] = [
          { key: 'front', at: BUILD, target: [FORM_X - 0.01, 0.42], group: 'jacket', dur: 1.5 },
          { key: 'back', at: BUILD + 0.25, target: [FORM_X + 0.01, 0.44], group: 'jacket', dur: 1.5 },
          { key: 'lapel', at: BUILD + 1.35, target: [FORM_X, 0.36], group: 'lapels', dur: 1.2 },
          { key: 'sleeve', at: BUILD + 2.2, target: [FORM_X + 0.04, 0.46], group: 'sleeves', dur: 1.3 },
          { key: 'pocket', at: BUILD + 4.4, target: [FORM_X, 0.56], group: 'pockets', dur: 1.3 },
        ]
        const seen = new Set<string>()
        FLY.forEach((f) => {
          const el = section.querySelector<SVGGElement>(`[data-piece="${f.key}"]`)!
          tl.to(
            el,
            {
              x: () => {
                const r = el.getBoundingClientRect()
                const s = section.getBoundingClientRect()
                // The wrapper has moved aside by the time a piece flies, so measure from where it will be.
                return (f.target[0] * window.innerWidth - (r.left - s.left + r.width / 2 + SHIFT * window.innerWidth)) * unitsPerPx() + Number(gsap.getProperty(el, 'x'))
              },
              y: () => {
                const r = el.getBoundingClientRect()
                const s = section.getBoundingClientRect()
                return (f.target[1] * window.innerHeight - (r.top - s.top + r.height / 2)) * unitsPerPx() + Number(gsap.getProperty(el, 'y'))
              },
              scale: 0.06,
              rotation: f.key === 'back' ? -40 : 28,
              duration: 0.55,
              ease: 'power2.in',
            },
            f.at,
          )
          tl.to(el, { opacity: 0, duration: 0.12 }, f.at + 0.45)
          if (!seen.has(f.group)) {
            seen.add(f.group)
            tl.to(assembly, { [f.group]: 1, duration: f.dur }, f.at + 0.3)
          }
        })
        // The seam: the form has turned its back by now, and the needle bastes the centre seam from the collar down.
        tl.to(assembly, { stitch: 1, duration: 1.15 }, BUILD + 3.15)
        tl.to(assembly, { buttons: 1, duration: 1.6 }, BUILD + 5.5)
          .to(assembly, { square: 1, duration: 0.8 }, BUILD + 6.5)
          // One full turn of the form while the jacket goes on: the back is to the camera for the seam.
          .to(assembly, { spin: 0.5, duration: 3.2, ease: 'power1.inOut' }, BUILD)
          .to(assembly, { spin: 1, duration: 2.4, ease: 'power1.inOut' }, BUILD + 4.3)
          // The camera works close for the lapel, the seam and the buttons, and out to finish.
          .to(assembly, { camZ: 5.2, camY: 0.75, lookY: wide ? 0.55 : 0.0, duration: 0.8, ease: 'power2.inOut' }, BUILD + 1.4)
          .to(assembly, { camZ: 6.8, camY: 0.2, lookY: wide ? 0.1 : -0.35, duration: 0.8, ease: 'power2.inOut' }, BUILD + 2.3)
          .to(assembly, { camZ: 4.6, camY: 0.9, lookY: wide ? 0.6 : 0.1, duration: 0.7, ease: 'power2.inOut' }, BUILD + 3.0)
          .to(assembly, { camZ: 6.8, camY: 0.2, lookY: wide ? 0.1 : -0.35, duration: 0.8, ease: 'power2.inOut' }, BUILD + 4.4)
          .to(assembly, { camZ: 5.4, camY: 0.1, lookY: wide ? 0.1 : -0.25, duration: 0.8, ease: 'power2.inOut' }, BUILD + 5.5)
          .to(assembly, { camZ: 7.2, camY: 0.3, lookY: wide ? 0.05 : -0.55, duration: 0.8, ease: 'power2.inOut' }, BUILD + 6.8)
          .to({}, { duration: 0.2 }, 11.2)

        // 5. The shears finish the journey beside the form, one snip for each piece, then leave.
        const starts = [0, CUT_START, BUILD, BUILD + 1.35, BUILD + 2.2, BUILD + 3.15, BUILD + 4.4, BUILD + 5.5]
        if (wide) {
          const sideX = (FORM_X - 0.5) * 4 - 0.85
          const side = [
            { y: -0.35, ry: 0.35 },
            { y: 0.25, ry: 0.15 },
            { y: -0.1, ry: 0.5 },
            { y: -0.5, ry: 0.3 },
            { y: 0.3, ry: 0.45 },
            { y: 0.05, ry: 0.2 },
          ]
          starts.slice(2).forEach((at, i) => {
            const s = side[i]
            tl.to(shearsState, { x: sideX + (i % 2) * 0.12, y: s.y, ry: s.ry, scale: SCALE, duration: 0.6, ease: 'power2.inOut' }, at)
            tl.to(shearsState, { open: 1, duration: 0.2, ease: 'power2.out' }, at + 0.6)
            tl.to(shearsState, { open: 0.1, duration: 0.15, ease: 'power3.in' }, at + 0.8)
            tl.to(shearsState, { open: 0.8, duration: 0.2, ease: 'power2.out' }, at + 1.0)
            tl.to(shearsState, { open: 0.2, duration: 0.15, ease: 'power3.in' }, at + 1.2)
          })
          tl.to(shearsState, { x: 2.8, y: -0.4, opacity: 0, open: 0.3, duration: 0.7, ease: 'power2.in' }, BUILD + 6.6)
        }

        // The caption under the heading carries the first two steps; the copy
        // block at the foot takes over once the form is on the table.
        const captions = gsap.utils.toArray<HTMLElement>('[data-caption] p')
        tl.to(captions[0], { opacity: 0, y: -12, duration: 0.25, ease: 'power2.in' }, CUT_START - 0.25)
        tl.fromTo(captions[1], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, CUT_START)
        const items = gsap.utils.toArray<HTMLElement>('[data-stage]')
        items.forEach((item, i) => {
          const at = starts[i + 2]
          const next = starts[i + 3]
          if (i > 0) tl.fromTo(item, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }, at)
          if (next !== undefined) tl.to(item, { opacity: 0, y: -28, duration: 0.3, ease: 'power2.in' }, next - 0.32)
        })
        tl.to('[data-seam]', { scaleX: 1, duration: 7 }, BUILD)
        tl.fromTo('[data-finish]', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, BUILD + 6.7)
      })
    },
    { scope: ref },
  )

  return (
    <section ref={ref} id="atelier" className="relative h-screen overflow-hidden bg-ivory text-green-950">
      <div className="grain absolute inset-0 z-10" />
      <div data-form className="absolute inset-0 opacity-0">
        <Suspense fallback={null}>
          <SuitScene active={active} />
        </Suspense>
      </div>

      {/* The cloth on the table, chalked, then cut. */}
      <div data-cloth-wrap className="pointer-events-none absolute left-1/2 top-[34vh] w-[84vw] -translate-x-1/2 md:top-[19vh] md:w-[46vw]" style={{ perspective: '1600px' }}>
        <svg data-cloth viewBox="0 0 1000 800" className="block w-full overflow-visible" style={{ transform: 'rotateX(6deg)' }} aria-hidden="true">
          <defs>
            <pattern id="twill" patternUnits="userSpaceOnUse" width="14" height="14" patternTransform="rotate(45)">
              <rect width="14" height="14" fill="#262a2f" />
              <rect width="14" height="2" y="0" fill="#303439" />
              <rect width="14" height="1" y="7" fill="#1e2126" />
            </pattern>
            <pattern id="stripe" patternUnits="userSpaceOnUse" x="0" y="0" width="1000" height="800">
              <rect width="1000" height="800" fill="url(#twill)" />
              <image href="/images/pinstripe-cloth.jpg" x="0" y="0" width="1000" height="800" preserveAspectRatio="xMidYMid slice" />
            </pattern>
            <linearGradient id="drape" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.08" />
              <stop offset="0.45" stopColor="#000000" stopOpacity="0.0" />
              <stop offset="1" stopColor="#000000" stopOpacity="0.22" />
            </linearGradient>
            <mask id="cloth-holes">
              <rect x="0" y="0" width="1000" height="800" fill="#fff" />
              {PIECES.map((p) => (
                <path key={p.key} data-hole={p.key} d={toPath(p.pts)} fill="#000" style={{ opacity: 0 }} />
              ))}
            </mask>
          </defs>
          <g data-sheet>
            {/* The sheet's shadow on the table, then the sheet with holes that open as each piece is freed */}
            <rect x="14" y="26" width="1000" height="800" fill="#0f241c" opacity="0.18" />
            <g mask="url(#cloth-holes)">
              <rect x="0" y="0" width="1000" height="800" fill="url(#stripe)" />
              <rect x="0" y="0" width="1000" height="800" fill="url(#drape)" />
              <rect x="0" y="770" width="1000" height="30" fill="#efe7d6" opacity="0.9" />
              <text x="500" y="791" textAnchor="middle" fontSize="15" fontStyle="italic" fill="#0f241c" style={{ fontFamily: 'var(--font-serif)' }}>
                Signature Bespoke, a length cut for one client
              </text>
            </g>
            {/* Chalk and the cut */}
            {PIECES.map((p) => (
              <g key={p.key}>
                <path data-chalk={p.key} d={toPath(p.pts)} pathLength={1} fill="none" stroke="#efe7d6" strokeWidth="1.6" strokeOpacity="0.85" strokeDasharray="1" strokeDashoffset="1" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <path data-cut={p.key} d={toPath(p.pts)} pathLength={1} fill="none" stroke="#fff8ea" strokeWidth="3" strokeDasharray="1" strokeDashoffset="1" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <text data-chalk-label={p.key} x={p.labelAt[0]} y={p.labelAt[1]} fontSize="26" fontStyle="italic" fill="#efe7d6" style={{ fontFamily: 'var(--font-serif)', opacity: 0 }}>
                  {p.label}
                </text>
              </g>
            ))}
            <text data-chalk-note x="760" y="700" textAnchor="middle" fontSize="22" fontStyle="italic" fill="#efe7d6" style={{ fontFamily: 'var(--font-serif)', opacity: 0 }}>
              chalked to the client&rsquo;s measures
            </text>
          </g>
          {/* The pieces themselves, shown once cut, then off to the form. A plain offset shadow: a CSS filter here breaks the pattern fill. */}
          {PIECES.map((p) => (
            <g key={p.key} data-piece={p.key} style={{ opacity: 0 }}>
              <path d={toPath(p.pts)} fill="#0f241c" opacity="0.28" transform="translate(8 12)" />
              <path d={toPath(p.pts)} fill="url(#stripe)" />
              <path d={toPath(p.pts)} fill="url(#drape)" />
              <path d={toPath(p.pts)} fill="none" stroke="#fff8ea" strokeWidth="1.5" strokeOpacity="0.6" vectorEffect="non-scaling-stroke" />
            </g>
          ))}
        </svg>
      </div>

      <Loading />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[22vh] bg-gradient-to-t from-ivory to-transparent" />

      <div className="pointer-events-none relative z-20 flex h-full flex-col justify-between px-5 pb-10 pt-24 md:px-10 md:pb-14 md:pt-28">
        <div>
          <h2 className="display text-[9vw] md:text-[3.6vw]">A commission, made.</h2>
          <div data-caption className="relative mt-3 h-[6em] max-w-[34ch] md:h-[4.5em] text-[16px] italic leading-relaxed text-green-800/75 md:mt-4 md:text-[18px]">
            {stages.slice(0, 2).map((s, i) => (
              <p key={s.key} className="absolute inset-x-0 top-0" style={{ opacity: i === 0 ? 1 : 0 }}>{s.body}</p>
            ))}
          </div>
        </div>
        <div data-copy className="grid grid-cols-12 items-end gap-x-6 opacity-0">
          <div className="col-span-12 md:col-span-6">
            <div className="relative h-[150px] md:h-[200px]">
              {stages.slice(2).map((s, i) => (
                <div key={s.key} data-stage className="absolute inset-x-0 bottom-0" style={{ opacity: i === 0 ? 1 : 0 }}>
                  <h3 className="display text-[11vw] leading-none md:text-[4.6vw]">{s.title}</h3>
                  <p className="mt-4 max-w-[40ch] text-[16px] leading-relaxed text-green-800 md:mt-5 md:text-[19px]">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-12 hidden md:col-span-3 md:col-start-10 md:block">
            <div className="h-px w-full bg-green-950/15">
              <div data-seam className="h-full w-full origin-left scale-x-0 bg-gold-deep" />
            </div>
            <p data-finish className="mt-5 text-right text-[18px] italic text-gold-deep opacity-0 md:text-[20px]">Recognised in silhouette.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
