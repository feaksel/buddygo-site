import './style.css'
import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { createWorld } from './gl/world.js'

gsap.registerPlugin(ScrollTrigger)

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
document.documentElement.classList.toggle('reduced', prefersReduced)

/* ------------------------------------------------------------------
   3D world
------------------------------------------------------------------ */
let world = null
const canvas = document.getElementById('scene')
try {
  world = createWorld(canvas, { reduced: prefersReduced })
} catch (err) {
  console.warn('[buddygo] WebGL unavailable, falling back to CSS-only page.', err)
  canvas.style.display = 'none'
  document.body.classList.add('no-webgl')
}

/* ------------------------------------------------------------------
   smooth scroll
------------------------------------------------------------------ */
const lenis = new Lenis({
  duration: prefersReduced ? 0.01 : 1.15,
  smoothWheel: !prefersReduced,
  smoothTouch: false,
  wheelMultiplier: 1,
  touchMultiplier: 1.6,
})

lenis.on('scroll', ScrollTrigger.update)
gsap.ticker.add((time) => lenis.raf(time * 1000))
gsap.ticker.lagSmoothing(0)

/* ------------------------------------------------------------------
   scroll progress → camera walk
------------------------------------------------------------------ */
if (world) {
  ScrollTrigger.create({
    trigger: document.body,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => world.setProgress(self.progress),
  })

  window.addEventListener(
    'pointermove',
    (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2
      const y = (e.clientY / window.innerHeight - 0.5) * 2
      world.setMouse(x, y)
    },
    { passive: true }
  )

  window.addEventListener('resize', () => world.resize())
}

/* ------------------------------------------------------------------
   text reveals
------------------------------------------------------------------ */
const revealItems = gsap.utils.toArray('.reveal')

if (!prefersReduced) {
  revealItems.forEach((el) => {
    gsap.to(el, {
      opacity: 1,
      y: 0,
      duration: 1.15,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 88%',
        once: true,
      },
    })
  })

  // hero items stagger in on load
  const heroItems = gsap.utils.toArray('#hero .reveal')
  gsap.set(heroItems, { y: 34 })
  gsap.to(heroItems, {
    opacity: 1,
    y: 0,
    duration: 1.4,
    ease: 'power3.out',
    stagger: 0.12,
    delay: 0.25,
  })

  // cards get a slight depth stagger
  gsap.utils.toArray('.cards .card').forEach((card, i) => {
    gsap.set(card, { y: 26 })
    gsap.to(card, {
      opacity: 1,
      y: 0,
      duration: 1,
      ease: 'power3.out',
      delay: (i % 3) * 0.06,
      scrollTrigger: { trigger: card, start: 'top 90%', once: true },
    })
  })
} else {
  gsap.set(revealItems, { opacity: 1, y: 0 })
}

/* ------------------------------------------------------------------
   topbar state
------------------------------------------------------------------ */
const topbar = document.querySelector('.topbar')
ScrollTrigger.create({
  trigger: '#hero',
  start: 'bottom 60',
  onEnter: () => topbar.classList.add('is-scrolled'),
  onLeaveBack: () => topbar.classList.remove('is-scrolled'),
})

/* ------------------------------------------------------------------
   mobile sticky CTA
------------------------------------------------------------------ */
const mobileCta = document.querySelector('.mobile-cta')
if (mobileCta) {
  ScrollTrigger.create({
    trigger: '#hero',
    start: 'bottom 80%',
    onEnter: () => mobileCta.classList.add('is-on'),
    onLeaveBack: () => mobileCta.classList.remove('is-on'),
  })
  mobileCta.addEventListener('click', (e) => {
    e.preventDefault()
    lenis.scrollTo('#app', { duration: 1.6 })
  })
}

/* ------------------------------------------------------------------
   dot navigation
------------------------------------------------------------------ */
const dots = [...document.querySelectorAll('.dots button')]
const sections = dots
  .map((d) => document.getElementById(d.dataset.goto))
  .filter(Boolean)

function setActive(id) {
  dots.forEach((d) => d.classList.toggle('is-active', d.dataset.goto === id))
}

sections.forEach((sec) => {
  ScrollTrigger.create({
    trigger: sec,
    start: 'top center',
    end: 'bottom center',
    onEnter: () => setActive(sec.id),
    onEnterBack: () => setActive(sec.id),
  })
})

dots.forEach((dot) => {
  dot.addEventListener('click', () => {
    const target = document.getElementById(dot.dataset.goto)
    if (!target) return
    lenis.scrollTo(target, { offset: 0, duration: 1.6 })
  })
})

/* ------------------------------------------------------------------
   anchors through lenis
------------------------------------------------------------------ */
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href').slice(1)
    const target = document.getElementById(id)
    if (!target) return
    e.preventDefault()
    lenis.scrollTo(target, { duration: 1.6 })
  })
})

/* ------------------------------------------------------------------
   custom cursor
------------------------------------------------------------------ */
const cursor = document.querySelector('.cursor')
if (cursor && window.matchMedia('(pointer: fine)').matches) {
  const moveX = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3.out' })
  const moveY = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3.out' })

  window.addEventListener(
    'pointermove',
    (e) => {
      moveX(e.clientX - 13)
      moveY(e.clientY - 13)
    },
    { passive: true }
  )

  document.querySelectorAll('[data-cursor], a, button').forEach((el) => {
    el.addEventListener('pointerenter', () => cursor.classList.add('is-hot'))
    el.addEventListener('pointerleave', () => cursor.classList.remove('is-hot'))
  })
} else if (cursor) {
  cursor.style.display = 'none'
}

/* ------------------------------------------------------------------
   misc
------------------------------------------------------------------ */
const yearEl = document.getElementById('year')
if (yearEl) yearEl.textContent = new Date().getFullYear()

// pause the render loop when the tab is hidden (saves battery)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    document.body.classList.add('is-paused')
  } else {
    document.body.classList.remove('is-paused')
  }
})

// expose a tiny debug hook for QA
window.__buddygo = { world, lenis, ScrollTrigger, gsap }
