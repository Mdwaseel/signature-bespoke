import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { chronicle } from '@/lib/content'
import { getLenis } from '@/hooks/useLenis'
import { token } from '@/lib/utils'

type Chapter = (typeof chronicle)[number] & { video?: string }
const chapters = chronicle as Chapter[]

/**
 * The story of the House as a dial. The page holds still; the years run up a
 * column on the left like the numerals on a pocket watch, the chapter in hand
 * sits gold at the centre line, and one photograph gives way to the next
 * behind a rising curtain. Each turn of the wheel is one year.
 */
export function Chronicle() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const videos = gsap.utils.toArray<HTMLVideoElement>('video')
      const io = new IntersectionObserver(
        (entries) => entries.forEach((e) => { const v = e.target as HTMLVideoElement; if (e.isIntersecting) v.play().catch(() => {}); else v.pause() }),
        { rootMargin: '10% 0px' },
      )
      videos.forEach((v) => io.observe(v))

      const mm = gsap.matchMedia()
      mm.add('(min-width: 768px)', () => {
        const n = chapters.length
        const years = gsap.utils.toArray<HTMLElement>('[data-dial-year]')
        const images = gsap.utils.toArray<HTMLElement>('[data-dial-image]')
        const texts = gsap.utils.toArray<HTMLElement>('[data-dial-text]')
        const step = () => years[1].offsetTop - years[0].offsetTop
        let settle = 0

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: ref.current,
            start: 'top top',
            end: () => `+=${n * 80}%`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              // Settle on the nearest year once the hand leaves the wheel.
              clearTimeout(settle)
              settle = window.setTimeout(() => {
                if (!self.isActive) return
                const span = self.end - self.start
                const target = self.start + (Math.round(self.progress * (n - 1)) / (n - 1)) * span
                if (Math.abs(target - self.scroll()) < 4) return
                const lenis = getLenis()
                if (lenis) lenis.scrollTo(target, { duration: 0.7, easing: (t) => 1 - Math.pow(1 - t, 3) })
                else gsap.to(window, { scrollTo: target, duration: 0.6, ease: 'power2.out' })
              }, 160)
            },
          },
        })

        // The column of years rides upward one step per chapter.
        tl.to('[data-dial-list]', { y: () => -step() * (n - 1), duration: n - 1 }, 0)
        years.forEach((y, i) => {
          if (i > 0) tl.to(y, { color: token('gold-light', '#e8cc84'), opacity: 1, scale: 1, duration: 0.5, ease: 'power2.inOut' }, i - 0.5)
          if (i < n - 1) tl.to(y, { color: token('ivory', '#efe7d6'), opacity: 0.22, scale: 0.72, duration: 0.5, ease: 'power2.inOut' }, i + 0.5)
        })
        // Photographs: each new one rises over the last behind a curtain.
        images.forEach((img, i) => {
          if (i === 0) return
          tl.fromTo(img, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'power2.inOut' }, i - 0.6)
          tl.fromTo(img.firstElementChild, { scale: 1.2, yPercent: 6 }, { scale: 1, yPercent: 0, duration: 0.7, ease: 'power2.inOut' }, i - 0.6)
          tl.to(images[i - 1].firstElementChild, { scale: 1.08, yPercent: -4, duration: 0.7, ease: 'power2.inOut' }, i - 0.6)
        })
        // Title and body change hands.
        texts.forEach((t, i) => {
          if (i > 0) tl.fromTo(t, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, i - 0.25)
          if (i < n - 1) tl.to(t, { opacity: 0, y: -18, duration: 0.25, ease: 'power2.in' }, i + 0.45)
        })
        tl.to('[data-dial-thread]', { scaleY: 1, duration: n - 1 }, 0)
      })
      mm.add('(max-width: 767px)', () => {
        gsap.utils.toArray<HTMLElement>('[data-m-frame]').forEach((f) => {
          gsap.fromTo(f, { clipPath: 'inset(12% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: f, start: 'top 90%', end: 'top 45%', scrub: true } })
        })
      })
      return () => { io.disconnect() }
    },
    { scope: ref },
  )

  return (
    <section ref={ref} id="story" className="relative overflow-hidden bg-green-950 text-ivory">
      <div className="grain absolute inset-0 z-10" />

      {/* Wide screens: the dial */}
      <div className="relative hidden h-screen grid-cols-12 gap-x-6 px-10 md:grid">
        {/* Years */}
        <div className="relative col-span-3 h-full">
          <div className="absolute left-0 top-1/2 h-px w-[8vw] -translate-y-1/2 bg-gold/70" />
          <div className="absolute left-[2px] top-0 h-full w-px bg-ivory/10">
            <div data-dial-thread className="h-full w-full origin-top scale-y-0 bg-gold" />
          </div>
          <div className="absolute left-[9vw] top-1/2" style={{ marginTop: '-5.5vh' }}>
            <ul data-dial-list className="flex flex-col">
              {chapters.map((c, i) => (
                <li key={c.year} className="flex h-[11vh] items-center">
                  <span
                    data-dial-year
                    className="display inline-block origin-left text-[6vw] leading-none"
                    style={{ color: i === 0 ? 'var(--color-gold-light)' : 'var(--color-ivory)', opacity: i === 0 ? 1 : 0.22, transform: i === 0 ? 'scale(1)' : 'scale(0.72)' }}
                  >
                    {c.year}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {/* Soft edges above and below the dial */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[30vh] bg-gradient-to-b from-green-950 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[30vh] bg-gradient-to-t from-green-950 to-transparent" />
        </div>

        {/* Photograph */}
        <div className="relative col-span-5 col-start-5 my-[8vh] overflow-hidden">
          {chapters.map((c, i) => (
            <div key={c.year} data-dial-image className="absolute inset-0" style={{ clipPath: i === 0 ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)', zIndex: i }}>
              {c.video ? (
                <video src={c.video} poster={c.image} muted loop playsInline preload="none" className="h-full w-full object-cover" aria-label={c.alt} />
              ) : (
                <img src={c.image} alt={c.alt} loading={i < 2 ? 'eager' : 'lazy'} className="h-full w-full object-cover" />
              )}
            </div>
          ))}
          <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-green-950/50 via-transparent to-transparent" />
        </div>

        {/* Words */}
        <div className="relative col-span-3 col-start-10 flex flex-col justify-between py-[10vh]">
          <h2 className="text-[1.5vw] italic leading-snug text-chalk">Thirteen years, told in cloth.</h2>
          <div className="relative h-[40vh]">
            {chapters.map((c, i) => (
              <div key={c.year} data-dial-text className="absolute inset-x-0 bottom-0" style={{ opacity: i === 0 ? 1 : 0 }}>
                <h3 className="text-[2.1vw] leading-[1.1]">{c.title}</h3>
                <p className="mt-5 max-w-[32ch] text-[17px] leading-relaxed text-chalk md:text-[18px]">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Phones: the chapters in a column */}
      <div className="flex flex-col gap-16 px-5 pb-24 pt-28 md:hidden">
        <h2 className="display text-[12vw]">Thirteen years, told in cloth.</h2>
        {chapters.map((c) => (
          <article key={c.year}>
            <p className="display text-[20vw] leading-none text-gold-light">{c.year}</p>
            <div data-m-frame className="mt-4 aspect-[4/5] overflow-hidden">
              {c.video ? (
                <video src={c.video} poster={c.image} muted loop playsInline preload="none" className="h-full w-full object-cover" aria-label={c.alt} />
              ) : (
                <img src={c.image} alt={c.alt} loading="lazy" className="h-full w-full object-cover" />
              )}
            </div>
            <h3 className="mt-5 text-[26px] leading-tight">{c.title}</h3>
            <p className="mt-3 text-[17px] leading-relaxed text-chalk">{c.body}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
