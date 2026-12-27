'use client'

import { Plus } from 'lucide-react'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { content } from '@/lib/content'
import { motion } from '@/lib/motion-store'
import { SplitHeadline } from '../split-headline'

const W = 1000
const H = 80
const STEPS = 90

function wavePath(amp: number, freq: number, phase: number) {
  let d = ''
  for (let i = 0; i <= STEPS; i++) {
    const x = (i / STEPS) * W
    const u = i / STEPS
    const env = Math.sin(u * Math.PI)
    const y = H / 2 + (Math.sin(u * freq + phase) * 0.8 + Math.sin(u * freq * 2.3 - phase * 1.4) * 0.2) * amp * env * (H * 0.44)
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return d
}

/** A wave whose zero crossings sit exactly at each experience point. */
function timelinePath(amp: number, n: number) {
  let d = ''
  for (let i = 0; i <= STEPS; i++) {
    const u = i / STEPS
    const y = H / 2 + Math.sin((u * n - 0.5) * Math.PI) * amp * H * 0.36
    d += `${i === 0 ? 'M' : 'L'}${(u * W).toFixed(1)} ${y.toFixed(1)}`
  }
  return d
}

export function Tools() {
  const { tools } = content
  const [openId, setOpenId] = useState<string | null>(null)
  const hovered = useRef<number>(-1)
  const openIdx = useRef<number>(-1)
  const paths = useRef<(SVGPathElement | null)[]>([])
  const timeline = useRef<SVGPathElement>(null)

  openIdx.current = tools.items.findIndex((t) => t.id === openId)

  useEffect(() => {
    const amps = tools.items.map(() => 0.25)
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const s = motion.sections.tools
      if (s.enter <= 0 || s.exit >= 1) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = motion.reduced ? 0 : now / 1000
      tools.items.forEach((_, i) => {
        const target = hovered.current === i ? 1 : openIdx.current === i ? 0.75 : 0.22
        amps[i] += (target - amps[i]) * (1 - Math.exp(-dt * 5))
        paths.current[i]?.setAttribute('d', wavePath(amps[i] * s.enter, 14 + i * 5, t * (1.2 + i * 0.25) + i))
      })
      timeline.current?.setAttribute('d', timelinePath(s.enter * (0.8 + 0.2 * Math.sin(t * 0.8)), tools.experience.length))
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [tools.items])

  return (
    <section id="tools" data-section="tools" className="relative min-h-[100svh]" aria-labelledby="tools-title">
      <div className="sec-inner mx-auto flex max-w-7xl flex-col gap-14 px-6 py-28 md:px-12">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <SplitHeadline
            id="tools-title"
            lines={[tools.title]}
            className="text-[clamp(2.2rem,6vw,5.5rem)] leading-[1.1] font-extralight tracking-[0.03em] uppercase"
          />
          <p className="rise max-w-xs text-sm leading-relaxed font-light text-dim" style={{ '--d': 1.4 } as CSSProperties}>
            {tools.hint}
          </p>
        </div>

        <ul className="flex flex-col">
          {tools.items.map((item, i) => {
            const open = openId === item.id
            return (
              <li
                key={item.id}
                className="rise border-t border-fog/60 last:border-b"
                style={{ '--d': 1 + i * 0.22 } as CSSProperties}
              >
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`tool-${item.id}`}
                  onClick={() => setOpenId(open ? null : item.id)}
                  onPointerEnter={() => (hovered.current = i)}
                  onPointerLeave={() => (hovered.current = -1)}
                  onFocus={() => (hovered.current = i)}
                  onBlur={() => (hovered.current = -1)}
                  className="group grid w-full grid-cols-[7.5rem_1fr_auto] items-center gap-4 py-5 text-left md:grid-cols-[14rem_1fr_auto] md:gap-8"
                >
                  <span
                    className={`text-sm font-light tracking-[0.1em] uppercase transition-colors md:text-base ${open ? 'text-gold' : 'text-foreground group-hover:text-gold'}`}
                  >
                    {item.label}
                  </span>
                  <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-12 w-full md:h-16" aria-hidden="true">
                    <line x1="0" y1={H / 2} x2={W} y2={H / 2} stroke="var(--fog)" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.5" />
                    <path
                      ref={(el) => {
                        paths.current[i] = el
                      }}
                      fill="none"
                      stroke="var(--gold)"
                      strokeWidth="1.25"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                  <Plus
                    className={`size-5 text-dim transition-transform duration-500 ${open ? 'rotate-45 text-gold' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id={`tool-${item.id}`}
                  role="region"
                  aria-label={item.label}
                  className={`grid transition-[grid-template-rows] duration-500 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                >
                  <div className="overflow-hidden">
                    <p className="max-w-2xl pb-6 whitespace-pre-line text-pretty text-base leading-relaxed font-light text-foreground/85 md:ml-[16rem]">
                      {item.description}
                    </p>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>

        <div className="rise flex flex-col gap-6 pt-6" style={{ '--d': 2 } as CSSProperties}>
          <h3 className="text-sm font-light tracking-[0.1em] text-dim uppercase">{tools.experienceTitle}</h3>
          <div className="relative hidden h-20 md:block" aria-hidden="true">
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              <path ref={timeline} fill="none" stroke="var(--gold)" strokeOpacity="0.55" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            </svg>
            {tools.experience.map((_, i) => (
              <span
                key={i}
                className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-core shadow-[0_0_14px_3px_var(--gold)]"
                style={{ left: `${((i + 0.5) / tools.experience.length) * 100}%` }}
              />
            ))}
          </div>
          <ol
            className="grid gap-6 md:grid-cols-[repeat(var(--n),minmax(0,1fr))] md:gap-4"
            style={{ '--n': tools.experience.length } as CSSProperties}
          >
            {tools.experience.map((e, i) => (
              <li key={i} className="flex gap-4 md:flex-col md:items-center md:text-center">
                <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-gold shadow-[0_0_12px_2px_var(--gold)] md:hidden" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-light tracking-[0.1em] text-gold uppercase lining-nums">{e.period}</span>
                  <span className="text-base font-normal text-foreground">{e.role}</span>
                  <span className="text-sm font-light text-dim">{e.place}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
