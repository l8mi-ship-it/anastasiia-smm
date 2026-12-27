import { ArrowUpRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import { content } from '@/lib/content'
import { SplitHeadline } from '../split-headline'

export function Contacts() {
  const { contacts } = content
  return (
    <section id="contacts" data-section="contacts" className="relative min-h-[100svh]" aria-labelledby="contacts-title">
      <div className="sec-inner mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-between gap-16 px-6 pt-32 pb-10 md:px-12">
        <div className="flex flex-col gap-8">
          <SplitHeadline
            id="contacts-title"
            lines={[contacts.title]}
            className="max-w-[12ch] text-[clamp(2.6rem,8vw,8rem)] leading-[1.08] font-extralight tracking-[0.02em] uppercase"
          />
          <p className="rise max-w-md text-pretty text-lg leading-relaxed font-light text-dim" style={{ '--d': 1.5 } as CSSProperties}>
            {contacts.text}
          </p>
        </div>

        <ul className="flex flex-col">
          {contacts.links.map((l, i) => (
            <li key={l.label} className="rise border-t border-fog/60 last:border-b" style={{ '--d': 1.4 + i * 0.25 } as CSSProperties}>
              <a
                href={l.href}
                target={l.href.startsWith('http') ? '_blank' : undefined}
                rel={l.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                className="group flex items-center justify-between gap-6 py-6"
              >
                <span className="text-sm font-light tracking-[0.1em] text-dim uppercase">{l.label}</span>
                <span className="flex min-w-0 items-center gap-2 text-base break-all font-light text-foreground md:gap-4 transition-colors group-hover:text-gold md:text-3xl">
                  {l.handle}
                  <ArrowUpRight className="size-5 shrink-0 transition-transform md:size-6 group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </a>
            </li>
          ))}
        </ul>

        <footer className="flex items-center justify-between text-xs font-light tracking-[0.1em] text-fog uppercase">
          <span>{contacts.footer}</span>
          <span>{content.person.role}</span>
        </footer>
      </div>
    </section>
  )
}
