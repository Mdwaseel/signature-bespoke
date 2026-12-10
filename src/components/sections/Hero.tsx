import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { shearsState } from '@/lib/shearsState'
import { prefersReducedMotion } from '@/lib/utils'
import { ShinyButton } from '@/components/ui/shiny-button'
import { SplitLines } from '@/components/ui/split-lines'
import { heroFilm } from '@/lib/content'

/**
 * The hero is a cut. The suit of the House stands in the dark over the film,
 * with one headline set low on the left and the shears resting in the top
 * corner. As
 * you scroll the shears travel the diagonal of the screen, snipping as they
 * go, and the veil is cut away along the line they leave, so the film shows
 * through in full.
 */
export function Hero({ ready }: { ready: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)

  // Landscape film on wide screens, a portrait cut of details on phones. Paused once out of sight.
  useEffect(() => {
    const v = video.current
    if (!v) return
    const wide = window.matchMedia('(min-width: 768px)').matches
    v.src = wide ? heroFilm.landscape : heroFilm.portrait
    v.poster = wide ? heroFilm.poster : heroFilm.posterPortrait
    if (prefersReducedMotion()) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause() })
    io.observe(v)
    return () => io.disconnect()
  }, [])

  useGSAP(
    () => {
      if (!ready) return
      Object.assign(shearsState, { x: -1.55, y: 0.95, z: 0, rx: -1.3, ry: 0.75, rz: -0.6, open: 0.25, scale: 0.7, opacity: 1 })
      gsap.fromTo('[data-intro]', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1.4, stagger: 0.12, delay: 0.9, ease: 'expo.out' })
      gsap.fromTo('[data-hero-film]', { scale: 1.12 }, { scale: 1.04, duration: 3.5, ease: 'power2.out' })

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: ref.current, start: 'top top', end: '+=160%', pin: true, scrub: 0.7 },
      })
      // The shears cross the screen corner to corner, snipping six times.
      tl.to(shearsState, { x: 1.55, y: -0.95, rz: -0.6, ry: 0.55, scale: 0.85, duration: 1 }, 0)
      for (let i = 0; i < 6; i++) {
        tl.to(shearsState, { open: 0.95, duration: 0.07, ease: 'power2.out' }, i * 0.16 + 0.02)
        tl.to(shearsState, { open: 0.12, duration: 0.07, ease: 'power3.in' }, i * 0.16 + 0.09)
      }
      // The veil is cut away behind the line, and the film breathes out to full size.
      const veil = ref.current!.querySelector<HTMLElement>('[data-veil]')!
      const line = ref.current!.querySelector<HTMLElement>('[data-cut-line]')!
      const cut = { t: 0 }
      const place = () => {
        const t = cut.t * 230
        veil.style.clipPath = `polygon(${t}% 0%, 100% 0%, 100% 100%, 0% 100%, 0% ${t}%)`
        const deg = (-Math.atan2(window.innerHeight, window.innerWidth) * 180) / Math.PI
        line.style.transform = `translate(-50%, -50%) rotate(${deg}deg)`
        line.style.left = `${cut.t * 100}%`
        line.style.top = `${cut.t * 100}%`
      }
      place()
      tl.to(cut, { t: 1, duration: 1, onUpdate: place }, 0)
      tl.to('[data-hero-film]', { scale: 1, duration: 1 }, 0)
      tl.fromTo(line, { opacity: 1 }, { opacity: 0, duration: 0.1 }, 0.9)
      // The words are cut away with the dark.
      tl.to('[data-headline]', { yPercent: -10, opacity: 0, duration: 0.45, ease: 'power1.in' }, 0.3)
      tl.fromTo('[data-caption]', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' }, 0.72)
      tl.to(shearsState, { opacity: 0, duration: 0.15 }, 0.85)
      // Once the hero has been left, the shears are gone whatever the scrub is still catching up on.
      ScrollTrigger.create({ trigger: ref.current, start: 'bottom top', onEnter: () => { shearsState.opacity = 0 } })
    },
    { scope: ref, dependencies: [ready] },
  )

  return (
    <section ref={ref} id="top" className="relative h-screen w-full overflow-hidden bg-green-950">
      {/* The film of the House, under everything */}
      <div data-hero-film className="absolute inset-0 will-change-transform">
        <video ref={video} muted loop playsInline autoPlay preload="auto" className="h-full w-full object-cover" aria-label="Inside the House at 31 Water Street, Liverpool" />
      </div>
      <div className="grain absolute inset-0 z-10" />

      {/* The veil over the film: the suit of the House standing in the dark, cut away along the diagonal to show the film beneath */}
      <div data-veil className="absolute inset-0 z-20 overflow-hidden bg-green-950" style={{ clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%)' }}>
        <img
          src="/images/black-suit.jpg"
          alt=""
          aria-hidden="true"
          className="h-full w-full max-w-none object-cover object-[50%_50%] opacity-60 md:ml-[14%] md:w-[128%] md:opacity-100"
          style={{ mixBlendMode: 'lighten', WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 30%)', maskImage: 'linear-gradient(to right, transparent 0%, #000 30%)' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-green-950 via-green-950/25 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-green-950/70 via-transparent to-transparent" />
      </div>

      {/* The headline, set low on the left, and one line beneath it */}
      <div data-headline className="absolute inset-x-5 bottom-[9vh] z-30 md:inset-x-10 md:bottom-[11vh] md:right-[30vw]">
        <h1 className="display max-w-[11ch] text-[13vw] font-light leading-[0.94] md:text-[6.4vw]">
          <SplitLines
            immediate={ready}
            delay={0.7}
            lines={[
              <>Bespoke tailoring,</>,
              <>
                recognised in <em className="font-light not-italic italic text-gold-light">silhouette.</em>
              </>,
            ]}
          />
        </h1>
        <div data-intro className="mt-7 flex flex-col gap-5 opacity-0 md:mt-9 md:flex-row md:items-center md:gap-8">
          <ShinyButton href="#visit">Request an appointment</ShinyButton>
          <p className="text-[16px] italic text-chalk md:text-[17px]">Liverpool, 2013. Savile Row. By appointment only.</p>
        </div>
      </div>

      {/* The cut edge and what is said once the film is open */}
      <div className="pointer-events-none absolute inset-0 z-40">
        <div data-cut-line aria-hidden="true" className="absolute h-px w-[300vmax] bg-gold shadow-[0_0_18px_rgba(201,162,76,0.8)]" style={{ left: 0, top: 0 }} />
        <div data-caption className="absolute inset-x-5 bottom-10 opacity-0 md:inset-x-10">
          <p className="text-[17px] italic text-ivory/80 md:text-[19px]">Inside the House. 31 Water Street, Liverpool.</p>
        </div>
      </div>
    </section>
  )
}
