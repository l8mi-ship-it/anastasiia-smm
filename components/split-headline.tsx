import type { CSSProperties, ElementType } from 'react'

function rand(n: number) {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

type Props = {
  lines: string[]
  as?: ElementType
  className?: string
  lineClassName?: string
  id?: string
}

/** Headline whose letters assemble from scattered particles as the section's --enter goes 0 → 1. */
export function SplitHeadline({ lines, as: Tag = 'h2', className, lineClassName, id }: Props) {
  let k = 0
  return (
    <Tag id={id} className={className} aria-label={lines.join(' ')}>
      {lines.map((line, li) => (
        <span key={li} className={`block ${lineClassName ?? ''}`} aria-hidden="true">
          {line.split(' ').map((word, wi) => (
            <span key={wi} className="inline-block whitespace-nowrap">
              {Array.from(word).map((ch) => {
                const i = k++
                const style = {
                  '--dx': ((rand(i) - 0.5) * 260).toFixed(1),
                  '--dy': ((rand(i + 91) - 0.5) * 180 + 40).toFixed(1),
                  '--dl': (rand(i + 37) * 0.32).toFixed(3),
                } as CSSProperties
                return (
                  <span key={i} className="char" style={style}>
                    {ch}
                  </span>
                )
              })}
              {wi < line.split(' ').length - 1 && <span className="inline-block">&nbsp;</span>}
            </span>
          ))}
        </span>
      ))}
    </Tag>
  )
}
