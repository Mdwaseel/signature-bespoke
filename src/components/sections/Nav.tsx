import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { getLenis } from '@/hooks/useLenis'
import { house } from '@/lib/content'
import { MessageCircle } from 'lucide-react'

const links = [
  ['Commissions', 'commissions'],
  ['Story', 'story'],
  ['Atelier', 'atelier'],
  ['Investment', 'investment'],
  ['The House', 'house'],
] as const

function go(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  const lenis = getLenis()
  if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) })
  else gsap.to(window, { scrollTo: target, duration: 1.4, ease: 'power3.inOut' })
}

/**
 * The header. At the top of the page it is a quiet full-width bar. Once the
 * page is scrolled it draws together into a small notch of glass at the top
 * centre, the way a phone's island does: crest, links and the invitation,
 * sprung into the smaller shape and back again. In the notch the links stay
 * folded away until the pointer rests on it, or a finger taps it anywhere,
 * when it opens to show them. The link for the section in view, and any link under
 * the pointer, turns gold.
 */
export function Nav({ ready }: { ready: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [notch, setNotch] = useState(false)
  // The notch keeps its links folded away until the pointer rests on it, or a finger taps it.
  const [open, setOpen] = useState(false)
  const showLinks = !notch || open

  // A tap outside the open notch closes it, as does scrolling on.
  useEffect(() => {
    if (!open || !notch) return
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onScroll = () => setOpen(false)
    window.addEventListener('pointerdown', away, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', away)
      window.removeEventListener('scroll', onScroll)
    }
  }, [open, notch])

  useGSAP(
    () => {
      if (!ready) return
      links.forEach(([, id]) => {
        ScrollTrigger.create({
          trigger: `#${id}`,
          start: 'top 50%',
          end: 'bottom 50%',
          onToggle: (self) => {
            if (self.isActive) setActiveId(id)
            else setActiveId((cur) => (cur === id ? null : cur))
          },
        })
      })
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => setNotch(self.scroll() > window.innerHeight * 0.5) })
    },
    { dependencies: [ready] },
  )

  const spring = { type: 'spring', stiffness: 260, damping: 30, mass: 0.9 } as const

  return (
    <motion.header
      ref={ref}
      layout
      transition={spring}
      initial={{ y: -24, opacity: 0 }}
      animate={ready ? { y: 0, opacity: 1 } : { y: -24, opacity: 0 }}
      onPointerEnter={(e) => { if (e.pointerType !== 'touch') setOpen(true) }}
      onPointerLeave={() => setOpen(false)}
      // A finger anywhere on the closed notch opens it; the WhatsApp button still goes through once it is open.
      onClickCapture={(e) => {
        if (notch && !open) { e.preventDefault(); e.stopPropagation(); setOpen(true) }
      }}
      className={
        notch
          ? 'glass fixed inset-x-0 top-2.5 z-40 mx-auto flex w-fit max-w-[calc(100vw-16px)] items-center gap-2.5 rounded-full py-1.5 pl-2.5 pr-1.5 text-white md:top-4 md:gap-6 md:py-2 md:pl-4 md:pr-2'
          : 'fixed inset-x-0 top-0 z-40 flex w-full items-center justify-between px-5 py-5 mix-blend-difference md:px-10'
      }
    >
      <motion.a
        layout="position"
        transition={spring}
        href="#top"
        onClick={(e) => { e.preventDefault(); go('top') }}
        aria-label="Signature Bespoke, home"
        className="flex shrink-0 items-center gap-3"
      >
        <img src="/images/crest.png" alt="" className={notch ? 'h-6 w-auto md:h-8' : 'h-10 w-auto md:h-12'} style={{ filter: 'brightness(0) invert(1)' }} />
        {!notch && <span className="hidden text-[12px] uppercase tracking-[0.32em] text-white sm:block md:text-[13px]">Signature Bespoke</span>}
      </motion.a>

      {/* The links: in the bar on wide screens only; in the notch, only once it is opened */}
      <AnimatePresence initial={false}>
        {showLinks && (
          <motion.nav
            key="links"
            layout="position"
            transition={spring}
            initial={{ opacity: 0, x: notch ? -8 : 0 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: notch ? -8 : 0, transition: { duration: 0.15 } }}
            className={`items-center ${notch ? 'flex gap-2.5 text-[11.5px] md:gap-5 md:text-[15px]' : 'hidden gap-8 text-[17px] md:flex'}`}
          >
            {links.map(([label, id]) => (
              <button
                key={id}
                type="button"
                onClick={() => { go(id); setOpen(false) }}
                className={`whitespace-nowrap py-1 italic transition-colors duration-300 hover:text-gold-light ${activeId === id ? 'text-gold-light' : 'text-white/85'}`}
              >
                {label}
              </button>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>

      <motion.a
        layout="position"
        transition={spring}
        href={house.whatsapp}
        target="_blank"
        rel="noreferrer"
        aria-label="Speak to the House on WhatsApp"
        className={
          notch
            ? 'flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-white px-2 py-2 text-[14px] text-black transition-colors hover:bg-gold-light md:px-4 md:py-1.5 md:text-[15px]'
            : 'flex items-center gap-2 whitespace-nowrap rounded-full border border-white/50 px-4 py-2 text-[15px] text-white transition-colors hover:bg-white hover:text-black md:px-5 md:text-[16px]'
        }
      >
        <MessageCircle className={notch ? 'size-4 md:hidden' : 'hidden'} strokeWidth={1.5} />
        <span className={notch ? 'hidden md:inline' : ''}>Speak to the House</span>
      </motion.a>
    </motion.header>
  )
}
