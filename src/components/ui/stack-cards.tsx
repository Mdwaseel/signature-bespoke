import { useRef, type ReactNode } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { cn } from '@/lib/utils'

/**
 * Scroll stacking cards. Each card sticks to the top of the viewport while the
 * next one slides over it; the card underneath scales down and dims, so the
 * pile reads like a stack of cloth books.
 */
export function StackCards({ items, className }: { items: ReactNode[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const cards = gsap.utils.toArray<HTMLElement>('[data-stack-card]')
      cards.forEach((card, i) => {
        if (i === cards.length - 1) return
        const next = cards[i + 1]
        gsap.to(card.querySelector('[data-stack-inner]'), {
          scale: 0.92,
          yPercent: -3,
          filter: 'brightness(0.55)',
          ease: 'none',
          scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true },
        })
      })
    },
    { scope: ref },
  )
  return (
    <div ref={ref} className={cn('relative', className)}>
      {items.map((item, i) => (
        <div key={i} data-stack-card className="sticky top-0 h-screen" style={{ zIndex: i + 1 }}>
          <div data-stack-inner className="h-full w-full origin-top will-change-transform">
            {item}
          </div>
        </div>
      ))}
    </div>
  )
}
