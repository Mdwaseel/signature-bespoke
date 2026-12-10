import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Draggable } from 'gsap/Draggable'
import { InertiaPlugin } from 'gsap/InertiaPlugin'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { SplitText } from 'gsap/SplitText'
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin'
import { Observer } from 'gsap/Observer'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin, ScrollToPlugin, SplitText, ScrambleTextPlugin, Observer, useGSAP)
gsap.defaults({ ease: 'power3.out', duration: 1 })

export { gsap, ScrollTrigger, Draggable, SplitText, Observer, useGSAP }
