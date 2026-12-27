import { content } from '@/lib/content'

export function SiteHeader({ visible }: { visible: boolean }) {
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 flex items-center justify-between px-6 py-5 transition-[opacity,transform] duration-1000 ease-out md:px-12 ${visible ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-4 opacity-0'}`}
    >
      <a href="#hero" className="flex items-center gap-3 text-sm font-light tracking-[0.1em] uppercase">
        <span className="size-2 rounded-full bg-gold shadow-[0_0_10px_2px_var(--gold)]" aria-hidden="true" />
        {content.person.name}
      </a>
      <nav aria-label="Основна навігація">
        <ul className="flex items-center gap-5 md:gap-9">
          {content.nav.map((n) => (
            <li key={n.id} className={n.id === 'about' || n.id === 'tools' ? 'hidden md:block' : ''}>
              <a href={`#${n.id}`} className="text-xs font-light tracking-[0.1em] text-dim uppercase transition-colors hover:text-foreground">
                {n.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
