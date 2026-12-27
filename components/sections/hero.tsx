import { ArrowDown } from 'lucide-react'
import type { CSSProperties } from 'react'
import { content } from '@/lib/content'
import { SplitHeadline } from '../split-headline'

export function Hero() {
  return (
    <section id="hero" data-section="hero" className="relative min-h-[100svh]" aria-label="Головна">
      <div className="sec-inner flex min-h-[100svh] flex-col justify-end px-6 pt-32 pb-16 md:px-12 md:pb-20">
        <p className="rise mb-6 flex items-center gap-3 text-sm font-light tracking-[0.1em] text-dim uppercase" style={{ '--d': 1.6 } as CSSProperties}>
          <span className="size-1.5 rounded-full bg-gold" aria-hidden="true" />
          {content.person.name}, {content.person.role}
        </p>

        <SplitHeadline
          as="h1"
          lines={content.hero.titleLines}
          className="max-w-[10ch] text-[clamp(2.6rem,9vw,9.5rem)] leading-[1.08] font-extralight tracking-[0.02em] text-foreground uppercase"
        />

        <div className="rise mt-12 flex items-center justify-between gap-6" style={{ '--d': 1.9 } as CSSProperties}>
          <a
            href="#cases"
            className="group inline-flex items-center gap-4 rounded-full border border-gold/50 py-3 pr-3 pl-6 text-sm font-light tracking-[0.1em] text-foreground uppercase transition-colors hover:border-gold hover:bg-gold/10"
          >
            {content.hero.cta}
            <span className="flex size-9 items-center justify-center rounded-full bg-gold text-background transition-transform group-hover:translate-y-0.5">
              <ArrowDown className="size-4" aria-hidden="true" />
            </span>
          </a>
          <span className="hidden items-center gap-3 text-xs font-light tracking-[0.1em] text-fog uppercase md:flex" aria-hidden="true">
            <span className="h-px w-16 bg-fog" />
            {content.hero.scrollHint}
          </span>
        </div>
      </div>
    </section>
  )
}
