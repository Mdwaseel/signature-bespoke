import { useRef, type ReactNode } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { cn } from '@/lib/utils'

/**
 * Masked line reveal. Each child line slides up from behind a mask when the
 * block enters the viewport. Pass lines as separate children.
 */
export function SplitLines({
  lines,
  className,
  lineClassName,
  delay = 0,
  once = true,
  stagger = 0.09,
  start = 'top 85%',
  immediate = false,
}: {
  lines: ReactNode[]
  className?: string
  lineClassName?: string
  delay?: number
  once?: boolean
  stagger?: number
  start?: string
  immediate?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const el = ref.current
      if (!el) return
      const targets = el.querySelectorAll('[data-line]')
      gsap.set(targets, { yPercent: 110, rotate: 2, transformOrigin: '0 100%' })
      const tween = gsap.to(targets, {
        yPercent: 0,
        rotate: 0,
        duration: 1.4,
        delay,
        stagger,
        ease: 'expo.out',
        paused: !immediate,
      })
      if (!immediate) {
        ScrollTriggerPlay(el, tween, start, once)
      }
    },
    { scope: ref, dependencies: [immediate] },
  )
  return (
    <div ref={ref} className={cn('flex flex-col', className)}>
      {lines.map((l, i) => (
        <span key={i} className="line-mask pb-[0.08em]">
          <span data-line className={cn('block will-change-transform', lineClassName)}>
            {l}
          </span>
        </span>
      ))}
    </div>
  )
}

function ScrollTriggerPlay(el: Element, tween: gsap.core.Tween, start: string, once: boolean) {
  gsap.timeline({
    scrollTrigger: {
      trigger: el,
      start,
      once,
      onEnter: () => tween.play(),
      onLeaveBack: once ? undefined : () => tween.reverse(),
    },
  })
}
