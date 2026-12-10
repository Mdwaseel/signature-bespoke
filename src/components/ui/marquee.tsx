import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Infinite marquee. Children are duplicated so the loop is seamless. */
export function Marquee({
  children,
  className,
  duration = 40,
  reverse = false,
  fade = true,
}: {
  children: ReactNode
  className?: string
  duration?: number
  reverse?: boolean
  fade?: boolean
}) {
  return (
    <div className={cn('marquee relative w-full overflow-hidden', fade && 'mask-fade-x', className)}>
      <div
        className={cn('marquee-track flex w-max items-center', reverse && 'marquee-reverse')}
        style={{ ['--duration' as string]: `${duration}s` }}
      >
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden="true">{children}</div>
      </div>
    </div>
  )
}
