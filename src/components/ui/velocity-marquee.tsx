import { useRef, type ReactNode } from 'react'
import { motion, useAnimationFrame, useMotionValue, useScroll, useSpring, useTransform, useVelocity, wrap } from 'motion/react'
import { cn } from '@/lib/utils'

/**
 * A marquee driven by Motion. It drifts on its own, speeds up with the scroll
 * velocity and reverses direction when the page scrolls back up.
 */
export function VelocityMarquee({
  children,
  baseVelocity = 2,
  className,
  copies = 4,
}: {
  children: ReactNode
  baseVelocity?: number
  className?: string
  copies?: number
}) {
  const baseX = useMotionValue(0)
  const { scrollY } = useScroll()
  const scrollVelocity = useVelocity(scrollY)
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 400 })
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 5], { clamp: false })
  const skew = useTransform(smoothVelocity, [-1500, 0, 1500], [-6, 0, 6])
  const direction = useRef(1)
  const x = useTransform(baseX, (v) => `${wrap(-100 / copies, 0, v)}%`)

  useAnimationFrame((_, delta) => {
    let move = direction.current * baseVelocity * (delta / 1000)
    const vf = velocityFactor.get()
    if (vf < 0) direction.current = -1
    else if (vf > 0) direction.current = 1
    move += direction.current * move * Math.abs(vf)
    baseX.set(baseX.get() + move)
  })

  return (
    <div className={cn('overflow-hidden whitespace-nowrap', className)}>
      <motion.div className="flex w-max" style={{ x, skewX: skew }}>
        {Array.from({ length: copies }).map((_, i) => (
          <div key={i} className="flex shrink-0 items-center" aria-hidden={i > 0 ? 'true' : undefined}>
            {children}
          </div>
        ))}
      </motion.div>
    </div>
  )
}
