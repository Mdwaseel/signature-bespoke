import { useRef, type MouseEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** A card whose border and surface glow follow the cursor. */
export function SpotlightCard({
  children,
  className,
  color = 'rgba(201,162,76,0.22)',
}: {
  children: ReactNode
  className?: string
  color?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--sx', `${e.clientX - r.left}px`)
    el.style.setProperty('--sy', `${e.clientY - r.top}px`)
  }
  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      className={cn('group relative overflow-hidden rounded-[4px] border border-ivory/10 bg-green-900/60', className)}
      style={{ ['--sx' as string]: '50%', ['--sy' as string]: '50%' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100"
        style={{ background: `radial-gradient(420px circle at var(--sx) var(--sy), ${color}, transparent 60%)` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[4px] opacity-0 transition-opacity duration-700 group-hover:opacity-100"
        style={{
          padding: 1,
          background: `radial-gradient(300px circle at var(--sx) var(--sy), rgba(232,204,132,0.9), transparent 60%)`,
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        }}
      />
      <div className="relative">{children}</div>
    </div>
  )
}
