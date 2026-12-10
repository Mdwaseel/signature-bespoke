import { forwardRef, useId } from 'react'
import { gsap } from '@/lib/gsap'

/**
 * The SB monogram of the House, sewn rather than drawn. The gold artwork is
 * revealed along five thread paths (the S in two passes, the B in two, then
 * the rope that rings them), with a glowing needle point at the end of the
 * thread. Used by the preloader.
 */
export const SIZE = 1254
const K = SIZE / 900
const scale = (pts: [number, number][]) => pts.map(([x, y]) => [x * K, y * K] as [number, number])
// A smooth curve through the points (Catmull Rom as cubic Beziers).
const curve = (p: [number, number][]) => {
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`
  for (let n = 0; n < p.length - 1; n++) {
    const r = p[n - 1] ?? p[n]
    const i = p[n]
    const a = p[n + 1]
    const o = p[n + 2] ?? a
    const c1 = [i[0] + (a[0] - r[0]) / 6, i[1] + (a[1] - r[1]) / 6]
    const c2 = [a[0] - (o[0] - i[0]) / 6, a[1] - (o[1] - i[1]) / 6]
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${a[0].toFixed(1)} ${a[1].toFixed(1)}`
  }
  return d
}
const rope = (() => {
  const pts: [number, number][] = []
  const [cx, cy, r] = [627, 613, 509]
  for (let deg = 36; deg >= -309; deg -= 9) pts.push([cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)])
  const [kx, ky] = [961, 822]
  for (let deg = 90; deg <= 440; deg += 14) {
    const rr = 187 - (82 * (deg - 90)) / 350
    pts.push([kx + rr * Math.cos((deg * Math.PI) / 180), ky + rr * Math.sin((deg * Math.PI) / 180)])
  }
  return pts
})()

export const threads = [
  { id: 'sA', w: 150, d: curve(scale([[345, 262], [262, 282], [214, 350], [212, 440], [262, 482], [360, 456]])), dur: 0.42 },
  { id: 'sB', w: 150, d: curve(scale([[318, 372], [305, 330], [350, 290], [450, 263], [528, 290], [505, 360], [475, 470], [450, 575], [400, 645], [310, 655], [242, 600], [238, 520]])), dur: 0.8 },
  { id: 'bA', w: 120, d: curve(scale([[682, 270], [656, 330], [632, 400], [616, 446]])), dur: 0.22 },
  { id: 'bB', w: 120, d: curve(scale([[624, 402], [664, 364], [692, 386], [672, 432], [626, 446], [584, 440]])), dur: 0.26 },
  { id: 'rope', w: 140, d: curve(rope), dur: 1.05 },
]

/** A timeline that sews the monogram: each thread drawn in turn with the needle point at its tip. */
export function sew(svg: SVGSVGElement, { speed = 1 } = {}) {
  const tl = gsap.timeline()
  const needle = svg.querySelector<SVGGElement>('.sb__needle')!
  svg.querySelectorAll<SVGPathElement>('.sb__thread').forEach((path, i) => {
    const len = path.getTotalLength()
    const t = threads[i]
    const s = { o: len }
    gsap.set(path, { strokeDasharray: `${len} ${len + 2}`, strokeDashoffset: len, visibility: 'hidden' })
    tl.to(
      s,
      {
        o: 0,
        duration: t.dur / speed,
        ease: t.id === 'rope' ? 'power1.inOut' : 'power2.inOut',
        onStart: () => { path.style.visibility = 'visible'; gsap.set(needle, { autoAlpha: 1 }) },
        onUpdate: () => {
          path.style.strokeDashoffset = `${s.o}`
          const p = path.getPointAtLength(len - s.o)
          needle.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`)
        },
      },
      i === 0 ? 0 : '>-0.04',
    )
  })
  tl.to(needle, { autoAlpha: 0, duration: 0.2 / speed })
  return tl
}

/** Shows the monogram fully sewn at once. */
export function sewn(svg: SVGSVGElement) {
  svg.querySelectorAll<SVGPathElement>('.sb__thread').forEach((p) => { p.style.strokeDasharray = 'none'; p.style.strokeDashoffset = '0'; p.style.visibility = 'visible' })
  gsap.set(svg.querySelector('.sb__needle'), { autoAlpha: 0 })
}

export const Monogram = forwardRef<SVGSVGElement, { className?: string; label?: string; glint?: boolean }>(function Monogram({ className, label, glint = false }, ref) {
  const id = useId().replace(/:/g, '')
  return (
    <svg ref={ref} className={`sb${className ? ` ${className}` : ''}`} viewBox={`0 0 ${SIZE} ${SIZE}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2d98c" />
          <stop offset="0.45" stopColor="#d8b13c" />
          <stop offset="1" stopColor="#a8821f" />
        </linearGradient>
        <linearGradient id={`${id}-glint`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.35" stopColor="#fff8e1" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff8e1" stopOpacity="0.9" />
          <stop offset="0.65" stopColor="#fff8e1" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-art`} maskUnits="userSpaceOnUse" x={-64} y={-64} width={SIZE + 128} height={SIZE + 128}>
          <image href="/brand/sb-monogram-1254.png" width={SIZE} height={SIZE} />
        </mask>
        <mask id={`${id}-sew`} maskUnits="userSpaceOnUse" x={-64} y={-64} width={SIZE + 128} height={SIZE + 128}>
          {threads.map((t) => (
            <path key={t.id} className="sb__thread" d={t.d} fill="none" stroke="#fff" strokeWidth={t.w} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </mask>
        <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <g mask={`url(#${id}-art)`}>
        <g mask={`url(#${id}-sew)`}>
          <rect width={SIZE} height={SIZE} fill={`url(#${id}-gold)`} />
          {glint && <rect className="sb__glint" x={-SIZE} width={SIZE} height={SIZE} fill={`url(#${id}-glint)`} />}
        </g>
      </g>
      <g className="sb__needle" style={{ opacity: 0 }}>
        <circle r="26" fill="#fff3c4" filter={`url(#${id}-glow)`} />
        <circle r="9" fill="#fffaf0" />
      </g>
    </svg>
  )
})
