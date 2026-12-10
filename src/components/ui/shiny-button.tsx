import { forwardRef, useRef, type ComponentPropsWithoutRef, type MouseEvent } from 'react'
import { gsap } from '@/lib/gsap'
import { cn } from '@/lib/utils'

type Props = ComponentPropsWithoutRef<'a'> & { variant?: 'gold' | 'ghost' | 'ink'; magnetic?: boolean }

/** Shiny, magnetic call to action. A sweep of light runs across the surface; the button leans toward the cursor. */
export const ShinyButton = forwardRef<HTMLAnchorElement, Props>(function ShinyButton(
  { className, children, variant = 'gold', magnetic = true, ...props },
  ref,
) {
  const inner = useRef<HTMLSpanElement>(null)
  const onMove = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!magnetic || !inner.current) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - (r.left + r.width / 2)
    const y = e.clientY - (r.top + r.height / 2)
    gsap.to(inner.current, { x: x * 0.18, y: y * 0.28, duration: 0.6, ease: 'power3.out' })
  }
  const onLeave = () => {
    if (inner.current) gsap.to(inner.current, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)' })
  }
  return (
    <a
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={cn(
        'group relative inline-flex items-center justify-center overflow-hidden rounded-full px-7 py-3.5 text-[17px] leading-none transition-colors duration-500',
        variant === 'gold' && 'bg-gold text-green-950 hover:bg-gold-light',
        variant === 'ghost' && 'border border-ivory/25 text-ivory hover:border-gold/70',
        variant === 'ink' && 'bg-green-950 text-ivory hover:bg-green-800',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-[1200ms] ease-[var(--ease-expo)] group-hover:translate-x-full',
          variant !== 'gold' && 'via-gold/25',
        )}
      />
      <span ref={inner} className="relative inline-flex items-center gap-2.5 will-change-transform">
        {children}
      </span>
    </a>
  )
})
