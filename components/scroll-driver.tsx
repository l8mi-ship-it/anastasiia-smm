'use client'

import Lenis from 'lenis'
import { useEffect } from 'react'
import { SECTION_IDS, clamp, motion } from '@/lib/motion-store'

/** Smooth inertial scroll plus the per-frame loop that writes --enter / --exit on every section. */
export function ScrollDriver() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    motion.reduced = reduced
    motion.mobile = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches

    const lenis = new Lenis({
      lerp: reduced ? 1 : 0.075,
      smoothWheel: !reduced,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.1,
    })
    motion.lenis = lenis
    if (motion.intro < 1) lenis.stop()

    const onMove = (e: PointerEvent) => {
      motion.pointer.x = e.clientX
      motion.pointer.y = e.clientY
      motion.pointer.nx = (e.clientX / window.innerWidth) * 2 - 1
      motion.pointer.ny = -((e.clientY / window.innerHeight) * 2 - 1)
      motion.pointer.has = true
    }
    const onDown = (e: PointerEvent) => {
      onMove(e)
      motion.pointer.down++
    }
    const onAnchor = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null
      if (!a) return
      const id = a.getAttribute('href')!.slice(1)
      const el = id && document.getElementById(id)
      if (!el) return
      e.preventDefault()
      lenis.scrollTo(el, { duration: reduced ? 0 : 1.8, immediate: reduced })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    document.addEventListener('click', onAnchor)

    let els: (HTMLElement | null)[] = []
    const collect = () => {
      els = SECTION_IDS.map((id) => document.querySelector<HTMLElement>(`[data-section="${id}"]`))
    }
    collect()

    let raf = 0
    const loop = (time: number) => {
      raf = requestAnimationFrame(loop)
      lenis.raf(time)
      const vh = window.innerHeight
      motion.vh = vh
      motion.vw = window.innerWidth
      motion.time = time / 1000
      motion.scrollY = lenis.scroll
      motion.velocity = lenis.velocity

      if (els.some((e) => !e)) collect()
      let sf = 0
      els.forEach((el, i) => {
        if (!el) return
        const r = el.getBoundingClientRect()
        let enter = clamp((vh - r.top) / (vh * 0.65))
        let exit = clamp((vh * 0.6 - r.bottom) / (vh * 0.6))
        const pin = clamp(-r.top / Math.max(1, r.height - vh))
        if (i === 0) enter = Math.min(enter, motion.intro)
        if (reduced) {
          enter = i === 0 ? (motion.intro > 0 ? 1 : 0) : 1
          exit = 0
        }
        const st = motion.sections[SECTION_IDS[i]]
        st.enter = enter
        st.exit = exit
        st.pin = pin
        el.style.setProperty('--enter', enter.toFixed(4))
        el.style.setProperty('--exit', exit.toFixed(4))
        // World blends to the next section while that section rises from 90% to 20% of the viewport.
        if (i > 0) sf += clamp((vh * 0.9 - r.top) / (vh * 0.7))
      })
      motion.sectionFloat = sf
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      document.removeEventListener('click', onAnchor)
      lenis.destroy()
      motion.lenis = null
    }
  }, [])

  return null
}
