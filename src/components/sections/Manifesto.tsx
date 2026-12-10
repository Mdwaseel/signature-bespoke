import { lazy, Suspense, useEffect, useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { goldCrestState } from '@/components/three/GoldCrest'
import { TextReveal } from '@/components/ui/text-reveal'
import { manifestoFilm } from '@/lib/content'

const GoldCrest = lazy(() => import('@/components/three/GoldCrest').then((m) => ({ default: m.GoldCrest })))

const text =
  'Every garment begins long before the first cloth is selected. Exceptional tailoring starts with understanding the individual: their ambitions, their lifestyle, and how they wish to be perceived. Only then do craftsmanship, cloth and construction follow.'

/**
 * The manifesto reads itself in as you scroll, beside the gold crest of the
 * House, which turns a full circle on the way down and leans toward the hand.
 * Below it a film window opens: it starts as a card and grows to the full
 * width of the page with the film of the House playing inside.
 */
export function Manifesto() {
  const ref = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const v = video.current
    if (!v) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause() }, { rootMargin: '20% 0px' })
    io.observe(v)
    return () => io.disconnect()
  }, [])

  useGSAP(
    () => {
      // The crest rises into place and makes one slow turn while the words are read.
      gsap.fromTo(goldCrestState, { opacity: 0, lift: -0.9 }, { opacity: 1, lift: 0, ease: 'none', immediateRender: true, scrollTrigger: { trigger: '[data-words]', start: 'top 80%', end: 'top 20%', scrub: 0.8 } })
      gsap.fromTo(goldCrestState, { turn: -0.15 }, { turn: 0.55, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '[data-words]', start: 'top bottom', end: 'bottom top', scrub: 1 } })
      gsap.to(goldCrestState, { opacity: 0, lift: 0.6, ease: 'none', scrollTrigger: { trigger: '[data-film]', start: 'top 70%', end: 'top 15%', scrub: 0.8 } })
      gsap.fromTo('[data-aside]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, ease: 'none', scrollTrigger: { trigger: '[data-aside]', start: 'top 95%', end: 'top 60%', scrub: 0.6 } })

      // The film window: pinned while it grows from a card to the full viewport.
      gsap.timeline({
        scrollTrigger: { trigger: '[data-film]', start: 'top top', end: '+=120%', pin: true, scrub: 0.6 },
        defaults: { ease: 'none' },
      })
        .fromTo('[data-film-frame]', { width: '42vw', height: '56vh', borderRadius: 4 }, { width: '100vw', height: '100vh', borderRadius: 0, duration: 1 }, 0)
        .fromTo('[data-film-frame] video', { scale: 1.3 }, { scale: 1, duration: 1 }, 0)
        .fromTo('[data-film-caption]', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.3 }, 0.75)
    },
    { scope: ref },
  )

  return (
    <section ref={ref} className="relative bg-ivory text-green-950">
      <div className="grain absolute inset-0" />
      <div data-words className="relative mx-auto grid min-h-screen max-w-[1600px] grid-cols-12 gap-x-6 px-5 py-24 md:px-10 md:py-36">
        {/* The gold crest, beside the words */}
        <div className="col-span-12 order-first md:order-none md:col-span-5 md:col-start-8 md:row-span-2">
          <div className="sticky top-[12vh] mx-auto w-[70vw] md:w-full">
            <div className="aspect-square w-full">
              <Suspense fallback={null}>
                <GoldCrest className="h-full w-full" />
              </Suspense>
            </div>
            <p data-aside className="mt-2 text-center text-[15px] italic text-green-800/60 md:text-[16px]">Take hold of the crest and turn it.</p>
          </div>
        </div>
        <div className="col-span-12 mt-8 md:col-span-7 md:col-start-1 md:row-start-1 md:mt-0">
          <TextReveal text={text} className="text-[8.6vw] leading-[1.02] md:text-[3.7vw]" as="h2" />
        </div>
        <div data-aside className="col-span-12 mt-16 md:col-span-5 md:col-start-1 md:row-start-2 md:mt-24">
          <p className="max-w-[38ch] text-[18px] leading-relaxed text-green-800 md:text-[20px]">
            The first appointment is a considered conversation, not a measurement. It is where cloth, cut and proportion are decided, and where a fitting plan is set.
          </p>
          <p className="mt-6 max-w-[38ch] text-[18px] italic leading-relaxed text-green-800/70 md:text-[20px]">
            A private consultation, not a transaction.
          </p>
        </div>
      </div>

      <div data-film className="relative flex h-screen flex-col items-center justify-center overflow-hidden bg-ivory">
        <div data-film-frame className="relative max-w-[100vw] overflow-hidden bg-green-950" style={{ width: '42vw', height: '56vh' }}>
          <video
            ref={video}
            src={manifestoFilm.src}
            poster={manifestoFilm.poster}
            muted
            loop
            playsInline
            preload="metadata"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-green-950/70 via-transparent to-transparent" />
          <p data-film-caption className="absolute inset-x-6 bottom-8 text-[20px] text-ivory opacity-0 md:inset-x-10 md:bottom-12 md:text-[2vw]">
            {manifestoFilm.caption}
          </p>
        </div>
      </div>
    </section>
  )
}
