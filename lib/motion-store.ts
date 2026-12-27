import type Lenis from 'lenis'

export const SECTION_IDS = ['hero', 'about', 'tools', 'cases', 'process', 'contacts'] as const
export type SectionId = (typeof SECTION_IDS)[number]

type SectionState = { enter: number; exit: number; pin: number }

/** Mutable per-frame state shared between the DOM loop and the WebGL world. Never stored in React state. */
export const motion = {
  time: 0,
  vw: 1,
  vh: 1,
  scrollY: 0,
  velocity: 0,
  /** 0..5 continuous index across SECTION_IDS, blends near section boundaries. */
  sectionFloat: 0,
  sections: Object.fromEntries(SECTION_IDS.map((id) => [id, { enter: 0, exit: 0, pin: 0 }])) as Record<
    SectionId,
    SectionState
  >,
  intro: 0,
  pointer: { x: -9999, y: -9999, nx: 0, ny: 0, down: 0, has: false },
  cases: { carousel: 0, open: 0 },
  chaos: 1,
  reduced: false,
  mobile: false,
  lenis: null as Lenis | null,
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  if (motion.lenis) motion.lenis.scrollTo(el, { duration: motion.reduced ? 0 : 1.8, immediate: motion.reduced })
  else el.scrollIntoView({ behavior: motion.reduced ? 'auto' : 'smooth' })
}

export function scrollToY(y: number, immediate = false) {
  if (motion.lenis) motion.lenis.scrollTo(y, { duration: 1.4, immediate: immediate || motion.reduced })
  else window.scrollTo({ top: y })
}
