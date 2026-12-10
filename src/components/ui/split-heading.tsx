import { useRef, type ElementType, type ReactNode } from 'react'
import { gsap, SplitText, useGSAP } from '@/lib/gsap'
import { cn } from '@/lib/utils'

/**
 * A heading split into lines with GSAP SplitText. Each line rises out of a
 * mask as the heading enters the viewport, and the split re-runs on resize so
 * line breaks stay honest.
 */
export function SplitHeading({
  children,
  as: Tag = 'h2',
  className,
  start = 'top 85%',
  delay = 0,
  stagger = 0.09,
  scrub = false,
}: {
  children: ReactNode
  as?: ElementType
  className?: string
  start?: string
  delay?: number
  stagger?: number
  /** When true the reveal follows the scroll instead of playing once. */
  scrub?: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      const el = ref.current
      if (!el) return
      const split = SplitText.create(el, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'split-line',
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 110,
            rotate: 1.2,
            duration: 1.4,
            delay,
            stagger,
            ease: 'expo.out',
            scrollTrigger: scrub
              ? { trigger: el, start: 'top 90%', end: 'top 45%', scrub: 0.6 }
              : { trigger: el, start, once: true },
          }),
      })
      return () => split.revert()
    },
    { scope: ref },
  )
  return (
    <Tag ref={ref} className={cn(className)}>
      {children}
    </Tag>
  )
}
