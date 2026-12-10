import type { RefObject } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'

/**
 * Softens the handoff between sections: as a section arrives, everything
 * marked data-settle inside it drifts up into place a little behind the
 * section edge, so the boundary reads as a settling rather than a hard cut.
 * Only for sections that are not pinned and hold no pinned children.
 */
export function useSettle(ref: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const items = gsap.utils.toArray<HTMLElement>('[data-settle]')
      if (!items.length) return
      gsap.fromTo(
        items,
        { y: 90, opacity: 0.6 },
        { y: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'top 35%', scrub: 0.4 } },
      )
    },
    { scope: ref },
  )
}
