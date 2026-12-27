'use client'

import { X } from 'lucide-react'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { type CaseItem, content } from '@/lib/content'
import { easeOut, motion } from '@/lib/motion-store'
import { drawSculpture } from '@/lib/sculptures'

type Props = { item: CaseItem; kind: number; onClose: () => void }

export function CaseDialog({ item, kind, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [shown, setShown] = useState(false)
  const labels = content.cases.labels
  const hasVideo = Boolean(item.video)

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true))
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && dialogRef.current) {
        const f = dialogRef.current.querySelectorAll<HTMLElement>('button, a, video[controls], [tabindex]:not([tabindex="-1"])')
        if (!f.length) return
        const first = f[0]
        const lastEl = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          lastEl.focus()
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  // The lens sculpture dissolves into the 9:16 frame (or keeps living when no video is set yet).
  useEffect(() => {
    const c = canvasRef.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const w = c.offsetWidth
    const h = c.offsetHeight
    c.width = w * dpr
    c.height = h * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const start = performance.now()
    let raf = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const e = (now - start) / 1000
      const dissolve = hasVideo ? Math.min(1, easeOut(Math.max(0, e - 0.25) / 1.3)) : 0
      drawSculpture(ctx, w, h, {
        offset: 0,
        kinds: [kind],
        index: 0,
        time: motion.reduced ? 0 : now / 1000,
        dissolve: motion.reduced && hasVideo ? 1 : dissolve,
        intensity: 1.1,
      })
      if (dissolve >= 1) cancelAnimationFrame(raf)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [kind, hasVideo])

  const blocks = [
    { label: labels.task, text: item.task },
    { label: labels.done, text: item.done },
    { label: labels.result, text: item.result },
  ]

  // Rendered into <body> so the fixed site header can't sit on top of the close button.
  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-dialog-title"
      data-lenis-prevent
      className={`fixed inset-0 z-[60] overflow-y-auto bg-background/95 backdrop-blur-md transition-opacity duration-500 ${shown ? 'opacity-100' : 'opacity-0'}`}
    >
      <div className="mx-auto grid min-h-full max-w-6xl items-center gap-10 px-6 py-24 md:grid-cols-[auto_1fr] md:gap-20 md:px-12">
        <div
          className={`relative mx-auto aspect-[9/16] h-[min(72svh,680px)] overflow-hidden rounded-[28px] bg-panel transition-[transform,opacity] duration-700 ease-out ${shown ? 'scale-100 opacity-100' : 'scale-110 opacity-0'}`}
          style={{ boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--foreground) 14%, transparent)' }}
        >
          {hasVideo ? (
            <video
              src={item.video}
              className="absolute inset-0 h-full w-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              controls
            />
          ) : (
            <span className="absolute inset-x-0 bottom-6 text-center text-xs font-light tracking-[0.1em] text-dim uppercase">
              {labels.videoPlaceholder}
            </span>
          )}
          <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
        </div>

        <div className="flex flex-col gap-10">
          <div className="flex flex-col gap-3">
            <span className="text-xs font-light tracking-[0.1em] text-gold uppercase">
              {item.tag} · {item.client}
            </span>
            <h3 id="case-dialog-title" className="text-balance text-[clamp(2rem,5vw,4rem)] leading-[1.1] font-extralight tracking-[0.02em] uppercase">
              {item.title}
            </h3>
          </div>
          <dl className="flex flex-col gap-8">
            {blocks.map((b, i) => (
              <div
                key={b.label}
                className={`flex flex-col gap-2 border-t border-fog/60 pt-5 transition-[transform,opacity] duration-700 ease-out ${shown ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}
                style={{ transitionDelay: `${200 + i * 110}ms` } as CSSProperties}
              >
                <dt className="text-xs font-light tracking-[0.1em] text-dim uppercase">{b.label}</dt>
                <dd className="text-pretty text-lg leading-relaxed font-light text-foreground/90">{b.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        className="fixed top-6 right-6 flex items-center gap-3 rounded-full border border-fog bg-background/60 py-2.5 pr-3 pl-5 text-xs font-light tracking-[0.1em] text-foreground uppercase transition-colors hover:border-gold"
      >
        {labels.close}
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>,
    document.body,
  )
}
