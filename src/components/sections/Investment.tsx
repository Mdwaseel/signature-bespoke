import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { ShinyButton } from '@/components/ui/shiny-button'
import { pricing } from '@/lib/content'

type Swatch = { group: string; label: string; price: string | null; image: string; caption: string }

const swatches: Swatch[] = [
  { group: 'Garments', label: 'Bespoke two piece', price: '1,100', image: '/images/buttoning-suit.jpg', caption: 'Full horsehair canvas, shaped by hand.' },
  { group: 'Garments', label: 'Bespoke three piece', price: '1,300', image: '/images/tie-lapel.jpg', caption: 'Jacket, waistcoat and trouser, cut as one.' },
  { group: 'Garments', label: 'Bespoke jacket', price: '850', image: '/images/cuff-buttons-check.jpg', caption: 'Handwork wherever handwork matters.' },
  { group: 'Garments', label: 'Bespoke overcoat', price: '1,000', image: '/images/overcoat-hanger.jpg', caption: 'Heavier cloths for the colder months.' },
  { group: 'Garments', label: 'Bespoke shirt', price: '200', image: '/images/hands-stitching.jpg', caption: 'Collar and cuffs set to the individual.' },
  ...pricing.wardrobes.map((w, i) => ({
    group: 'Wardrobes',
    label: w.name,
    price: w.price,
    image: ['/images/dress-form-tape.jpg', '/images/fitting-rail.jpg', '/images/pinning-form.jpg'][i],
    caption: w.items,
  })),
  ...pricing.consultations.map(([l, p], i) => ({
    group: 'The first appointment',
    label: l,
    price: p,
    image: ['/images/fitting-wall.jpg', '/images/savile-row.jpg', '/images/at-the-wheel.jpg'][i],
    caption: 'A considered conversation, not a measurement.',
  })),
]

const toNumber = (s: string) => Number(s.replace(/,/g, ''))
const pounds = (v: number) => `£${Math.round(v).toLocaleString('en-GB')}`

/**
 * The bunch. Prices are read off a cloth bunch: a stack of swatch cards
 * bound at one corner by a gold ring, the way a tailor's cloth samples are.
 * The scroll turns the bunch one card at a time; each card swings back on
 * the ring to show the next, while the figure beside it counts to the new
 * price and the words change under it.
 */
export function Investment() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const el = ref.current!
      const cards = gsap.utils.toArray<HTMLElement>('[data-card]')
      const figure = el.querySelector<HTMLElement>('[data-figure]')!
      const byWord = el.querySelector<HTMLElement>('[data-by-word]')!
      const readings = gsap.utils.toArray<HTMLElement>('[data-reading]')
      const N = swatches.length
      let active = -1
      const shown = { v: toNumber(swatches[0].price!) }
      const renderFigure = () => { figure.textContent = pounds(shown.v) }
      renderFigure()

      // The bunch at rest: each card a touch further round the ring than the last.
      cards.forEach((c, i) => gsap.set(c, { rotate: -1.6 * i + 2, zIndex: N - i, x: i * 2, y: i * 3 }))

      const show = (i: number) => {
        if (i === active) return
        const prev = active
        active = i
        const sw = swatches[i]
        if (sw.price) {
          gsap.to(shown, { v: toNumber(sw.price), duration: 0.9, ease: 'power3.out', onUpdate: renderFigure, overwrite: true })
          gsap.to(figure, { opacity: 1, y: 0, duration: 0.5, overwrite: true })
          gsap.to(byWord, { opacity: 0, y: 10, duration: 0.3, overwrite: true })
        } else {
          gsap.to(figure, { opacity: 0, y: -10, duration: 0.3, overwrite: true })
          gsap.to(byWord, { opacity: 1, y: 0, duration: 0.6, delay: 0.15, overwrite: true })
        }
        if (prev >= 0) gsap.to(readings[prev], { opacity: 0, y: -14, duration: 0.3, ease: 'power2.in', overwrite: true })
        gsap.fromTo(readings[i], { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, delay: 0.15, ease: 'power3.out', overwrite: true })
      }

      // The turn of the bunch: card i swings back on the ring between progress i/N and (i+1)/N.
      const progress = { p: 0 }
      const place = () => {
        const t = progress.p * (N - 1)
        cards.forEach((c, i) => {
          const u = gsap.utils.clamp(0, 1, t - i)
          const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2
          gsap.set(c, {
            rotate: -1.6 * i + 2 - 48 * e,
            x: i * 2 - 24 * e,
            y: i * 3 - 60 * e,
            opacity: 1 - gsap.utils.clamp(0, 1, (u - 0.45) / 0.35),
            zIndex: N - i + (u > 0 ? N : 0),
          })
        })
        show(Math.min(N - 1, Math.round(t)))
      }
      gsap.to(progress, {
        p: 1,
        ease: 'none',
        onUpdate: place,
        scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${window.innerHeight * 0.75 * N}`, pin: true, scrub: 0.7, anticipatePin: 1, invalidateOnRefresh: true, onRefresh: place },
      })
      place()

      // Before the pin: the bunch is laid on the table and the words rise.
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 90%', end: 'top top', scrub: 0.6 }, defaults: { ease: 'none' } })
        .fromTo('[data-bunch]', { y: 120, opacity: 0, rotate: 6 }, { y: 0, opacity: 1, rotate: 0, duration: 1 }, 0)
        .fromTo('[data-head]', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 }, 0)
        .fromTo('[data-read]', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6 }, 0.3)
    },
    { scope: ref },
  )

  return (
    <section ref={ref} id="investment" className="relative h-screen overflow-hidden bg-green-950 text-ivory">
      <div className="grain absolute inset-0" />
      <div className="relative flex h-full flex-col px-5 pb-6 pt-24 md:grid md:grid-cols-12 md:gap-x-6 md:px-10 md:pb-10 md:pt-24">
        {/* The words */}
        <div className="flex flex-col md:col-span-5 md:justify-center md:pr-[2vw]">
          <div data-head>
            <h2 className="display max-w-[12ch] text-[8vw] md:text-[3.8vw]">Defined by cloth and craft.</h2>
            <p className="mt-3 hidden max-w-[38ch] text-[16px] leading-relaxed text-chalk md:mt-5 md:block md:text-[18px]">
              Every figure is a starting point. Cloth, construction and finish are decided together at the first appointment, and the price follows from them.
            </p>
          </div>

          <div data-read className="relative mt-6 md:mt-12">
            <div className="relative h-[13vw] md:h-[6.4vw]">
              <p data-figure className="display absolute inset-x-0 top-0 text-[13vw] leading-none tabular-nums md:text-[6.4vw]" />
              <p data-by-word className="display absolute inset-x-0 top-[0.15em] text-[7vw] leading-none opacity-0 md:text-[3.4vw]">Composed by consultation</p>
            </div>
            <div className="relative mt-3 h-[4.2em] md:mt-4 md:h-[3.6em]">
              {swatches.map((sw, i) => (
                <div key={sw.label} data-reading className="absolute inset-x-0 top-0" style={{ opacity: i === 0 ? 1 : 0 }}>
                  <p className="text-[20px] leading-tight md:text-[1.6vw]">{sw.label}</p>
                  <p className="mt-1.5 max-w-[40ch] text-[15px] italic leading-snug text-chalk md:text-[17px]">{sw.caption}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 md:mt-8">
              <ShinyButton href="#visit">Book a first appointment</ShinyButton>
            </div>
          </div>
        </div>

        {/* The bunch */}
        <div className="order-first mt-0 flex h-[34vh] shrink-0 items-start justify-center md:order-none md:col-span-7 md:h-full md:items-center md:justify-center md:pl-[2vw]">
          <div data-bunch className="relative aspect-[3/4] h-full max-h-[32vh] md:h-auto md:max-h-[72vh] md:w-[26vw]">
            {swatches.map((sw, i) => (
              <article key={sw.label} data-card className="absolute inset-0 origin-top-left overflow-hidden bg-ivory text-green-950 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] will-change-transform">
                <div className="relative h-[72%] overflow-hidden">
                  <img src={sw.image} alt="" loading={i < 3 ? 'eager' : 'lazy'} draggable={false} className="h-full w-full object-cover" />
                </div>
                <div className="flex h-[28%] flex-col justify-center px-5 md:px-6">
                  <p className="flex items-baseline justify-between gap-4 text-[18px] leading-tight md:text-[1.25vw]">
                    <span>{sw.label}</span>
                    <span className="shrink-0 tabular-nums">{sw.price ? `£${sw.price}` : 'By consultation'}</span>
                  </p>
                </div>
              </article>
            ))}
            {/* The ring that binds the bunch */}
            <span aria-hidden="true" className="absolute -left-3 -top-3 z-[100] size-7 rounded-full border-[3px] border-gold bg-green-950 shadow-[0_2px_8px_rgba(0,0,0,0.5)] md:-left-4 md:-top-4 md:size-9" />
          </div>
        </div>
      </div>
    </section>
  )
}
