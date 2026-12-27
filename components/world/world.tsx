'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { clamp, easeInOut, lerp, motion, smoothstep } from '@/lib/motion-store'
import {
  dustFrag,
  dustVert,
  glowFrag,
  glowVert,
  hazeFrag,
  hazeVert,
  terrainFrag,
  terrainVert,
  threadFrag,
  threadVert,
} from './shaders'

type Preset = {
  cam: [number, number, number]
  look: [number, number, number]
  amp: number
  freq: number
  ridge: number
  offset: [number, number]
  offsetMobile: [number, number]
  scale: number
  alpha: number
  glow: number
  rot: number
  haze: number
}

// hero, about, tools, cases, process, contacts
const PRESETS: Preset[] = [
  { cam: [0, 1.5, 6], look: [0, 0.9, -12], amp: 1.25, freq: 0.16, ridge: 2.2, offset: [2.3, 0.15], offsetMobile: [0, 1.2], scale: 1, alpha: 1, glow: 0, rot: 1, haze: 0.22 },
  { cam: [-1.5, 2.6, 4.5], look: [0.5, 0.2, -12], amp: 0.85, freq: 0.12, ridge: 1.6, offset: [-2.6, 0], offsetMobile: [0, 1.4], scale: 0.95, alpha: 0.55, glow: 0, rot: 0.15, haze: 0.16 },
  { cam: [0, 0.9, 6.5], look: [0, 1.3, -12], amp: 0.55, freq: 0.3, ridge: 1.2, offset: [0, -2.1], offsetMobile: [0, -2.6], scale: 1, alpha: 0.4, glow: 0, rot: 0.1, haze: 0.14 },
  { cam: [0, 3.6, 3.5], look: [0, -0.6, -12], amp: 1.7, freq: 0.1, ridge: 2.6, offset: [0, 0.2], offsetMobile: [0, 0.2], scale: 1.3, alpha: 0.28, glow: 0, rot: 0.05, haze: 0.28 },
  { cam: [1.2, 1.2, 7], look: [0, 1, -12], amp: 0.7, freq: 0.2, ridge: 1.4, offset: [0, -0.2], offsetMobile: [0, -0.2], scale: 1, alpha: 0.32, glow: 0, rot: 0.05, haze: 0.18 },
  { cam: [0, 0.7, 8], look: [0, 1.6, -12], amp: 0.35, freq: 0.14, ridge: 1.2, offset: [0, 0.55], offsetMobile: [0, 0.8], scale: 1, alpha: 1, glow: 1, rot: 0.2, haze: 0.34 },
]
const SHAPE_FOR_SECTION = [0, 1, 2, 3, 4, 5]
const THREAD_Z = -6

const C = {
  fog: new THREE.Color('#48443C'),
  dim: new THREE.Color('#8D867A'),
  gold: new THREE.Color('#D9B77A'),
  core: new THREE.Color('#FFF0CF'),
}

function buildTerrain(rows: number, cols: number) {
  const W = 66
  const zNear = 8
  const zFar = -62
  const segs = rows * (cols - 1) * 2
  const pos = new Float32Array(segs * 3)
  let k = 0
  for (let r = 0; r < rows; r++) {
    const z = zFar + (zNear - zFar) * Math.pow(r / (rows - 1), 0.85)
    for (let c = 0; c < cols - 1; c++) {
      for (const e of [c, c + 1]) {
        pos[k++] = -W / 2 + (W * e) / (cols - 1)
        pos[k++] = 0
        pos[k++] = z
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  return g
}

function buildThread(strands: number, points: number) {
  const n = strands * (points - 1) * 2
  const t = new Float32Array(n)
  const s = new Float32Array(n)
  let k = 0
  for (let j = 0; j < strands; j++) {
    for (let i = 0; i < points - 1; i++) {
      for (const e of [i, i + 1]) {
        t[k] = e / (points - 1)
        s[k] = j / strands
        k++
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('aT', new THREE.BufferAttribute(t, 1))
  g.setAttribute('aS', new THREE.BufferAttribute(s, 1))
  return g
}

function buildDust(count: number) {
  const pos = new Float32Array(count * 3)
  const seed = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 26
    pos[i * 3 + 1] = Math.random() * 6 - 0.4
    pos[i * 3 + 2] = -Math.random() * 26 + 6
    seed[i] = Math.random()
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
  return g
}

export function World() {
  const backRef = useRef<HTMLCanvasElement>(null)
  const frontRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const back = backRef.current
    const front = frontRef.current
    if (!back || !front) return

    const isMobile = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75)

    let rb: THREE.WebGLRenderer
    let rf: THREE.WebGLRenderer
    try {
      rb = new THREE.WebGLRenderer({ canvas: back, antialias: true, powerPreference: 'high-performance' })
      rf = new THREE.WebGLRenderer({ canvas: front, antialias: true, alpha: true })
    } catch {
      return
    }
    rb.setPixelRatio(dpr)
    rb.setClearColor(0x050505, 1)
    rf.setPixelRatio(dpr)
    rf.setClearColor(0x000000, 0)

    const scene = new THREE.Scene()
    const frontScene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 140)
    camera.position.set(0, 0.6, 22)

    // Terrain
    const terrainU = {
      uTime: { value: 0 },
      uAmp: { value: 1 },
      uFreq: { value: 0.16 },
      uRidge: { value: 2 },
      uRise: { value: 0 },
      uShift: { value: 0 },
      uRipples: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -100, 0)) },
      uFog: { value: C.fog },
      uGold: { value: C.gold },
      uCore: { value: C.core },
    }
    const terrain = new THREE.LineSegments(
      buildTerrain(isMobile ? 54 : 100, isMobile ? 120 : 230),
      new THREE.ShaderMaterial({
        vertexShader: terrainVert,
        fragmentShader: terrainFrag,
        uniforms: terrainU,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    terrain.position.y = -0.7
    terrain.frustumCulled = false
    scene.add(terrain)

    // Horizon haze
    const hazeU = { uGold: { value: C.gold }, uHaze: { value: 0.2 } }
    const haze = new THREE.Mesh(
      new THREE.PlaneGeometry(170, 44),
      new THREE.ShaderMaterial({
        vertexShader: hazeVert,
        fragmentShader: hazeFrag,
        uniforms: hazeU,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    haze.position.set(0, 5, -60)
    scene.add(haze)

    // Dust
    const dustU = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(9, 9) },
      uAspect: { value: 1 },
      uPixel: { value: 2.2 * dpr },
      uIntro: { value: 0 },
      uDim: { value: C.dim },
      uGold: { value: C.gold },
    }
    const dust = new THREE.Points(
      buildDust(isMobile ? 550 : 1500),
      new THREE.ShaderMaterial({
        vertexShader: dustVert,
        fragmentShader: dustFrag,
        uniforms: dustU,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    dust.frustumCulled = false
    scene.add(dust)

    // Golden thread: same uniforms, rendered behind (back) and in front of the DOM headline (front).
    const threadU = {
      uTime: { value: 0 },
      uChaos: { value: 1 },
      uShapeA: { value: 5 },
      uShapeB: { value: 0 },
      uMix: { value: 0 },
      uScatter: { value: 0 },
      uAlpha: { value: 1 },
      uFront: { value: 1 },
      uCenterZ: { value: THREAD_Z },
      uGold: { value: C.gold },
      uCore: { value: C.core },
    }
    const threadGeo = buildThread(isMobile ? 12 : 22, isMobile ? 260 : 380)
    const makeThread = (side: number) => {
      const m = new THREE.LineSegments(
        threadGeo,
        new THREE.ShaderMaterial({
          vertexShader: threadVert,
          fragmentShader: threadFrag,
          uniforms: { ...threadU, uSide: { value: side } },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      )
      m.frustumCulled = false
      return m
    }
    const rigBack = new THREE.Group()
    const rigFront = new THREE.Group()
    scene.add(rigBack)
    frontScene.add(rigFront)
    const threadBack = makeThread(1)
    const threadFront = makeThread(-1)
    rigBack.add(threadBack)
    rigFront.add(threadFront)

    const glowU = { uSize: { value: 260 * dpr }, uGlow: { value: 0 }, uCore: { value: C.core }, uGold: { value: C.gold } }
    const glowGeo = new THREE.BufferGeometry()
    glowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3))
    const glow = new THREE.Points(
      glowGeo,
      new THREE.ShaderMaterial({
        vertexShader: glowVert,
        fragmentShader: glowFrag,
        uniforms: glowU,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    glow.frustumCulled = false
    rigBack.add(glow)

    const resize = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      rb.setSize(w, h, false)
      rf.setSize(w, h, false)
      camera.aspect = w / h
      camera.fov = w < h ? 68 : 55
      camera.updateProjectionMatrix()
      dustU.uAspect.value = w / h
    }
    resize()
    window.addEventListener('resize', resize)

    // Ripples from cursor
    const raycaster = new THREE.Raycaster()
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.7)
    const hit = new THREE.Vector3()
    const ndc = new THREE.Vector2()
    let rippleIdx = 0
    let lastRipple = 0
    let lastRx = -9999
    let lastRy = -9999
    let lastDown = 0
    const addRipple = (strength: number, t: number) => {
      ndc.set(motion.pointer.nx, motion.pointer.ny)
      raycaster.setFromCamera(ndc, camera)
      if (!raycaster.ray.intersectPlane(plane, hit)) return
      terrainU.uRipples.value[rippleIdx].set(hit.x, hit.z, t, strength)
      rippleIdx = (rippleIdx + 1) % 6
    }

    const look = new THREE.Vector3(0, 0.9, -12)
    const lookTarget = new THREE.Vector3()
    const camTarget = new THREE.Vector3()
    const mouseSmooth = new THREE.Vector2(9, 9)
    const threadPos = new THREE.Vector3(2.3, 0.15, THREAD_Z)
    let threadScale = 1
    let rotX = 0
    let rotY = 0
    let frontWasOn = true
    let raf = 0
    let last = performance.now()
    const start = last

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = reduced ? (now - start) / 1000 * 0.25 : (now - start) / 1000
      const damp = 1 - Math.exp(-dt * 3.2)

      const ie = easeInOut(clamp(motion.intro))
      const sf = clamp(motion.sectionFloat, 0, PRESETS.length - 1)
      const i0 = Math.min(Math.floor(sf), PRESETS.length - 1)
      const i1 = Math.min(i0 + 1, PRESETS.length - 1)
      const f = smoothstep(0, 1, sf - i0)
      const A = PRESETS[i0]
      const B = PRESETS[i1]

      // Camera: flies in during intro, then glides between section presets.
      const px = motion.pointer.has ? motion.pointer.nx : 0
      const py = motion.pointer.has ? motion.pointer.ny : 0
      const open = easeInOut(clamp(motion.cases.open))
      camTarget.set(
        lerp(A.cam[0], B.cam[0], f) + px * 0.35,
        lerp(A.cam[1], B.cam[1], f) + py * 0.18 - (1 - ie) * 0.9,
        lerp(A.cam[2], B.cam[2], f) + (1 - ie) * 16 - open * 3.5,
      )
      lookTarget.set(lerp(A.look[0], B.look[0], f), lerp(A.look[1], B.look[1], f), lerp(A.look[2], B.look[2], f))
      if (motion.intro < 1) {
        camera.position.copy(camTarget)
        look.copy(lookTarget)
      } else {
        camera.position.lerp(camTarget, damp)
        look.lerp(lookTarget, damp)
      }
      camera.lookAt(look)
      camera.updateMatrixWorld()
      rigBack.position.copy(camera.position)
      rigBack.quaternion.copy(camera.quaternion)
      rigFront.position.copy(camera.position)
      rigFront.quaternion.copy(camera.quaternion)

      // Terrain
      terrainU.uTime.value = t
      terrainU.uAmp.value = lerp(terrainU.uAmp.value, lerp(A.amp, B.amp, f), damp)
      terrainU.uFreq.value = lerp(terrainU.uFreq.value, lerp(A.freq, B.freq, f), damp)
      terrainU.uRidge.value = lerp(terrainU.uRidge.value, lerp(A.ridge, B.ridge, f), damp)
      terrainU.uRise.value = ie
      terrainU.uShift.value = lerp(terrainU.uShift.value, motion.cases.carousel * 0.45, damp)
      hazeU.uHaze.value = lerp(A.haze, B.haze, f) * (0.3 + 0.7 * ie)

      // Ripples
      if (motion.pointer.has && !reduced) {
        const dx = motion.pointer.x - lastRx
        const dy = motion.pointer.y - lastRy
        if (t - lastRipple > 0.14 && dx * dx + dy * dy > 1600) {
          addRipple(0.55, t)
          lastRipple = t
          lastRx = motion.pointer.x
          lastRy = motion.pointer.y
        }
        if (motion.pointer.down !== lastDown) {
          lastDown = motion.pointer.down
          addRipple(1.3, t)
        }
      }

      // Dust
      dustU.uTime.value = t
      dustU.uIntro.value = 0.25 + 0.75 * ie
      mouseSmooth.lerp(motion.pointer.has ? ndc.set(px, py) : ndc.set(9, 9), 1 - Math.exp(-dt * 6))
      dustU.uMouse.value.copy(mouseSmooth)

      // Thread
      threadU.uTime.value = t
      threadU.uChaos.value = lerp(threadU.uChaos.value, motion.chaos, damp)
      if (motion.intro < 1) {
        threadU.uShapeA.value = 5
        threadU.uShapeB.value = 0
        threadU.uMix.value = ie
        threadU.uScatter.value = Math.sin(ie * Math.PI) * 0.25
      } else {
        threadU.uShapeA.value = SHAPE_FOR_SECTION[i0]
        threadU.uShapeB.value = SHAPE_FOR_SECTION[i1]
        threadU.uMix.value = f
        threadU.uScatter.value = Math.min(0.6, Math.abs(motion.velocity) * 0.004)
      }
      const off = isMobile ? [lerp(A.offsetMobile[0], B.offsetMobile[0], f), lerp(A.offsetMobile[1], B.offsetMobile[1], f)] : [lerp(A.offset[0], B.offset[0], f), lerp(A.offset[1], B.offset[1], f)]
      const introOff = 1 - ie
      threadPos.lerp(new THREE.Vector3(off[0] * (1 - introOff), off[1] * (1 - introOff), THREAD_Z), motion.intro < 1 ? 1 : damp)
      threadBack.position.copy(threadPos)
      threadFront.position.copy(threadPos)
      glow.position.copy(threadPos)
      const targetScale = lerp(A.scale, B.scale, f) * (isMobile ? 0.72 : 1)
      threadScale = lerp(threadScale, targetScale, damp)
      threadBack.scale.setScalar(threadScale)
      threadFront.scale.setScalar(threadScale)

      const rotF = lerp(A.rot, B.rot, f)
      rotX = lerp(rotX, -py * 0.6 * rotF, 1 - Math.exp(-dt * 2.2))
      rotY = lerp(rotY, px * 0.9 * rotF, 1 - Math.exp(-dt * 2.2))
      const spin = reduced ? 0 : t * 0.08 * rotF
      threadBack.rotation.set(rotX, rotY + spin, 0)
      threadFront.rotation.copy(threadBack.rotation)

      threadU.uAlpha.value = lerp(A.alpha, B.alpha, f) * (1 - open * 0.7)
      const frontOn = i0 === 0 && f < 0.5 && motion.intro >= 0.3
      threadU.uFront.value = frontOn ? 1 : 0
      glowU.uGlow.value = Math.max(lerp(A.glow, B.glow, f), (1 - ie) * 0.9)

      // Depth blur during intro flight and case open.
      const blur = Math.max((1 - ie) * 7, Math.sin(open * Math.PI) * 5)
      back.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px) brightness(${(1 + Math.sin(open * Math.PI) * 0.4).toFixed(2)})` : ''

      rb.render(scene, camera)
      if (frontOn) {
        rf.render(frontScene, camera)
        frontWasOn = true
      } else if (frontWasOn) {
        rf.clear()
        frontWasOn = false
      }
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose()
        const mat = m.material as THREE.Material | undefined
        mat?.dispose?.()
      })
      threadFront.material.dispose()
      rb.dispose()
      rf.dispose()
    }
  }, [])

  return (
    <>
      <canvas ref={backRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 h-full w-full" />
      <canvas ref={frontRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 h-full w-full" />
    </>
  )
}
