import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { cn } from '@/lib/utils'

/** Image that drifts slower than the page, inside a clipped frame. */
export function ParallaxImage({
  src,
  alt,
  className,
  imgClassName,
  speed = 0.18,
  scale = 1.25,
}: {
  src: string
  alt: string
  className?: string
  imgClassName?: string
  speed?: number
  scale?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const img = ref.current?.querySelector('img')
      if (!img) return
      gsap.set(img, { scale })
      gsap.fromTo(
        img,
        { yPercent: -speed * 100 },
        { yPercent: speed * 100, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true } },
      )
    },
    { scope: ref },
  )
  return (
    <div ref={ref} className={cn('relative overflow-hidden', className)}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={cn('h-full w-full object-cover will-change-transform', imgClassName)}
      />
    </div>
  )
}
