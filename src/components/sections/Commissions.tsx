import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { ShinyButton } from '@/components/ui/shiny-button'
import { SplitHeading } from '@/components/ui/split-heading'
import { commissions } from '@/lib/content'
import { ArrowUpRight } from 'lucide-react'

/**
 * The thread. One gold thread runs the length of the section, drawn out by
 * the scroll with a needle at its end. It sews each photograph down as it
 * reaches it: along the edge of the picture the thread passes in and out of
 * the cloth, so only the stitches on the surface show, the way a running
 * stitch does. Six commissions, stitched one after another, and the thread
 * finishes at the invitation.
 */
export function Commissions() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const el = ref.current!
      const path = el.querySelector<SVGPathElement>('[data-thread-path]')!
      const needle = el.querySelector<SVGGElement>('[data-needle]')!
      const head = el.querySelector<HTMLElement>('[data-head]')!
      const end = el.querySelector<HTMLElement>('[data-end]')!
      const frames = gsap.utils.toArray<HTMLElement>('[data-frame]')
      let length = 0

      // A running stitch: the thread lies on the surface for a stitch, dives under the cloth, and comes up again.
      const stitch = (x0: number, y0: number, x1: number, y1: number, pitch: number, dash: number, under: number, side = 1) => {
        const dx = x1 - x0
        const dy = y1 - y0
        const len = Math.hypot(dx, dy)
        const ux = dx / len
        const uy = dy / len
        const nx = -uy * side
        const ny = ux * side
        const at = (s: number, n: number) => `${(x0 + ux * s + nx * n).toFixed(1)} ${(y0 + uy * s + ny * n).toFixed(1)}`
        let d = ''
        for (let s = 0; s < len; s += pitch) {
          const e = Math.min(len, s + dash)
          d += ` L${at(s, -1.2)} L${at(e, -1.2)}`
          if (e < len) d += ` L${at(e + 2, under)} L${at(Math.min(len, s + pitch) - 2, under)}`
        }
        return d + ` L${at(len, -1.2)}`
      }

      const build = () => {
        const sec = el.getBoundingClientRect()
        const rel = (r: DOMRect) => ({ left: r.left - sec.left, right: r.right - sec.left, top: r.top - sec.top, bottom: r.bottom - sec.top })
        const rects = frames.map((f) => rel(f.getBoundingClientRect()))
        const h = rel(head.getBoundingClientRect())
        const e = rel(end.getBoundingClientRect())
        const narrow = window.innerWidth < 768
        let d = ''
        let cx: number
        let cy: number
        if (narrow) {
          // Down the margin of a phone: the thread sews the left edge of each picture.
          cx = 12
          cy = h.bottom + 24
          d = `M${cx} ${cy}`
          rects.forEach((r) => {
            const x = r.left + 1
            d += ` C${cx} ${cy + (r.top - cy) * 0.5} ${x} ${r.top - 40} ${x} ${r.top}`
            d += stitch(x, r.top, x, r.bottom, 22, 12, 6, -1)
            cx = x
            cy = r.bottom
          })
          const ex = e.left - 8
          const ey = e.top + (e.bottom - e.top) / 2
          d += ` C${cx} ${cy + (ey - cy) * 0.5} ${ex} ${ey - 60} ${ex} ${ey}`
        } else {
          // Across a wide screen: every picture is sewn along its top edge, left to right. The thread then
          // trails down the picture's right side and crosses the empty ground to the next.
          cx = h.left + 2
          cy = h.bottom + 28
          d = `M${cx} ${cy}`
          rects.forEach((r) => {
            const y = r.top + 1
            const gap = y - cy
            d += ` C${cx} ${cy + gap * 0.6} ${r.left} ${y - gap * 0.4} ${r.left} ${y}`
            d += stitch(r.left, y, r.right, y, 24, 13, 6)
            // Down the right side of the picture, just off the cloth.
            d += ` C${r.right + 7} ${y + 30} ${r.right + 7} ${r.bottom - 30} ${r.right + 7} ${r.bottom + 10}`
            cx = r.right + 7
            cy = r.bottom + 10
          })
          const ex = e.left - 10
          const ey = e.top + (e.bottom - e.top) / 2
          const gap = ey - cy
          d += ` C${cx} ${cy + gap * 0.6} ${ex - 60} ${ey - gap * 0.3} ${ex} ${ey}`
        }
        path.setAttribute('d', d)
        length = path.getTotalLength()
        path.style.strokeDasharray = `${length}`
      }

      const draw = { p: 0 }
      const place = () => {
        if (!length) return
        const at = length * draw.p
        path.style.strokeDashoffset = `${length - at}`
        const a = path.getPointAtLength(Math.max(0, at - 1.5))
        const b = path.getPointAtLength(Math.min(length, at + 1.5))
        const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
        needle.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${deg.toFixed(1)}) translate(-9 0)`)
      }
      build()
      place()
      ScrollTrigger.addEventListener('refreshInit', build)
      gsap.to(draw, { p: 1, ease: 'none', onUpdate: place, scrollTrigger: { trigger: el, start: 'top 55%', end: 'bottom 78%', scrub: 0.5, invalidateOnRefresh: true, onRefresh: place } })

      // Each picture is laid on the cloth before the thread reaches it: it settles down from its sewn edge.
      frames.forEach((f, i) => {
        const narrow = window.innerWidth < 768
        gsap.timeline({ scrollTrigger: { trigger: f, start: 'top 90%', end: 'top 45%', scrub: 0.6 }, defaults: { ease: 'none' } })
          .fromTo(f, { clipPath: narrow ? 'inset(0 100% 0 0)' : 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0% 0% 0)', duration: 1 }, 0)
          .fromTo(f.querySelector('img'), { scale: 1.16, yPercent: narrow ? 0 : -6, xPercent: narrow ? -6 : 0 }, { scale: 1, yPercent: 0, xPercent: 0, duration: 1 }, 0)
        const words = el.querySelectorAll(`[data-words="${i}"] > *`)
        gsap.fromTo(words, { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.12, ease: 'none', scrollTrigger: { trigger: f, start: 'top 80%', end: 'top 40%', scrub: 0.6 } })
      })
      return () => ScrollTrigger.removeEventListener('refreshInit', build)
    },
    { scope: ref },
  )

  return (
    <section ref={ref} id="commissions" className="relative overflow-hidden bg-green-950 py-28 text-ivory md:py-40">
      <div className="grain absolute inset-0" />

      {/* The thread and its needle. Drawn under the pictures, so the stitches pass beneath the cloth. */}
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <path data-thread-path fill="none" stroke="var(--color-gold)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <g data-needle>
          <path d="M0 0 L70 -1.4 L78 0 L70 1.4 Z" fill="#d9d9d4" />
          <ellipse cx="9" cy="0" rx="3.2" ry="1.1" fill="var(--color-green-950)" stroke="#b9b9b2" strokeWidth="0.6" />
        </g>
      </svg>

      <div className="relative px-6 md:px-10">
        <div data-head className="md:w-[60vw]">
          <SplitHeading className="display max-w-[14ch] text-[9vw] md:text-[3.9vw]">What a commission can be.</SplitHeading>
          <p className="mt-4 max-w-[44ch] text-[17px] leading-relaxed text-chalk md:mt-6 md:text-[19px]">
            Six ways the House is asked for. Each begins with a conversation, and each is sewn to the person who asked.
          </p>
        </div>

        {commissions.map((c, i) => {
          const flip = i % 2 === 1
          return (
            <article key={c.title} className="relative mt-20 grid grid-cols-12 items-center gap-x-6 gap-y-7 md:mt-[22vh]">
              <div className={`col-span-12 md:col-span-6 ${flip ? 'md:col-start-7' : ''}`}>
                <div data-frame className="relative aspect-[4/5] overflow-hidden bg-green-900" style={{ clipPath: 'inset(0 0 100% 0)' }}>
                  <img src={c.image} alt={c.alt} loading={i < 2 ? 'eager' : 'lazy'} draggable={false} className="h-full w-full object-cover" />
                </div>
              </div>
              <div data-words={i} className={`col-span-12 md:col-span-5 ${flip ? 'md:col-start-1 md:row-start-1 md:pr-[3vw]' : 'md:col-start-8'}`}>
                <h3 className="display max-w-[12ch] text-[9vw] leading-[1] md:text-[3.3vw]">{c.title}</h3>
                <p className="mt-5 max-w-[42ch] text-[17px] leading-relaxed text-chalk md:text-[19px]">{c.body}</p>
                <a href="#visit" className="mt-6 inline-flex items-center gap-2 text-[16px] italic text-ivory transition-colors hover:text-gold-light md:text-[18px]">
                  Begin here <ArrowUpRight className="size-4" strokeWidth={1.25} />
                </a>
              </div>
            </article>
          )
        })}

        <div className="mt-24 flex justify-center md:mt-[20vh]">
          <div data-end>
            <ShinyButton href="#visit">Begin a commission</ShinyButton>
          </div>
        </div>
      </div>
    </section>
  )
}
