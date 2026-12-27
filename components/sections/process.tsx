import type { CSSProperties } from 'react'
import { content } from '@/lib/content'
import { SplitHeadline } from '../split-headline'

/** Cards rise one by one at different heights and speeds; their depth offset is driven by --enter. */
const LIFT = [0, 7, 2.5, 9]

export function Process() {
  const { process } = content
  return (
    <section id="process" data-section="process" className="relative min-h-[100svh]" aria-labelledby="process-title">
      <div className="sec-inner mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-center gap-16 px-6 py-28 md:px-12">
        <SplitHeadline
          id="process-title"
          lines={[process.title]}
          className="text-[clamp(2.2rem,6vw,5.5rem)] leading-[1.1] font-extralight tracking-[0.03em] uppercase"
        />
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:items-start">
          {process.steps.map((s, i) => (
            <li
              key={s.label}
              className="rise relative flex flex-col gap-6 rounded-[28px] border border-fog/60 bg-panel/60 p-7 backdrop-blur-sm"
              style={{ '--d': 1 + i * 0.3, marginTop: `${LIFT[i % LIFT.length]}rem` } as CSSProperties}
            >
              <span className="flex size-10 items-center justify-center rounded-full border border-gold/60" aria-hidden="true">
                <span className="size-2 rounded-full bg-gold shadow-[0_0_10px_2px_var(--gold)]" />
              </span>
              <h3 className="text-xl font-light tracking-[0.07em] uppercase">{s.label}</h3>
              <p className="text-pretty text-base leading-relaxed font-light text-dim">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
