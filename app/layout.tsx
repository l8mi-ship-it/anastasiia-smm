import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Forum, Ysabeau } from 'next/font/google'
import { content } from '@/lib/content'
import './globals.css'

const forum = Forum({
  subsets: ['latin', 'cyrillic', 'cyrillic-ext'],
  weight: '400',
  variable: '--font-forum',
  display: 'swap',
})

const ysabeau = Ysabeau({
  subsets: ['latin', 'cyrillic', 'cyrillic-ext'],
  variable: '--font-ysabeau',
  display: 'swap',
})

export const metadata: Metadata = {
  title: content.meta.title,
  description: content.meta.description,
  generator: 'v0.app',
  icons: {
    icon: [{ url: `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/icon.svg`, type: 'image/svg+xml' }],
    apple: `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/apple-icon.png`,
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#050505',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="uk" className={`${forum.variable} ${ysabeau.variable} bg-background`}>
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
