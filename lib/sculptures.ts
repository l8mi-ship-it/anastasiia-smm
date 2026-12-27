import type { SculptureKind } from './content'

export const STRANDS = 10
export const POINTS = 110
const TAU = Math.PI * 2

const KIND_INDEX: Record<SculptureKind, number> = { spiral: 0, crystal: 1, ribbon: 2, orbit: 3, nodes: 4 }
export const kindIndex = (k: SculptureKind) => KIND_INDEX[k]

const NODES: [number, number, number][] = [
  [0, 0.85, 0],
  [-0.7, 0.35, 0.2],
  [0.7, 0.4, -0.2],
  [-0.45, -0.35, -0.35],
  [0.5, -0.3, 0.35],
  [0, -0.9, 0],
  [0.05, 0.05, 0.6],
]
const EDGES: [number, number][] = [
  [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [1, 6], [2, 6], [6, 3], [6, 4],
]

type V = [number, number, number]

function crystal(t: number, si: number): V {
  const k = si % 6
  const r = 0.62 * (si >= 6 ? 0.7 : 1)
  const eq = (n: number): V => {
    const a = (n / 6) * TAU
    return [Math.cos(a) * r, 0, Math.sin(a) * r]
  }
  const pts: V[] = [[0, 1.15, 0], eq(k), [0, -1.15, 0], eq(k + 3), [0, 1.15, 0]]
  const u = t * 4
  const i = Math.min(3, Math.floor(u))
  const f = u - i
  const a = pts[i]
  const b = pts[i + 1]
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]
}

function nodesShape(t: number, si: number, time: number): V {
  const [ia, ib] = EDGES[si % EDGES.length]
  const bob = (n: number): V => {
    const p = NODES[n]
    return [p[0], p[1] + Math.sin(time * 0.8 + n * 1.7) * 0.05, p[2]]
  }
  const a = bob(ia)
  const b = bob(ib)
  const bend = Math.sin(t * Math.PI) * 0.12
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + bend, a[2] + (b[2] - a[2]) * t + bend]
}

export function shapePoint(kind: number, t: number, si: number, time: number): V {
  const s = si / STRANDS
  switch (kind) {
    case 0: {
      const a = t * 9 * Math.PI + s * TAU + time * 0.6
      const r = 0.18 + t * 0.62
      return [Math.cos(a) * r, (t - 0.5) * 2.1, Math.sin(a) * r]
    }
    case 1:
      return crystal(t, si)
    case 2: {
      const w = (s - 0.5) * 0.55
      const th = t * TAU + time * 0.5
      return [(t - 0.5) * 1.9, Math.sin(t * 3 * Math.PI + time) * 0.38 + w * Math.cos(th), w * Math.sin(th)]
    }
    case 3: {
      const a = t * TAU + time * (0.25 + s * 0.6)
      const r = 0.25 + 0.7 * s
      const tilt = s * Math.PI
      return [Math.cos(a) * r, Math.sin(a) * r * Math.cos(tilt), Math.sin(a) * r * Math.sin(tilt)]
    }
    default:
      return nodesShape(t, si, time)
  }
}

/** The untwisted state strands pass through while morphing between two sculptures. */
function lineState(t: number, si: number): V {
  return [((si + 0.5) / STRANDS - 0.5) * 1.3, (t - 0.5) * 2.1, 0]
}

export type DrawOptions = {
  /** Signed distance from this lens to the carousel center. Morphs toward the neighbouring shape. */
  offset: number
  kinds: number[]
  index: number
  time: number
  dissolve?: number
  intensity?: number
}

export function drawSculpture(ctx: CanvasRenderingContext2D, w: number, h: number, o: DrawOptions) {
  const { offset, kinds, index, time } = o
  const dissolve = o.dissolve ?? 0
  const intensity = o.intensity ?? 1
  ctx.clearRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'lighter'

  const self = kinds[index]
  const u = Math.min(1, Math.abs(offset))
  const otherIdx = offset > 0 ? index - 1 : index + 1
  const other = kinds[Math.max(0, Math.min(kinds.length - 1, otherIdx))]

  const rotY = time * 0.35 + offset * 1.2
  const cy = Math.cos(rotY)
  const sy = Math.sin(rotY)
  const rx = 0.28
  const cx = Math.cos(rx)
  const sx = Math.sin(rx)
  const size = Math.min(w, h * 0.62) * 0.4
  const camD = 3.2

  for (let si = 0; si < STRANDS; si++) {
    const alpha = (0.35 + 0.5 * ((si * 0.618) % 1)) * intensity * (1 - dissolve)
    ctx.strokeStyle = `rgba(217,183,122,${alpha.toFixed(3)})`
    ctx.lineWidth = 1
    ctx.beginPath()
    const pulseT = (time * 0.18 + si * 0.37) % 1
    let px = 0
    let py = 0
    for (let pi = 0; pi < POINTS; pi++) {
      const t = pi / (POINTS - 1)
      let p: V
      if (u < 0.001) p = shapePoint(self, t, si, time)
      else {
        const L = lineState(t, si)
        if (u < 0.5) {
          const a = shapePoint(self, t, si, time)
          const m = u * 2
          p = [a[0] + (L[0] - a[0]) * m, a[1] + (L[1] - a[1]) * m, a[2] + (L[2] - a[2]) * m]
        } else {
          const b = shapePoint(other, t, si, time)
          const m = (u - 0.5) * 2
          p = [L[0] + (b[0] - L[0]) * m, L[1] + (b[1] - L[1]) * m, L[2] + (b[2] - L[2]) * m]
        }
      }
      if (dissolve > 0) {
        const r = Math.sin(pi * 12.9898 + si * 78.233) * 43758.5453
        const j = r - Math.floor(r)
        const k = dissolve * (0.6 + j * 1.6)
        p = [p[0] * (1 + k), p[1] * (1 + k) - dissolve * j * 0.5, p[2] * (1 + k)]
      }
      const x1 = p[0] * cy + p[2] * sy
      const z1 = -p[0] * sy + p[2] * cy
      const y1 = p[1] * cx - z1 * sx
      const z2 = p[1] * sx + z1 * cx
      const persp = camD / (camD + z2)
      px = w / 2 + x1 * size * persp
      py = h / 2 - y1 * size * persp
      if (pi === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)

      if (dissolve > 0 && pi % 3 === 0) {
        ctx.fillStyle = `rgba(255,240,207,${(dissolve * (1 - dissolve) * 1.6).toFixed(3)})`
        ctx.fillRect(px, py, 1.4, 1.4)
      }
      if (Math.abs(t - pulseT) < 0.006 && dissolve < 0.5) {
        ctx.fillStyle = `rgba(255,240,207,${(0.85 * intensity).toFixed(3)})`
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3)
      }
    }
    ctx.stroke()
  }

  // Strategy nodes glow as points when the nodes shape is visible.
  const nodeW = (self === 4 ? 1 - u : 0) + (other === 4 ? Math.max(0, u - 0.5) * 2 : 0)
  if (nodeW > 0.02 && dissolve < 1) {
    ctx.fillStyle = `rgba(255,240,207,${(nodeW * intensity * (1 - dissolve)).toFixed(3)})`
    NODES.forEach((n, i) => {
      const p: V = [n[0], n[1] + Math.sin(time * 0.8 + i * 1.7) * 0.05, n[2]]
      const x1 = p[0] * cy + p[2] * sy
      const z1 = -p[0] * sy + p[2] * cy
      const y1 = p[1] * cx - z1 * sx
      const z2 = p[1] * sx + z1 * cx
      const persp = camD / (camD + z2)
      ctx.beginPath()
      ctx.arc(w / 2 + x1 * size * persp, h / 2 - y1 * size * persp, 2.4 * persp, 0, TAU)
      ctx.fill()
    })
  }
  ctx.globalCompositeOperation = 'source-over'
}
