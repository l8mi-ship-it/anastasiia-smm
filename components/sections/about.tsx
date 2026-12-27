import Image from 'next/image'
import type { CSSProperties } from 'react'
import { content } from '@/lib/content'
import { SplitHeadline } from '../split-headline'

export function About() {
  const { about } = content
  return (
    <section id="about" data-section="about" className="relative min-h-[100svh]" aria-labelledby="about-title">
      <div className="sec-inner mx-auto grid min-h-[100svh] max-w-7xl items-center gap-14 px-6 py-28 md:grid-cols-[1fr_1.1fr] md:gap-20 md:px-12">
        <div
          className="relative mx-auto aspect-square w-[min(78vw,440px)]"
          style={{ '--draw': 'clamp(0, calc((var(--enter) - 0.15) * 1.6), 1)' } as CSSProperties}
        >
          <svg viewBox="0 0 100 100" className="absolute -inset-[9%] h-[118%] w-[118%] -rotate-90" aria-hidden="true">
            <circle cx="50" cy="50" r="49" fill="none" stroke="var(--fog)" strokeWidth="0.15" />
            <circle
              cx="50"
              cy="50"
              r="49"
              fill="none"
              stroke="var(--gold)"
              strokeWidth="0.35"
              pathLength={1}
              strokeDasharray="1"
              style={{ strokeDashoffset: 'calc(1 - var(--draw))' }}
            />
          </svg>
          <div className="rise relative size-full overflow-hidden rounded-full" style={{ '--d': 1.2 } as CSSProperties}>
            <Image
              src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}${about.photo || '/placeholder.svg'}`}
              alt={about.photoAlt}
              fill
              sizes="(max-width: 768px) 78vw, 440px"
              className="object-cover"
              style={{ transform: 'scale(calc(1.18 - var(--enter) * 0.18))' }}
            />
            <div className="lens-glass absolute inset-0 rounded-full" aria-hidden="true" />
            <div
              className="absolute inset-0 rounded-full"
              aria-hidden="true"
              style={{
                background:
                  'radial-gradient(circle at 32% 26%, color-mix(in srgb, var(--core) 22%, transparent), transparent 34%), radial-gradient(circle at 50% 50%, transparent 58%, color-mix(in srgb, var(--background) 70%, transparent) 100%)',
              }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-10">
          <SplitHeadline
            id="about-title"
            lines={[about.title]}
            className="text-[clamp(2.2rem,6vw,5.5rem)] leading-[1.1] font-extralight tracking-[0.03em] uppercase"
          />
          <div className="flex max-w-xl flex-col gap-4">
            {about.lines.map((line, i) => (
              <p
                key={i}
                className="rise text-pretty text-lg leading-relaxed font-light text-foreground/90 md:text-xl"
                style={{ '--d': 1.2 + i * 0.35 } as CSSProperties}
              >
                {line}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
