import { useEffect, useState } from 'react'
import { useLenis } from '@/hooks/useLenis'
import { ScrollTrigger } from '@/lib/gsap'
import { ShearsScene } from '@/components/three/ShearsScene'
import { Preloader } from '@/components/sections/Preloader'
import { Nav } from '@/components/sections/Nav'
import { Hero } from '@/components/sections/Hero'
import { Manifesto } from '@/components/sections/Manifesto'
import { Chronicle } from '@/components/sections/Chronicle'
import { Commissions } from '@/components/sections/Commissions'
import { Atelier } from '@/components/sections/Atelier'
import { Cloth } from '@/components/sections/Cloth'
import { Investment } from '@/components/sections/Investment'
import { House } from '@/components/sections/House'
import { Visit } from '@/components/sections/Visit'
import { VersionToggle } from '@/components/ui/version-toggle'

// `?shot=<scrollY>` is a review aid: skips the preloader and jumps to a scroll position.
const shot = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('shot') : null

export default function App() {
  const [ready, setReady] = useState(shot !== null)
  const [intro, setIntro] = useState(shot === null)
  useLenis(ready && shot === null)

  useEffect(() => {
    if (shot === null) return
    const t = setTimeout(() => {
      ScrollTrigger.refresh()
      window.scrollTo(0, Number(shot))
      ScrollTrigger.update()
    }, 1500)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('lenis-stopped', !ready)
    if (ready) { ScrollTrigger.sort(); ScrollTrigger.refresh() }
  }, [ready])

  useEffect(() => {
    // Images and fonts change layout as they land; keep pin distances honest.
    const onLoad = () => { ScrollTrigger.sort(); ScrollTrigger.refresh() }
    window.addEventListener('load', onLoad)
    document.fonts?.ready.then(onLoad)
    return () => window.removeEventListener('load', onLoad)
  }, [])

  return (
    <>
      {intro && <Preloader onReveal={() => setReady(true)} onDone={() => setIntro(false)} />}
      <Nav ready={ready} />
      <VersionToggle />
      <ShearsScene />
      <main>
        <Hero ready={ready} />
        <Manifesto />
        <Chronicle />
        <Commissions />
        <Atelier />
        <Cloth />
        <Investment />
        <House />
        <Visit />
      </main>
    </>
  )
}
