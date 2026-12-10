import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { Monogram, sew, sewn, SIZE } from '@/components/ui/monogram'
import { prefersReducedMotion } from '@/lib/utils'

/**
 * The intro. The monogram of the House is sewn in gold thread on the dark,
 * pressed, caught by a glint, and then grows toward the reader: the ring of
 * the monogram becomes a hole punched through the ink, and the page shows
 * through it. Any touch, key or scroll skips to the opening.
 *
 * onReveal fires as the hole opens, so the page beneath can begin; onDone
 * fires once the ink is gone.
 */
export function Preloader({ onReveal, onDone }: { onReveal: () => void; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)

  useGSAP(
    () => {
      const root = ref.current!
      const ink = root.querySelector<HTMLElement>('[data-ink]')!
      const m = mark.current!
      const s = svg.current!
      window.scrollTo(0, 0)
      let revealed = false
      const reveal = () => { if (!revealed) { revealed = true; onReveal() } }
      const hole = { r: 0 }
      const setHole = () => ink.style.setProperty('--r', `${hole.r}px`)
      // The ring of the monogram, in screen pixels, wherever the mark is at this moment.
      const ring = () => {
        const b = m.getBoundingClientRect()
        return { r: b.width * 0.355, x: b.left + b.width * 0.5, y: b.top + b.height * 0.489 }
      }
      const tl = gsap.timeline({ onComplete: onDone })
      if (prefersReducedMotion()) {
        sewn(s)
        tl.fromTo(m, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }).addLabel('open', '+=0.5').call(reveal, undefined, 'open').to(root, { autoAlpha: 0, duration: 0.4 }, 'open')
      } else {
        tl.add(sew(s), 0.35)
        tl.addLabel('press', '-=0.1')
        tl.fromTo(m, { scale: 1.035 }, { scale: 1, duration: 0.45, ease: 'power3.out', immediateRender: false }, 'press')
        tl.fromTo(s.querySelector('.sb__glint'), { x: -SIZE }, { x: SIZE * 1.6, duration: 0.8, ease: 'power2.inOut' }, 'press')
        tl.addLabel('open', 'press+=0.55')
        tl.call(() => {
          const c = ring()
          ink.style.setProperty('--x', `${c.x}px`)
          ink.style.setProperty('--y', `${c.y}px`)
          hole.r = 0
        }, undefined, 'open')
        const grow = { s: 1 }
        tl.to(grow, {
          s: 6,
          duration: 1.05,
          ease: 'power3.in',
          onUpdate: () => {
            gsap.set(m, { scale: grow.s })
            hole.r = ring().r
            setHole()
          },
        }, 'open')
        tl.call(reveal, undefined, 'open+=0.35')
        tl.to(m, { autoAlpha: 0, duration: 0.35, ease: 'power1.in' }, 'open+=0.6')
        tl.set(root, { autoAlpha: 0 })
      }
      // Skip: jump to the opening.
      const skip = () => {
        if (tl.time() < tl.labels.open) {
          tl.pause()
          sewn(s)
          tl.seek(tl.labels.open - 0.01, false).play()
        }
      }
      const opts = { passive: true }
      window.addEventListener('pointerdown', skip, opts)
      window.addEventListener('keydown', skip)
      window.addEventListener('wheel', skip, opts)
      window.addEventListener('touchstart', skip, opts)
      return () => {
        window.removeEventListener('pointerdown', skip)
        window.removeEventListener('keydown', skip)
        window.removeEventListener('wheel', skip)
        window.removeEventListener('touchstart', skip)
      }
    },
    { scope: ref },
  )

  return (
    <div ref={ref} className="fixed inset-0 z-[60] grid cursor-pointer place-items-center" aria-hidden="true">
      {/* The ink: the dark, with a hole whose centre and radius are set by the timeline */}
      <div
        data-ink
        className="absolute inset-0 bg-green-950"
        style={{
          ['--r' as string]: '0px',
          ['--x' as string]: '50%',
          ['--y' as string]: '50%',
          WebkitMaskImage: 'radial-gradient(circle at var(--x) var(--y), transparent var(--r), #000 calc(var(--r) + 1px))',
          maskImage: 'radial-gradient(circle at var(--x) var(--y), transparent var(--r), #000 calc(var(--r) + 1px))',
        }}
      />
      <div ref={mark} className="relative aspect-square w-[min(64vmin,560px)] will-change-transform" style={{ transformOrigin: '50% 48.9%' }}>
        <Monogram ref={svg} glint className="block h-full w-full overflow-visible" />
      </div>
      <p className="absolute inset-x-0 bottom-7 text-center text-[14px] italic text-chalk/70">Click anywhere to skip</p>
    </div>
  )
}
