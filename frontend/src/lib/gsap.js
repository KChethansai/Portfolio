// Central GSAP registration — import once in main.jsx before any section code.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { Flip } from 'gsap/Flip'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, MorphSVGPlugin, useGSAP)

export { gsap, ScrollTrigger, SplitText, Flip, MorphSVGPlugin, useGSAP }
