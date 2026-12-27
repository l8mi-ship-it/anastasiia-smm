'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useState } from 'react'
import { motion } from '@/lib/motion-store'
import { ContactDot } from './contact-dot'
import { Intro } from './intro'
import { ScrollDriver } from './scroll-driver'
import { About } from './sections/about'
import { Cases } from './sections/cases'
import { Contacts } from './sections/contacts'
import { Hero } from './sections/hero'
import { Process } from './sections/process'
import { Tools } from './sections/tools'
import { SiteHeader } from './site-header'

const World = dynamic(() => import('./world/world').then((m) => m.World), { ssr: false })

export function Experience() {
  const [entered, setEntered] = useState(false)
  const [showDot, setShowDot] = useState(false)

  const onCatch = useCallback((fast: boolean) => {
    setEntered(true)
    const start = performance.now()
    const dur = motion.reduced || fast ? 600 : 2200
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur)
      motion.intro = t
      if (t < 1) requestAnimationFrame(tick)
      else motion.lenis?.start()
    }
    requestAnimationFrame(tick)
  }, [])

  useEffect(() => {
    if (!entered) return
    const onScroll = () => setShowDot(window.scrollY > window.innerHeight * 0.6)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [entered])

  return (
    <>
      <World />
      <ScrollDriver />
      {!entered && <a href="#main" className="sr-only">{'Перейти до вмісту'}</a>}
      <Intro onCatch={onCatch} />
      <SiteHeader visible={entered} />
      <main id="main" className="relative z-10" aria-hidden={!entered ? true : undefined}>
        <Hero />
        <About />
        <Tools />
        <Cases />
        <Process />
        <Contacts />
      </main>
      <ContactDot visible={entered && showDot} />
    </>
  )
}
