import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { SplitHeading } from '@/components/ui/split-heading'
import { people, journal, instagram } from '@/lib/content'
import { ArrowUpRight } from 'lucide-react'

type Post = (typeof instagram.posts)[number] & { video?: string; tall?: boolean; reel?: boolean }

/**
 * The House, all of it driven by the scroll. First the people: three
 * portrait bands wiped open by the scroll. Then the life of the House as a
 * wall of Instagram pictures and films: it opens on one film filling the
 * screen and the scroll draws back until the whole wall is in view, each
 * picture settling into its place. Then the journal.
 */
export function House() {
  const ref = useRef<HTMLElement>(null)

  // The wall: the first film at the centre, the pictures around it, the House's own tile last.
  const posts = instagram.posts as Post[]
  const centre = posts.findIndex((p) => p.video)
  const around = posts.filter((_, i) => i !== centre)
  const wall: (Post | 'handle')[] = [...around.slice(0, 4), posts[centre], ...around.slice(4, 7), 'handle']

  useGSAP(
    () => {
      const videos = gsap.utils.toArray<HTMLVideoElement>('video')
      const io = new IntersectionObserver(
        (entries) => entries.forEach((e) => { const v = e.target as HTMLVideoElement; if (e.isIntersecting) v.play().catch(() => {}); else v.pause() }),
        { rootMargin: '0px 10%' },
      )
      videos.forEach((v) => io.observe(v))

      const mm = gsap.matchMedia()
      mm.add('(min-width: 768px)', () => {
        // Portraits: each band wipes open as it passes the middle of the screen.
        gsap.utils.toArray<HTMLElement>('[data-band]').forEach((band, i) => {
          const flip = i % 2 === 1
          const frame = band.querySelector('[data-band-frame]')!
          const img = band.querySelector('[data-band-img]')!
          const name = band.querySelector('[data-band-name]')!
          const lines = band.querySelectorAll('[data-band-line]')
          gsap.timeline({ scrollTrigger: { trigger: band, start: 'top 85%', end: 'top 30%', scrub: 0.6 }, defaults: { ease: 'none' } })
            .fromTo(frame, { clipPath: flip ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0%)', duration: 1 }, 0)
            .fromTo(img, { scale: 1.18, xPercent: flip ? 6 : -6 }, { scale: 1, xPercent: 0, duration: 1 }, 0)
            .fromTo(lines, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.12 }, 0.4)
          gsap.fromTo(name, { xPercent: flip ? 12 : -12 }, { xPercent: flip ? -12 : 12, ease: 'none', scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: true } })
        })

      })

      // The journal: a book lying open. Each scroll turns a leaf over the spine; the leaf shows
      // the words of one note on its face and the photograph of the next on its back.
      const book = ref.current!.querySelector<HTMLElement>('[data-book]')!
      const leaves = gsap.utils.toArray<HTMLElement>('[data-leaf]')
      const shades = gsap.utils.toArray<HTMLElement>('[data-leaf-shade]')
      const L = leaves.length
      const turn = { p: 0 }
      const placeLeaves = () => {
        const t = turn.p * L
        leaves.forEach((leaf, k) => {
          const u = gsap.utils.clamp(0, 1, t - k)
          const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2
          gsap.set(leaf, { rotateY: -180 * e, zIndex: u > 0.5 ? L + k + 1 : L - k })
          gsap.set(shades[k], { opacity: Math.sin(u * Math.PI) * 0.55 })
        })
      }
      gsap.to(turn, {
        p: 1,
        ease: 'none',
        onUpdate: placeLeaves,
        scrollTrigger: { trigger: '[data-book-stage]', start: 'top top', end: () => `+=${window.innerHeight * 0.9 * L}`, pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true, onRefresh: placeLeaves },
      })
      placeLeaves()
      gsap.timeline({ scrollTrigger: { trigger: '[data-book-stage]', start: 'top 90%', end: 'top top', scrub: 0.6 }, defaults: { ease: 'none' } })
        .fromTo(book, { y: 160, rotateX: 28, opacity: 0 }, { y: 0, rotateX: 10, opacity: 1, duration: 1 }, 0)
        .fromTo('[data-book-head]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.6 }, 0.3)
      // The book leans a little toward the hand.
      const tiltX = gsap.quickTo(book, 'rotateX', { duration: 0.9, ease: 'power3' })
      const tiltY = gsap.quickTo(book, 'rotateY', { duration: 0.9, ease: 'power3' })
      const onMove = (e: PointerEvent) => {
        const px = (e.clientX / window.innerWidth) * 2 - 1
        const py = (e.clientY / window.innerHeight) * 2 - 1
        tiltX(10 - py * 4)
        tiltY(px * 5)
      }
      const stage = ref.current!.querySelector<HTMLElement>('[data-book-stage]')!
      stage.addEventListener('pointermove', onMove)
      stage.addEventListener('pointerleave', () => { tiltX(10); tiltY(0) })

      // The wall: it opens on the centre film filling the screen, and the scroll draws back to show all of it.
      const wallEl = ref.current!.querySelector<HTMLElement>('[data-wall]')!
      const tiles = gsap.utils.toArray<HTMLElement>('[data-tile]')
      // Measured from the layout width, which a transform does not change.
      const cover = () => (Math.max(window.innerWidth, window.innerHeight) / (wallEl.offsetWidth / 3)) * 1.04
      gsap.timeline({
        scrollTrigger: { trigger: '[data-reel]', start: 'top top', end: '+=180%', pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true },
        defaults: { ease: 'none' },
      })
        .fromTo(wallEl, { scaleX: cover, scaleY: cover }, { scaleX: 1, scaleY: 1, duration: 1, ease: 'power1.inOut' }, 0)
        .fromTo(tiles.filter((_, i) => i !== 4), { opacity: 0 }, { opacity: 1, duration: 0.35, stagger: { each: 0.03, from: 'center' } }, 0.25)
        .fromTo('[data-tile] img, [data-tile] video', { scale: 1.2 }, { scale: 1, duration: 1 }, 0)
        .fromTo('[data-wall-caption]', { opacity: 1 }, { opacity: 0, duration: 0.2 }, 0.05)
        .fromTo('[data-wall-head]', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.7)
      return () => { io.disconnect(); stage.removeEventListener('pointermove', onMove) }
    },
    { scope: ref },
  )

  return (
    <section ref={ref} id="house" className="relative bg-green-900 text-ivory">
      <div className="grain absolute inset-0 z-10" />

      {/* The people: three bands, each portrait wiped open by the scroll */}
      <div data-portraits className="relative px-5 pb-10 pt-28 md:px-10 md:pt-40">
        <SplitHeading className="display max-w-[14ch] text-[11vw] md:text-[5.2vw]">A house is defined by its people.</SplitHeading>
        <div className="mt-16 flex flex-col gap-24 md:mt-28 md:gap-[18vh]">
          {people.map((p, i) => {
            const flip = i % 2 === 1
            return (
              <article key={p.name} data-band className="relative grid grid-cols-12 items-center gap-x-6 gap-y-8">
                {/* The name, set huge behind the portrait */}
                <p
                  data-band-name
                  aria-hidden="true"
                  className={`display pointer-events-none absolute top-1/2 z-0 -translate-y-1/2 whitespace-nowrap text-[18vw] leading-none text-ivory/[0.06] md:text-[12vw] ${flip ? 'right-0 text-right' : 'left-0'}`}
                >
                  {p.name}
                </p>
                <div className={`relative z-10 col-span-12 md:col-span-6 ${flip ? 'md:col-start-7' : ''}`}>
                  <div data-band-frame className="aspect-[4/5] overflow-hidden md:aspect-[5/6]" style={{ clipPath: flip ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }}>
                    <img data-band-img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover" style={{ transform: 'scale(1.18)' }} />
                  </div>
                </div>
                <div className={`relative z-10 col-span-12 md:col-span-5 ${flip ? 'md:col-start-1 md:row-start-1 md:text-right' : 'md:col-start-8'}`}>
                  <div data-band-line className="flex items-baseline justify-between gap-6 md:block">
                    <h3 className="display text-[10vw] leading-none md:text-[3.6vw]">{p.name}</h3>
                    <p className="mt-3 text-[17px] italic text-gold-light md:text-[19px]">{p.role}</p>
                  </div>
                  <p data-band-line className={`mt-6 max-w-[42ch] text-[17px] leading-relaxed text-chalk md:text-[19px] ${flip ? 'md:ml-auto' : ''}`}>{p.body}</p>
                </div>
              </article>
            )
          })}
        </div>
      </div>

      {/* The wall */}
      <div data-reel className="relative h-screen overflow-hidden">
        <div className="absolute inset-x-0 top-[5vh] flex justify-center md:top-[6vh]">
          <div data-wall className="grid aspect-square w-[min(92vw,70vh)] origin-center grid-cols-3 grid-rows-3 gap-2 will-change-transform md:w-[min(74vh,60vw)] md:gap-3">
            {wall.map((post, i) =>
              post === 'handle' ? (
                <a key="handle" data-tile href={instagram.url} target="_blank" rel="noreferrer" className="group flex h-full w-full flex-col justify-between overflow-hidden bg-green-950 p-3 md:p-5">
                  <p className="text-[13px] italic text-gold-light md:text-[1vw]">@{instagram.handle}</p>
                  <p className="text-[13px] leading-snug text-chalk md:text-[1vw]">
                    {instagram.followers} follow the House <ArrowUpRight className="inline size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.25} />
                  </p>
                </a>
              ) : (
                <a
                  key={post.id}
                  data-tile
                  href={`https://www.instagram.com/${post.reel ? 'reel' : 'p'}/${post.id}/`}
                  target="_blank"
                  rel="noreferrer"
                  className="group relative block h-full w-full overflow-hidden bg-green-950"
                >
                  <img src={post.image} alt={post.caption} loading="lazy" className="h-full w-full object-cover will-change-transform" />
                  {post.video && <video src={post.video} poster={post.image} muted loop playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover will-change-transform" />}
                  {i === 4 && (
                    <p data-wall-caption className="pointer-events-none absolute inset-x-[6%] bottom-[7%] text-[1.6vw] leading-snug text-ivory md:text-[0.9vw]">{post.caption}</p>
                  )}
                </a>
              ),
            )}
          </div>
        </div>
        <div data-wall-head className="absolute inset-x-5 bottom-[5vh] flex flex-col gap-3 md:inset-x-10 md:bottom-[6vh] md:flex-row md:items-end md:justify-between">
          <h2 className="text-[30px] leading-tight md:text-[2.6vw]">The life of the House, as it happens.</h2>
          <a href={instagram.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-[16px] italic text-chalk transition-colors hover:text-gold-light md:text-[18px]">
            {instagram.followers} follow the House on Instagram <ArrowUpRight className="size-4" strokeWidth={1.25} />
          </a>
        </div>
      </div>

      {/* The journal: a book lying open on the dark, turned leaf by leaf */}
      <div data-book-stage className="relative flex h-screen flex-col overflow-hidden px-5 pb-6 pt-20 md:px-10 md:pb-10 md:pt-24">
        <div data-book-head className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <h2 className="display max-w-[12ch] text-[8.5vw] md:text-[3.4vw]">Notes on dressing well.</h2>
          <a href="https://signaturebespoke.uk/blogs/news" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-[16px] italic text-chalk transition-colors hover:text-gold-light md:text-[18px]">
            The journal of the House <ArrowUpRight className="size-4" strokeWidth={1.25} />
          </a>
        </div>
        <div className="flex flex-1 items-center justify-center" style={{ perspective: '2600px' }}>
          <div data-book className="relative aspect-[3/2] w-[184vw] shrink-0 -translate-x-[46vw] md:w-[min(66vw,94vh)] md:translate-x-0" style={{ perspective: '2600px', transform: 'rotateX(10deg)' }}>
            {/* The leaves beneath: the first photograph on the left, the end of the book on the right */}
            <div className="absolute left-0 top-0 h-full w-1/2 overflow-hidden bg-ivory-soft shadow-[-2px_2px_0_#e6ddc8,-4px_4px_0_#d6ccb3,-6px_6px_0_#c7bca2]">
              <img src={journal[0].image} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" />
            </div>
            <div className="absolute right-0 top-0 flex h-full w-1/2 flex-col items-center justify-center bg-ivory p-[7%] text-center text-green-950 shadow-[2px_2px_0_#e6ddc8,4px_4px_0_#d6ccb3,6px_6px_0_#c7bca2]">
              <img src="/images/crest.png" alt="" className="h-[18%] w-auto" />
              <p className="display mt-[6%] text-[6vw] leading-[1.05] md:text-[1.8vw]">The journal continues.</p>
              <a href="https://signaturebespoke.uk/blogs/news" target="_blank" rel="noreferrer" className="mt-[3%] inline-flex items-center gap-2 text-[3.6vw] italic text-green-800 transition-colors hover:text-gold-deep md:text-[1vw]">
                Every note of the House <ArrowUpRight className="size-[1em]" strokeWidth={1.25} />
              </a>
            </div>
            {/* The leaves that turn: words on the face, the next photograph on the back */}
            {journal.map((j, k) => {
              const next = journal[k + 1]
              return (
                <div key={j.title} data-leaf className="absolute left-1/2 top-0 h-full w-1/2 origin-left will-change-transform" style={{ transformStyle: 'preserve-3d', zIndex: journal.length - k }}>
                    <div className="absolute inset-0 flex flex-col justify-between bg-ivory p-[4%] text-green-950 [backface-visibility:hidden] md:p-[7%]">
                      <div>
                        <p className="text-[3.4vw] italic text-green-800/60 md:text-[1vw]">{j.date}</p>
                        {/* On a phone only one page is in view, so the photograph sits on the page itself */}
                        <img src={j.image} alt="" loading="lazy" draggable={false} className="mt-[4%] aspect-[4/3] w-full object-cover md:hidden" />
                      </div>
                      <div>
                        <h3 className="display text-[6.4vw] leading-[1.05] md:text-[1.9vw]">{j.title}</h3>
                        <a href="https://signaturebespoke.uk/blogs/news" target="_blank" rel="noreferrer" className="mt-[4%] inline-flex items-center gap-2 text-[3.6vw] italic text-green-800 transition-colors hover:text-gold-deep md:text-[1vw]">
                          Read the note <ArrowUpRight className="size-[1em]" strokeWidth={1.25} />
                        </a>
                      </div>
                    </div>
                  <div className="absolute inset-0 overflow-hidden bg-ivory-soft [backface-visibility:hidden]" style={{ transform: 'rotateY(180deg)' }}>
                    {next ? (
                      <img src={next.image} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-ivory">
                        <img src="/images/wordmark-gold.png" alt="Signature Bespoke" className="w-[46%]" />
                      </div>
                    )}
                  </div>
                  <div data-leaf-shade aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/70 via-black/20 to-transparent opacity-0" />
                </div>
              )
            })}
            {/* The gutter of the spine */}
            <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 z-[40] h-full w-[6%] -translate-x-1/2 bg-gradient-to-r from-transparent via-black/25 to-transparent" />
            {/* The book's shadow on the table */}
            <div aria-hidden="true" className="pointer-events-none absolute -inset-x-[4%] -bottom-[6%] -z-10 h-[20%] rounded-[50%] bg-black/60 blur-2xl" />
          </div>
        </div>
      </div>
    </section>
  )
}
