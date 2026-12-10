import { useRef, type ReactNode } from 'react'
import { gsap, Draggable, useGSAP } from '@/lib/gsap'
import { cn } from '@/lib/utils'

/**
 * An endless strip. The children are laid twice and the track slides on
 * without end; the hand can take it and throw it either way, inertia carries
 * it, and it rests while the pointer is over it. Nothing is skewed or scaled.
 */
export function LoopStrip({ children, speed = 36, className }: { children: ReactNode; speed?: number; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const t = track.current!
      const w = wrap.current!
      let x = 0
      let hand = false
      let drift = 1
      let target = 1
      const half = () => t.scrollWidth / 2
      const place = () => gsap.set(t, { x: gsap.utils.wrap(-half(), 0, x) })
      const tick = (_time: number, dt: number) => {
        drift += (target - drift) * Math.min(1, dt / 220)
        if (!hand) x -= speed * drift * (dt / 1000)
        place()
      }
      gsap.ticker.add(tick)
      // The hand on the strip: a proxy carries the drag so the wrap can keep the track endless.
      const proxy = document.createElement('div')
      const [drag] = Draggable.create(proxy, {
        type: 'x',
        trigger: t,
        inertia: true,
        dragResistance: 0.05,
        throwResistance: 1800,
        onPress() { hand = true },
        onDrag() { x += this.deltaX },
        onThrowUpdate() { x += this.deltaX },
        onRelease() { hand = true },
        onThrowComplete() { hand = false },
      })
      const rest = () => { target = 0 }
      const go = () => { target = 1 }
      w.addEventListener('pointerenter', rest)
      w.addEventListener('pointerleave', go)
      return () => {
        gsap.ticker.remove(tick)
        drag.kill()
        w.removeEventListener('pointerenter', rest)
        w.removeEventListener('pointerleave', go)
      }
    },
    { scope: wrap },
  )

  return (
    <div ref={wrap} className={cn('overflow-hidden', className)} style={{ cursor: 'grab', touchAction: 'pan-y' }}>
      <div ref={track} className="flex w-max select-none">
        {[0, 1].map((i) => (
          <div key={i} className="flex shrink-0 items-start" aria-hidden={i ? 'true' : undefined}>
            {children}
          </div>
        ))}
      </div>
    </div>
  )
}
