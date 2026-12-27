import { content } from '@/lib/content'

export function ContactDot({ visible }: { visible: boolean }) {
  return (
    <a
      href="#contacts"
      aria-label={content.contacts.floating}
      className={`group fixed right-6 bottom-6 z-40 flex items-center gap-3 rounded-full border border-gold/40 bg-background/70 py-2 pr-2 pl-4 backdrop-blur-md transition-[opacity,transform,border-color] duration-700 hover:border-gold md:right-10 md:bottom-10 ${visible ? 'opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}
    >
      <span className="max-w-0 overflow-hidden text-xs font-light tracking-[0.1em] whitespace-nowrap text-foreground uppercase transition-[max-width] duration-500 group-hover:max-w-56 group-focus-visible:max-w-56">
        {content.contacts.floating}
      </span>
      <span className="relative flex size-9 items-center justify-center" aria-hidden="true">
        <span className="signal-pulse absolute size-3 rounded-full bg-gold" />
        <span className="size-3 rounded-full bg-core shadow-[0_0_14px_3px_var(--gold)]" />
      </span>
    </a>
  )
}
