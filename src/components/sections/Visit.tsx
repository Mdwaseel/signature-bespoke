import { lazy, Suspense, useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { closeCrestState } from '@/components/three/GoldCrest'
import { ShinyButton } from '@/components/ui/shiny-button'
import { SplitHeading } from '@/components/ui/split-heading'
import { house } from '@/lib/content'
import { ArrowUpRight } from 'lucide-react'

const GoldCrest = lazy(() => import('@/components/three/GoldCrest').then((m) => ({ default: m.GoldCrest })))

const fields: [string, string, string][] = [
  ['name', 'Your name', 'text'],
  ['email', 'Email', 'email'],
  ['phone', 'Phone or WhatsApp', 'tel'],
]

/**
 * The close of the page. The suit of the House stands in the dark on the
 * right; the gold crest turns beside it as the invitation rises beneath, and
 * can be taken hold of and spun. Below,
 * an appointment card: a stiff ivory card with the request written on it,
 * which leans toward the hand. Then the ways to reach the House, in plain
 * words, and the two addresses.
 */
export function Visit() {
  const ref = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      // The crest comes up out of the dark and makes a slow turn as the stage arrives.
      gsap.fromTo(closeCrestState, { opacity: 0, lift: -1.2, turn: -0.3 }, { opacity: 1, lift: 0, turn: 0.1, ease: 'none', immediateRender: true, scrollTrigger: { trigger: stage.current, start: 'top 75%', end: 'top 5%', scrub: 0.8 } })
      // While the stage is pinned, the crest rises and the heading comes up under it.
      gsap.timeline({ scrollTrigger: { trigger: stage.current, start: 'top top', end: '+=90%', pin: true, scrub: 0.6 }, defaults: { ease: 'none' } })
        .to(closeCrestState, { turn: 1, duration: 1 }, 0)
        .to('[data-crest-wrap]', { yPercent: -26, scale: 0.72, duration: 1 }, 0)
        .fromTo('[data-invite]', { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'power2.out' }, 0.3)
        .fromTo('[data-hint]', { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.8)
      gsap.to(closeCrestState, { opacity: 0, lift: 0.8, ease: 'none', scrollTrigger: { trigger: '[data-card-stage]', start: 'top 80%', end: 'top 30%', scrub: 0.8 } })
      gsap.fromTo('[data-bg]', { scale: 1.16, yPercent: -3 }, { scale: 1.06, yPercent: 3, ease: 'none', scrollTrigger: { trigger: stage.current, start: 'top bottom', end: 'bottom top', scrub: true } })

      // The card is laid on the table, then leans toward the hand.
      gsap.fromTo('[data-card-enter]', { rotateX: 26, y: 180, opacity: 0 }, { rotateX: 0, y: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '[data-card-stage]', start: 'top 95%', end: 'top 40%', scrub: 0.6 } })
      const card = ref.current!.querySelector<HTMLElement>('[data-card]')!
      const sheen = ref.current!.querySelector<HTMLElement>('[data-sheen]')!
      const rx = gsap.quickTo(card, 'rotateX', { duration: 0.8, ease: 'power3' })
      const ry = gsap.quickTo(card, 'rotateY', { duration: 0.8, ease: 'power3' })
      const sx = gsap.quickTo(sheen, 'xPercent', { duration: 0.8, ease: 'power3' })
      const so = gsap.quickTo(sheen, 'opacity', { duration: 0.6, ease: 'power3' })
      const onMove = (e: PointerEvent) => {
        const r = card.getBoundingClientRect()
        const px = ((e.clientX - r.left) / r.width) * 2 - 1
        const py = ((e.clientY - r.top) / r.height) * 2 - 1
        rx(-py * 4)
        ry(px * 6)
        sx(px * 30)
        so(0.5)
      }
      const onLeave = () => { rx(0); ry(0); so(0) }
      card.addEventListener('pointermove', onMove)
      card.addEventListener('pointerleave', onLeave)
      gsap.fromTo('[data-way]', { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '[data-ways]', start: 'top 92%', end: 'top 60%', scrub: 0.6 } })
      return () => { card.removeEventListener('pointermove', onMove); card.removeEventListener('pointerleave', onLeave) }
    },
    { scope: ref },
  )

  const inputClass = 'border-b border-green-950/25 bg-transparent py-2 text-[18px] not-italic text-green-950 outline-none transition-colors focus:border-gold-deep md:text-[19px]'
  const labelClass = 'flex flex-col gap-1.5 text-[15px] italic text-green-800/70'

  return (
    <section ref={ref} id="visit" className="relative overflow-hidden bg-green-950 text-ivory">
      <div className="grain absolute inset-0" />

      {/* The stage: the gold crest and the invitation share one screen */}
      <div ref={stage} className="relative h-screen w-full">
      {/* The suit of the House stands in the dark behind the stage; its black ground is lifted into the green by the blend. */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          data-bg
          src="/images/black-suit.jpg"
          alt=""
          aria-hidden="true"
          className="h-full w-full max-w-none object-cover object-[50%_50%] opacity-55 md:ml-[12%] md:w-[128%] md:opacity-100"
          style={{ mixBlendMode: 'lighten', WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 28%, #000 100%)', maskImage: 'linear-gradient(to right, transparent 0%, #000 28%, #000 100%)' }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-green-950/70 via-transparent to-green-950" />
        <div className="absolute inset-0 bg-gradient-to-r from-green-950/60 via-transparent to-transparent" />
      </div>
        <div data-crest-wrap className="absolute left-1/2 top-[44%] aspect-square w-[88vw] -translate-x-1/2 -translate-y-1/2 md:left-[32%] md:w-[58vmin]">
          <Suspense fallback={null}>
            <GoldCrest className="h-full w-full" state={closeCrestState} />
          </Suspense>
        </div>
        <div data-invite className="absolute inset-x-5 bottom-[7vh] flex flex-col gap-6 md:inset-x-10 md:bottom-[9vh] md:flex-row md:items-end md:justify-between">
          <SplitHeading className="display max-w-[12ch] text-[12vw] md:text-[6vw]" start="top 100%">
            Begin a conversation.
          </SplitHeading>
          <div className="flex flex-col gap-5 md:w-[30vw] md:pb-3">
            <p className="max-w-[36ch] text-[17px] leading-relaxed text-chalk md:text-[19px]">
              A private consultation, in Liverpool, on Savile Row, or wherever suits you. A member of the House responds personally.
            </p>
            <div>
              <ShinyButton href="#enquiry">Request an appointment</ShinyButton>
            </div>
          </div>
        </div>
        <p data-hint className="pointer-events-none absolute right-5 top-[12vh] hidden text-right text-[15px] italic text-chalk/70 opacity-0 md:right-10 md:top-[14vh] md:block md:text-[16px]">
          Take hold of the crest<br />and turn it.
        </p>
      </div>

      <div className="relative px-5 pb-10 pt-20 md:px-10 md:pt-28">
        {/* The appointment card */}
        <div data-card-stage className="mx-auto max-w-[960px]" style={{ perspective: '2000px' }}>
          <div data-card-enter style={{ transformStyle: 'preserve-3d' }}>
            <form
              id="enquiry"
              data-card
              className="relative scroll-mt-24 overflow-hidden bg-ivory px-6 py-10 text-green-950 shadow-[0_70px_120px_-40px_rgba(0,0,0,0.85)] md:px-16 md:py-14"
              action={`mailto:${house.email}`}
              method="post"
              encType="text/plain"
            >
              <div className="flex flex-col items-center text-center">
                <img src="/images/wordmark-gold.png" alt="Signature Bespoke" className="h-4 w-auto md:h-5" />
                <h3 className="display mt-8 text-[9vw] md:mt-10 md:text-[2.9vw]">Request an appointment</h3>
                <p className="mt-3 max-w-[42ch] text-[16px] leading-relaxed text-green-800 md:text-[18px]">
                  Tell the House what you are considering and where you would prefer to meet. A member of the House replies personally.
                </p>
              </div>
              <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-7 md:mt-12 md:grid-cols-2">
                {fields.map(([name, label, type]) => (
                  <label key={name} className={labelClass}>
                    {label}
                    <input name={name} type={type} className={inputClass} />
                  </label>
                ))}
                <label className={labelClass}>
                  What are you considering?
                  <select name="considering" className={inputClass}>
                    {['Business wardrobe', 'Wedding tailoring', 'Personal wardrobe', 'Black tie or occasion', 'Something else'].map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
                <label className={labelClass}>
                  Where would you prefer to meet?
                  <select name="where" className={inputClass}>
                    {['Liverpool House', 'Savile Row, London', 'Home or office', 'International', 'Not sure yet'].map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
                <label className={`${labelClass} md:col-span-2`}>
                  A line about the occasion
                  <textarea name="message" rows={2} className={`${inputClass} resize-none`} />
                </label>
              </div>
              <div className="mt-10 flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
                <ShinyButton href="#" onClick={(e) => { e.preventDefault(); (e.currentTarget.closest('form') as HTMLFormElement)?.requestSubmit() }}>
                  Send the request
                </ShinyButton>
                <p className="text-[15px] italic text-green-800/70 md:text-[16px]">By appointment only. Replies within a working day.</p>
              </div>
              <div data-sheen aria-hidden="true" className="pointer-events-none absolute -inset-y-10 -left-1/3 w-2/3 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0" />
            </form>
          </div>
        </div>

        {/* The ways to reach the House, in plain words */}
        <div data-ways className="mx-auto mt-20 grid max-w-[960px] grid-cols-1 gap-x-6 gap-y-8 md:mt-28 md:grid-cols-3">
          {[
            ['WhatsApp', '+44 7805 093836', house.whatsapp, true],
            ['Telephone', house.phone, house.phoneHref, false],
            ['Email', house.email, `mailto:${house.email}`, false],
          ].map(([l, v, h, ext]) => (
            <a key={l as string} data-way href={h as string} target={ext ? '_blank' : undefined} rel={ext ? 'noreferrer' : undefined} className="group">
              <span className="display block text-[7vw] leading-tight md:text-[1.8vw]">{l as string}</span>
              <span className="mt-1.5 inline-flex items-center gap-2 text-[17px] text-chalk transition-colors group-hover:text-gold-light md:text-[18px]">
                {v as string} <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={1.25} />
              </span>
            </a>
          ))}
          <div data-way className="md:col-span-1">
            <span className="display block text-[7vw] leading-tight md:text-[1.8vw]">Liverpool</span>
            <p className="mt-1.5 text-[17px] leading-snug text-chalk md:text-[18px]">{house.liverpool.line1}<br />{house.liverpool.line2}</p>
          </div>
          <div data-way className="md:col-span-1">
            <span className="display block text-[7vw] leading-tight md:text-[1.8vw]">Savile Row</span>
            <p className="mt-1.5 text-[17px] leading-snug text-chalk md:text-[18px]">{house.savileRow.line1}<br />{house.savileRow.line2}</p>
          </div>
          <p data-way className="max-w-[30ch] text-[16px] italic leading-relaxed text-chalk/80 md:text-[17px]">
            And at selected destinations across the UK and abroad, by arrangement.
          </p>
        </div>

        <footer className="mt-28 flex flex-col gap-10 md:mt-40 md:flex-row md:items-end md:justify-between">
          <div className="flex items-center gap-5">
            <img src="/images/crest.png" alt="" className="h-20 w-auto" />
            <img src="/images/wordmark-gold.png" alt="Signature Bespoke" className="h-5 w-auto md:h-6" />
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-3 text-[16px] text-chalk">
            {[
              ['Instagram', house.instagram],
              ['Facebook', house.facebook],
              ['LinkedIn', house.linkedin],
              ['signaturebespoke.uk', 'https://signaturebespoke.uk/'],
            ].map(([l, h]) => (
              <a key={l} href={h} target="_blank" rel="noreferrer" className="transition-colors hover:text-gold-light">{l}</a>
            ))}
          </div>
          <p className="text-[15px] italic text-chalk/60">Founded in Liverpool, 2013. All rights reserved.</p>
        </footer>
      </div>
    </section>
  )
}
