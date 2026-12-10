import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { cn } from '@/lib/utils'

/** Scroll-scrubbed word reveal: each word brightens as it passes through the viewport. */
export function TextReveal({
  text,
  className,
  start = 'top 80%',
  end = 'bottom 55%',
  as: Tag = 'p',
}: {
  text: string
  className?: string
  start?: string
  end?: string
  as?: 'p' | 'h2' | 'h3' | 'div'
}) {
  const ref = useRef<HTMLElement>(null)
  const words = text.split(' ')

  useGSAP(
    () => {
      const el = ref.current
      if (!el) return
      gsap.fromTo(
        el.querySelectorAll<HTMLElement>('[data-word]'),
        { opacity: 0.12, filter: 'blur(2px)' },
        {
          opacity: 1,
          filter: 'blur(0px)',
          stagger: 0.08,
          ease: 'none',
          scrollTrigger: { trigger: el, start, end, scrub: 0.6 },
        },
      )
    },
    { scope: ref },
  )

  return (
    // @ts-expect-error dynamic tag
    <Tag ref={ref} className={cn('flex flex-wrap', className)}>
      {words.map((w, i) => (
        <span key={i} data-word className="mr-[0.28em] inline-block will-change-[opacity,filter]">
          {w}
        </span>
      ))}
    </Tag>
  )
}
