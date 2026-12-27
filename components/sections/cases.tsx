'use client'

import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react'
import { content } from '@/lib/content'
import { clamp, easeInOut, lerp, motion, scrollToY, smoothstep } from '@/lib/motion-store'
import { drawSculpture, kindIndex } from '@/lib/sculptures'
import { SplitHeadline } from '../split-headline'
import { CaseDialog } from './case-dialog'

const FAN_END = 0.14
const items = content.cases.items
const N = items.length
const KINDS = items.map((c) => kindIndex(c.sculpture))

export function Cases() {
  const wrapRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const lensRefs = useRef<(HTMLButtonElement | null)[]>([])
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([])
  const dialRef = useRef<HTMLDivElement>(null)
  const openTarget = useRef(0)
  const openIndex = useRef<number | null>(null)
  const drag = useRef({ active: false, startX: 0, startScroll: 0, moved: false })
  const [active, setActive] = useState(0)
  const [dialogIndex, setDialogIndex] = useState<number | null>(null)

  const scrollYForCase = useCallback((i: number) => {
    const el = wrapRef.current
    if (!el) return 0
    const top = el.getBoundingClientRect().top + window.scrollY
    const range = el.offsetHeight - window.innerHeight
    return top + (FAN_END + (1 - FAN_END) * (N > 1 ? i / (N - 1) : 0)) * range
  }, [])

  const openCase = useCallback((i: number) => {
    openIndex.current = i
    openTarget.current = 1
    motion.lenis?.stop()
    window.setTimeout(() => setDialogIndex(i), motion.reduced ? 0 : 520)
  }, [])

  const closeCase = useCallback(() => {
    setDialogIndex(null)
    openTarget.current = 0
    motion.lenis?.start()
    const i = openIndex.current
    window.setTimeout(() => {
      if (i !== null) lensRefs.current[i]?.focus({ preventScroll: true })
    }, 50)
  }, [])

  const onLensClick = (i: number) => {
    if (drag.current.moved) return
    if (Math.round(motion.cases.carousel) === i && motion.sections.cases.pin >= FAN_END * 0.8) openCase(i)
    else scrollToY(scrollYForCase(i))
  }

  useEffect(() => {
    const ctxs = canvasRefs.current.map((c) => c?.getContext('2d') ?? null)
    const sizes = canvasRefs.current.map(() => ({ w: 0, h: 0 }))
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const resize = () => {
      canvasRefs.current.forEach((c, i) => {
        if (!c) return
        const cw = c.offsetWidth
        const ch = c.offsetHeight
        c.width = Math.round(cw * dpr)
        c.height = Math.round(ch * dpr)
        sizes[i] = { w: cw, h: ch }
        ctxs[i]?.setTransform(dpr, 0, 0, dpr, 0, 0)
      })
    }
    resize()
    window.addEventListener('resize', resize)

    let fan = 0
    let car = 0
    let prevCar = 0
    let open = 0
    let lastActive = -1
    let last = performance.now()
    let raf = 0
    const mobile = motion.mobile || window.matchMedia('(max-width: 767px)').matches

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = motion.sections.cases
      const visible = s.enter > 0 && s.exit < 1
      const p = s.pin
      const fanT = smoothstep(0, FAN_END, p)
      const carT = clamp((p - FAN_END) / (1 - FAN_END)) * (N - 1)
      const k = motion.reduced ? 1 : 1 - Math.exp(-dt * 5)
      fan = lerp(fan, fanT, k)
      car = lerp(car, carT, k)
      const vel = (car - prevCar) / Math.max(dt, 0.001)
      prevCar = car
      motion.cases.carousel = car

      const step = motion.reduced ? 1 : dt / 0.9
      open = openTarget.current > open ? Math.min(1, open + step) : Math.max(0, open - step)
      motion.cases.open = open
      const openE = easeInOut(open)

      const a = Math.round(car)
      if (a !== lastActive) {
        lastActive = a
        setActive(a)
      }
      if (!visible) return

      const stage = stageRef.current
      const sw = stage?.offsetWidth ?? window.innerWidth
      const R = mobile ? sw * 0.95 : Math.min(sw * 0.62, 900)
      const t = motion.reduced ? 0 : now / 1000
      const tilt = clamp(vel * -1.2, -6, 6)

      lensRefs.current.forEach((el, j) => {
        if (!el) return
        const d = j - car
        const ad = Math.abs(d)
        const ang = d * (mobile ? 0.62 : 0.5)
        const ax = Math.sin(ang) * R
        const az = (Math.cos(ang) - 1) * R
        const ary = (-ang * 180) / Math.PI
        // Stacked state: transparent discs fanned in depth, each at its own angle.
        const sx = (j - (N - 1) / 2) * 14
        const sz = -j * 110
        const sry = -22 + j * 11
        const srx = 8 - j * 3
        const x = lerp(sx, ax, fan)
        const z = lerp(sz, az, fan)
        const ry = lerp(sry, ary, fan)
        const rx = lerp(srx, 0, fan)
        const isOpen = openIndex.current === j && open > 0
        const scale = lerp(0.82, 1 - Math.min(ad, 2) * 0.12, fan) * (isOpen ? 1 + openE * 2.6 : 1)
        const blur = mobile ? 0 : fan * Math.min(ad, 2.5) * 2.6
        const bright = (1 - Math.min(ad, 2) * 0.32 * fan) * (isOpen ? 1 + openE * 0.8 : 1)
        let opacity = lerp(1 - j * 0.14, clamp(1.35 - ad * 0.45), fan)
        if (open > 0 && !isOpen) opacity *= 1 - openE
        el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateZ(${(tilt * (1 - ad * 0.3)).toFixed(2)}deg) scale(${scale.toFixed(3)})`
        el.style.filter = `${blur > 0.15 ? `blur(${blur.toFixed(2)}px) ` : ''}brightness(${bright.toFixed(3)})`
        el.style.opacity = opacity.toFixed(3)
        el.style.zIndex = String(200 - Math.round(ad * 20))
        el.style.setProperty('--sheen', (ry * 2.2 + j * 14).toFixed(1))
        el.style.pointerEvents = opacity < 0.1 ? 'none' : 'auto'

        const ctx = ctxs[j]
        if (ctx && ad < 2.6) {
          drawSculpture(ctx, sizes[j].w, sizes[j].h, {
            offset: fan > 0.98 ? d : d * fan,
            kinds: KINDS,
            index: j,
            time: t + j * 3.1,
            intensity: (1 - Math.min(ad, 2) * 0.25) * (isOpen ? 1 - openE * 0.6 : 1),
          })
        }
      })

      if (dialRef.current) {
        dialRef.current.style.transform = `translate3d(${(-car * 160).toFixed(1)}px, 0, 0)`
      }
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  // Drag / swipe horizontally to turn the carousel. Vertical touch scrolling stays native.
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    drag.current = { active: true, startX: e.clientX, startScroll: window.scrollY, moved: false }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const dr = drag.current
    if (!dr.active) return
    const dx = e.clientX - dr.startX
    if (Math.abs(dx) > 6) dr.moved = true
    if (!dr.moved) return
    const per = scrollYForCase(1) - scrollYForCase(0)
    const width = stageRef.current?.offsetWidth ?? window.innerWidth
    const target = dr.startScroll - (dx / (width * 0.32)) * per
    motion.lenis?.scrollTo(target, { lerp: 0.12 })
  }
  const onPointerUp = () => {
    const dr = drag.current
    if (!dr.active) return
    dr.active = false
    if (dr.moved) {
      scrollToY(scrollYForCase(clamp(Math.round(motion.cases.carousel), 0, N - 1)))
      window.setTimeout(() => (drag.current.moved = false), 60)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = clamp(active + (e.key === 'ArrowRight' ? 1 : -1), 0, N - 1)
    scrollToY(scrollYForCase(next))
    lensRefs.current[next]?.focus({ preventScroll: true })
  }

  const current = items[active]

  return (
    <section
      ref={wrapRef}
      id="cases"
      data-section="cases"
      aria-labelledby="cases-title"
      className="relative"
      style={{ height: `${(N + 1.2) * 100}svh` }}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="sec-inner relative h-full">
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[300] flex items-start justify-between gap-6 px-6 pt-24 md:px-12 md:pt-28">
            <SplitHeadline
              id="cases-title"
              lines={[content.cases.title]}
              className="text-[clamp(2.2rem,6vw,5.5rem)] leading-[1.1] font-extralight tracking-[0.03em] uppercase"
            />
            <p className="rise hidden text-xs font-light tracking-[0.1em] text-dim uppercase md:block" style={{ '--d': 1.5 } as CSSProperties}>
              {content.cases.hint}
            </p>
          </div>

          <div
            ref={stageRef}
            role="group"
            aria-roledescription="карусель"
            aria-label={content.cases.title}
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={onPointerUp}
            className="absolute inset-0 cursor-grab select-none active:cursor-grabbing"
            style={{ perspective: '1600px', perspectiveOrigin: '50% 45%', touchAction: 'pan-y' }}
          >
            <div className="absolute top-[48%] left-1/2 h-0 w-0" style={{ transformStyle: 'preserve-3d' }}>
              {items.map((c, j) => (
                <button
                  key={c.id}
                  ref={(el) => {
                    lensRefs.current[j] = el
                  }}
                  type="button"
                  onClick={() => onLensClick(j)}
                  onFocus={() => {
                    if (Math.round(motion.cases.carousel) !== j) scrollToY(scrollYForCase(j))
                  }}
                  aria-label={`${c.tag}: ${c.title}. ${content.cases.openLabel}`}
                  aria-current={active === j ? 'true' : undefined}
                  className="lens-glass absolute top-0 left-0 h-[min(62svh,560px)] w-[min(64vw,340px)] overflow-hidden rounded-[999px] will-change-transform"
                  style={{ backdropFilter: 'blur(4px)' }}
                >
                  <canvas
                    ref={(el) => {
                      canvasRefs.current[j] = el
                    }}
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full"
                  />
                  <span className="absolute inset-x-0 bottom-10 text-center text-xs font-light tracking-[0.1em] text-dim uppercase" aria-hidden="true">
                    {c.tag}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-28 left-6 z-[300] flex items-end gap-5 md:bottom-32 md:left-12" aria-live="polite">
            <div className="overflow-hidden">
              <span key={`n-${active}`} className="font-display slide-in block text-[clamp(3rem,8vw,6rem)] leading-none font-extralight text-gold">
                {String(active + 1).padStart(2, '0')}
              </span>
            </div>
            <div className="flex flex-col gap-1 overflow-hidden pb-2">
              <span key={`t-${active}`} className="slide-in block text-base font-normal tracking-[0.07em] text-foreground uppercase">
                {current.tag}
              </span>
              <span key={`c-${active}`} className="slide-in block text-sm font-light text-dim" style={{ animationDelay: '80ms' }}>
                {current.title} · {current.client}
              </span>
            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-8 z-[300] h-14 overflow-hidden" aria-hidden="true">
            <div className="absolute top-0 left-1/2 h-full w-px bg-gold shadow-[0_0_10px_1px_var(--gold)]" />
            <div ref={dialRef} className="absolute top-3 left-1/2 h-8 will-change-transform">
              {Array.from({ length: (N - 1) * 8 + 1 }, (_, i) => {
                const major = i % 8 === 0
                return (
                  <span
                    key={i}
                    className={`absolute top-0 w-px ${major ? 'h-5 bg-foreground/70' : 'h-2.5 bg-fog'}`}
                    style={{ left: `${i * 20}px` }}
                  />
                )
              })}
              {items.map((c, j) => (
                <span
                  key={c.id}
                  className={`absolute top-6 -translate-x-1/2 text-[10px] font-light tracking-[0.1em] uppercase transition-colors ${j === active ? 'text-gold' : 'text-fog'}`}
                  style={{ left: `${j * 160}px` }}
                >
                  {c.tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {dialogIndex !== null && <CaseDialog item={items[dialogIndex]} kind={KINDS[dialogIndex]} onClose={closeCase} />}
    </section>
  )
}
