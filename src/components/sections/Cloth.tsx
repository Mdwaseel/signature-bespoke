import { useRef } from 'react'
import { VelocityMarquee } from '@/components/ui/velocity-marquee'
import { LoopStrip } from '@/components/ui/loop-strip'
import { SplitHeading } from '@/components/ui/split-heading'
import { Scissors } from 'lucide-react'
import { useSettle } from '@/hooks/useSettle'

const words = ['Holland & Sherry', 'Savile Row', 'Full horsehair canvas', 'Shaped by hand', 'English worsteds', 'Expressive compositions', '24-carat gold cloth', 'Liverpool, 2013']

const bolts = [
  { src: '/images/fabric-autumn.webp', alt: 'Autumn suiting cloth', w: 'w-[72vw] md:w-[28vw]', h: 'aspect-[3/4]' },
  { src: '/images/check-shoulder.jpg', alt: 'A check shoulder, pinned at the House', w: 'w-[60vw] md:w-[22vw]', h: 'aspect-square' },
  { src: '/images/loom.webp', alt: 'Cloth being woven on a loom', w: 'w-[68vw] md:w-[24vw]', h: 'aspect-[4/5]' },
  { src: '/images/houndstooth-roll.jpg', alt: 'A roll of houndstooth cloth', w: 'w-[56vw] md:w-[20vw]', h: 'aspect-[4/5]' },
  { src: '/images/hands-stitching.jpg', alt: 'Hands of the House, stitching by hand', w: 'w-[72vw] md:w-[26vw]', h: 'aspect-[3/4]' },
  { src: '/images/crest-pin-check.jpg', alt: 'The crest of the House, pinned to a check lapel', w: 'w-[60vw] md:w-[22vw]', h: 'aspect-square' },
  { src: '/images/cloth-roll.jpg', alt: 'A roll of cloth at the House', w: 'w-[64vw] md:w-[24vw]', h: 'aspect-[4/5]' },
  { src: '/images/fabric-texture.jpg', alt: 'Suiting cloth texture', w: 'w-[56vw] md:w-[20vw]', h: 'aspect-[4/5]' },
]

/**
 * Cloth passes before you. The bolts run on an endless loop that the hand
 * can take and throw, and that rests under the pointer. Above them a line of
 * the House's vocabulary runs with the scroll.
 */
export function Cloth() {
  const ref = useRef<HTMLElement>(null)
  useSettle(ref)
  return (
    <section ref={ref} className="relative overflow-hidden bg-green-950 py-28 text-ivory md:py-40">
      <div className="grain absolute inset-0" />
      <div data-settle className="relative grid grid-cols-12 gap-x-6 gap-y-8 px-5 md:px-10">
        <SplitHeading className="display col-span-12 max-w-[18ch] text-[9vw] md:col-span-7 md:text-[3.6vw]">
          Rare fabrics are only the beginning. The craft lies in choosing with purpose.
        </SplitHeading>
        <p className="col-span-12 max-w-[42ch] self-end text-[17px] leading-relaxed text-chalk md:col-span-4 md:col-start-9 md:text-[19px]">
          Pricing is defined by cloth and composition, by lining, and by finishing details. What never changes is the standard: full horsehair canvas, shaped by hand, and handwork wherever handwork matters.
        </p>
      </div>
      <div data-settle className="relative mt-16 md:mt-20">
        <VelocityMarquee baseVelocity={1.6}>
          {words.map((w) => (
            <span key={w} className="flex items-center gap-10 pr-10 text-[26px] italic text-ivory/80 md:text-[2.4vw]">
              {w}
              <Scissors className="size-5 text-gold" strokeWidth={1} />
            </span>
          ))}
        </VelocityMarquee>
      </div>
      {/* The bolts pass in a loop that never ends. Take hold to throw it; it rests under the pointer. */}
      <div className="relative mt-12 md:mt-20">
        <LoopStrip speed={40}>
          {bolts.map((b, i) => (
            <figure key={b.src} className={`mr-5 shrink-0 md:mr-8 ${b.w} ${i % 2 ? 'mb-10 md:mb-20' : ''}`}>
              <div className={`overflow-hidden ${b.h}`}>
                <img src={b.src} alt={b.alt} loading="lazy" draggable={false} className="h-full w-full object-cover" />
              </div>
              <figcaption className="mt-3 whitespace-normal text-[15px] italic text-chalk/70">{b.alt}</figcaption>
            </figure>
          ))}
        </LoopStrip>
      </div>
    </section>
  )
}
