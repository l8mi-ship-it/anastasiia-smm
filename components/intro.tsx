'use client'

import { useEffect, useRef, useState } from 'react'
import { content } from '@/lib/content'
import { clamp, easeOut, motion } from '@/lib/motion-store'

type Props = { onCatch: (fast: boolean) => void }

const HOLD_SECONDS = 0.85
const BURST_SECONDS = 0.45

export function Intro({ onCatch }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dotRef = useRef<HTMLButtonElement>(null)
  const ringRef = useRef<SVGCircleElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
  const holding = useRef(false)
  const caught = useRef(false)
  const [leaving, setLeaving] = useState(false)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const dotEl = dotRef.current
    if (!canvas || !dotEl) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    dotEl.focus({ preventScroll: true })

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mobile = window.matchMedia('(max-width: 767px)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    let w = 0
    let h = 0
    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const N = mobile ? 380 : 900
    const noise = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() }))

    let dx = w / 2
    let dy = h * 0.56
    let hold = 0
    let burst = -1
    let wander = Math.random() * 10
    let raf = 0
    let last = performance.now()

    const finish = () => {
      if (caught.current) return
      caught.current = true
      setLeaving(true)
      onCatch(false)
      window.setTimeout(() => setGone(true), 900)
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      wander += dt

      // The signal drifts near the cursor, never exactly under it.
      let tx = w / 2
      let ty = h * 0.56
      if (motion.pointer.has) {
        const r = 46 + Math.sin(wander * 0.9) * 14
        tx = motion.pointer.x + Math.cos(wander * 0.7) * r
        ty = motion.pointer.y + Math.sin(wander * 1.1) * r
      } else if (!reduced) {
        tx += Math.cos(wander * 0.5) * 40
        ty += Math.sin(wander * 0.8) * 24
      }
      const follow = holding.current ? 0.015 : 0.045
      dx += (tx - dx) * follow
      dy += (ty - dy) * follow

      if (burst < 0) {
        hold = clamp(hold + (holding.current ? dt / (reduced ? 0.3 : HOLD_SECONDS) : -dt * 1.6))
        if (hold >= 1) burst = 0
      } else {
        burst = Math.min(1, burst + dt / BURST_SECONDS)
        if (burst >= 1) finish()
      }

      dotEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) translate(-50%, -50%) scale(${1 + hold * 0.35 + (burst > 0 ? burst * 2.5 : 0)})`
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(1 - hold)
      if (flashRef.current) {
        const b = burst > 0 ? Math.sin(burst * Math.PI) : 0
        flashRef.current.style.opacity = String(b)
        flashRef.current.style.background = `radial-gradient(circle at ${dx}px ${dy}px, rgba(255,240,207,0.9), rgba(217,183,122,0.25) 18%, transparent 55%)`
      }

      ctx.clearRect(0, 0, w, h)
      const pull = burst >= 0 ? easeOut(burst) : Math.pow(hold, 1.6) * 0.55
      for (let i = 0; i < N; i++) {
        const p = noise[i]
        const bx = p.x * w
        const by = p.y * h
        const x = bx + (dx - bx) * pull
        const y = by + (dy - by) * pull
        const flicker = reduced ? 0.35 : Math.random()
        const a = (0.08 + flicker * 0.32) * (1 - pull * 0.6)
        ctx.fillStyle = pull > 0.4 && p.s > 0.6 ? `rgba(217,183,122,${a})` : `rgba(141,134,122,${a})`
        const sz = 0.8 + p.s * 1.4
        ctx.fillRect(x, y, sz, sz)
      }
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [onCatch])

  const skip = () => {
    if (caught.current) return
    caught.current = true
    setLeaving(true)
    onCatch(true)
    window.setTimeout(() => setGone(true), 900)
  }

  if (gone) return null

  const start = () => {
    holding.current = true
  }
  const stop = () => {
    holding.current = false
  }

  return (
    <div
      className={`fixed inset-0 z-50 select-none bg-background transition-opacity duration-700 ease-out ${leaving ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      style={{ touchAction: 'none' }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0" />
      <div ref={flashRef} aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0" />

      <div className="pointer-events-none absolute inset-x-0 top-[22%] flex flex-col items-center gap-5 px-6 text-center">
        <p className="font-display text-balance text-2xl font-extralight uppercase tracking-[0.1em] text-foreground md:text-4xl">
          {content.intro.title}
        </p>
        <p className="text-sm font-light tracking-[0.1em] text-dim uppercase">{content.intro.hint}</p>
      </div>

      <button
        ref={dotRef}
        type="button"
        aria-label={`${content.intro.hint}. ${content.intro.holdHint}`}
        className="absolute top-0 left-0 flex size-20 items-center justify-center rounded-full outline-none will-change-transform focus-visible:ring-1 focus-visible:ring-gold"
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault()
            start()
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') stop()
        }}
        onBlur={stop}
      >
        <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="none" stroke="var(--fog)" strokeWidth="1" />
          <circle
            ref={ringRef}
            cx="40"
            cy="40"
            r="30"
            fill="none"
            stroke="var(--gold)"
            strokeWidth="1.5"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset="1"
          />
        </svg>
        <span className="signal-pulse absolute size-3 rounded-full bg-gold" aria-hidden="true" />
        <span className="relative size-3 rounded-full bg-core shadow-[0_0_18px_4px_var(--gold)]" aria-hidden="true" />
      </button>

      <p className="pointer-events-none absolute inset-x-0 bottom-24 text-center text-xs font-light tracking-[0.1em] text-fog uppercase">
        {content.intro.holdHint}
      </p>

      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={skip}
        className="absolute right-6 bottom-6 rounded-full border border-fog px-5 py-2.5 text-xs font-light tracking-[0.1em] text-dim uppercase transition-colors hover:border-gold hover:text-foreground"
      >
        {content.intro.skip}
      </button>
    </div>
  )
}
