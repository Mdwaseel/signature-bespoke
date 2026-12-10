import { motion, useScroll, useSpring } from 'motion/react'

/** A single gold thread along the top edge that lengthens as the page is read. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 })
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-px origin-left bg-gold"
      style={{ scaleX }}
    />
  )
}
