import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { isMobileViewport } from '../utils/webgl'

interface PatronusStagProps {
  active: boolean
  pulseCount?: number
}

interface MistParticle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  radius: number
  alpha: number
  kind: 'mist' | 'spark' | 'burst'
  hue: string
}

interface RippleWave {
  radius: number
  maxRadius: number
  alpha: number
  lineWidth: number
}

// Royal stag Patronus paths in a crisp 800x540 viewBox (facing right, tall noble stance with proud lifted foreleg)
// Separate depth layers so far legs & far antler crown sit atmospherically behind the core silhouette.
const STAG_BODY_PATH =
  // Start at poll/crown behind ear -> regal forehead -> sleek sculpted muzzle -> chin
  'M 526 186 ' +
  'C 542 184, 558 196, 574 212 ' +
  'C 590 225, 610 232, 614 241 ' +
  'C 616 247, 608 253, 597 253 ' +
  'C 582 253, 566 250, 554 249 ' +
  'C 542 248, 532 255, 526 270 ' +
  // Tall, proud, gracefully arched deer neck sweeping into deep noble chest
  'C 516 296, 506 322, 492 342 ' +
  // Near front leg (long, slender, firmly poised straight-down/slightly forward)
  'C 482 356, 476 376, 477 404 ' +
  'C 478 424, 480 434, 480 456 ' +
  'C 480 474, 480 486, 485 495 ' +
  'C 491 501, 498 504, 496 510 ' +
  'C 491 512, 476 511, 471 505 ' +
  'C 468 501, 469 492, 468 482 ' +
  'C 467 462, 466 442, 465 422 ' +
  'C 463 402, 456 382, 448 362 ' +
  // Deep athletic ribcage sweeping gracefully UP into sleek, tucked deer waist
  'C 424 366, 386 358, 352 344 ' +
  'C 324 334, 300 336, 280 346 ' +
  // Near hind leg: forward stifle -> sculpted thigh -> crisp backward deer hock -> slender cannon -> hoof
  'C 262 356, 246 374, 232 396 ' +
  'C 226 406, 224 416, 230 432 ' +
  'C 238 452, 246 474, 250 490 ' +
  'C 254 498, 263 503, 261 509 ' +
  'C 256 512, 241 511, 236 505 ' +
  'C 233 500, 235 490, 232 480 ' +
  'C 226 458, 214 432, 206 410 ' +
  'C 202 400, 208 386, 216 368 ' +
  'C 224 350, 228 330, 234 312 ' +
  // Classic short upturned deer tail
  'C 218 314, 205 308, 202 300 ' +
  'C 212 290, 226 286, 238 282 ' +
  // Rounded muscular rump -> sleek athletic back -> high proud withers
  'C 252 260, 276 250, 308 252 ' +
  'C 344 254, 378 266, 408 262 ' +
  'C 434 258, 452 242, 470 224 ' +
  // Back of tall arched deer neck sweeping smoothly up to poll
  'C 486 208, 498 192, 506 184 ' +
  // Leaf-shaped alert near ear (narrow base, gracefully cupped belly, tapered tip)
  'C 492 178, 476 168, 466 156 ' +
  'C 480 152, 498 160, 510 176 ' +
  // Crown ridge meeting forehead
  'C 514 176, 520 180, 526 186 Z'

const FAR_EAR_PATH =
  'M 522 182 C 514 166, 506 154, 500 144 C 514 148, 524 162, 530 180 Z'

// Proud lifted far front leg clearly extended forward of the chest (iconic Patronus step — no awkward crossing!)
const FAR_FRONT_LEG_PATH =
  'M 478 340 ' +
  'C 496 350, 522 358, 538 369 ' +
  'C 546 376, 548 384, 542 394 ' +
  'C 533 410, 522 426, 516 442 ' +
  'C 514 450, 519 458, 514 464 ' +
  'C 508 465, 497 459, 497 450 ' +
  'C 498 442, 504 432, 512 416 ' +
  'C 520 398, 526 386, 524 380 ' +
  'C 522 374, 502 369, 482 361 Z'

// Far hind leg matching true cervine hock anatomy, cleanly staggered forward in perspective
const FAR_HIND_LEG_PATH =
  'M 294 334 ' +
  'C 286 352, 278 372, 272 392 ' +
  'C 268 402, 272 414, 282 434 ' +
  'C 292 454, 302 476, 308 492 ' +
  'C 312 499, 321 504, 319 509 ' +
  'C 314 512, 300 511, 295 504 ' +
  'C 292 499, 293 488, 288 476 ' +
  'C 280 456, 266 430, 256 410 ' +
  'C 252 400, 256 386, 262 368 ' +
  'C 268 350, 274 338, 284 334 Z'

// Sculptural slender royal antlers — near crown (organic branching tree-like S-curves rising into a glowing chalice)
const ANTLER_NEAR_PATHS = [
  // Primary slender sweeping beam: rises slightly back-up, opens outward right, curls skyward to crown tip
  'M 526 184 C 528 158, 536 132, 558 104 C 578 78, 594 52, 598 18 C 588 52, 570 78, 550 106 C 532 132, 522 158, 519 184 Z',
  // Brow tine: graceful short upward-curling hook right over the forehead
  'M 531 154 C 548 148, 566 138, 574 118 C 562 134, 546 142, 529 148 Z',
  // Bez / mid tine: sweeping boldly out-right then curling upward skyward
  'M 548 118 C 574 112, 598 98, 610 70 C 594 94, 572 104, 544 112 Z',
  // Upper forward crown branch
  'M 572 78 C 592 70, 612 58, 622 36 C 608 54, 590 64, 568 72 Z',
  // Inner high royal tine curling gracefully up-left (forming the regal chalice!)
  'M 564 88 C 556 64, 548 40, 542 18 C 552 40, 560 62, 568 84 Z',
  // Rear secondary crown fork curling up
  'M 544 116 C 530 96, 518 76, 512 56 C 522 76, 534 94, 548 112 Z',
]

// Sculptural slender royal antlers — far crown (wide graceful organic mirror opening to the left)
const ANTLER_FAR_PATHS = [
  // Primary far sweeping beam rising cleanly from brow, arching wide left, curling skyward
  'M 516 182 C 504 156, 486 130, 464 102 C 442 74, 426 48, 418 16 C 430 48, 448 76, 470 104 C 492 132, 510 158, 522 182 Z',
  // Far brow tine curling forward-up
  'M 502 152 C 482 146, 464 136, 452 118 C 466 132, 484 140, 504 146 Z',
  // Far bez / mid sweeping branch curling upward
  'M 474 116 C 444 108, 414 96, 396 68 C 414 90, 442 100, 470 108 Z',
  // Far outer crown branch sweeping up-left
  'M 442 76 C 420 68, 400 56, 386 34 C 402 52, 422 62, 446 70 Z',
  // Far inner high chalice tine curling upward
  'M 456 88 C 462 64, 468 42, 472 20 C 464 42, 458 64, 452 84 Z',
  // Far delicate secondary fork
  'M 480 120 C 490 98, 496 78, 498 58 C 492 78, 484 96, 476 114 Z',
]

// Internal ethereal spirit contour lines (strictly clipped inside the stag silhouette)
const SPIRIT_CONTOUR_PATHS = [
  // Spine & neck luminous silver current
  'M 548 214 C 520 222, 492 242, 464 264 C 426 286, 376 288, 326 276 C 288 268, 260 278, 240 298',
  // Chest radiance curving cleanly along ribcage
  'M 516 266 C 496 298, 476 326, 450 342 C 414 352, 368 340, 326 328',
  // Graceful shoulder muscle sweep
  'M 478 248 C 462 280, 458 314, 468 348',
  // Near forearm luminous streak
  'M 466 364 C 470 404, 472 444, 476 490',
  // Hindquarter luminous sweep
  'M 278 272 C 260 304, 242 338, 224 378 C 216 396, 218 416, 232 454',
  // Sleek cheek & brow ridge highlight
  'M 594 238 C 572 235, 550 226, 534 210',
]

export function PatronusStag({ active, pulseCount = 0 }: PatronusStagProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const samplePointsRef = useRef<{ x: number; y: number; weight: 'antler' | 'body' | 'hoof' }[]>([])
  const activeRef = useRef(active)
  const prevPulseRef = useRef(pulseCount)
  const triggerBurstRef = useRef<((strength?: number) => void) | null>(null)
  const prefersReduced = useReducedMotion()

  useEffect(() => {
    const wasActive = activeRef.current
    activeRef.current = active
    if (active && !wasActive) {
      triggerBurstRef.current?.(1.15)
    }
  }, [active])

  useEffect(() => {
    if (pulseCount > prevPulseRef.current) {
      prevPulseRef.current = pulseCount
      triggerBurstRef.current?.(0.8)
    }
  }, [pulseCount])

  useEffect(() => {
    const canvas = canvasRef.current
    const svg = svgRef.current
    if (!canvas || !svg) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const mobile = isMobileViewport()
    const viewW = 800
    const viewH = 540

    // Sample exact contour points from the rendered SVG geometry so mist streams organically from the stag
    const sampled: { x: number; y: number; weight: 'antler' | 'body' | 'hoof' }[] = []
    const pathNodes = svg.querySelectorAll<SVGGeometryElement>('[data-sample]')
    pathNodes.forEach((node) => {
      const tag = (node.getAttribute('data-sample') as 'antler' | 'body' | 'hoof') || 'body'
      try {
        const len = node.getTotalLength()
        const steps = tag === 'body' ? (mobile ? 64 : 110) : mobile ? 10 : 16
        for (let i = 0; i < steps; i++) {
          const pt = node.getPointAtLength((len * i) / steps)
          sampled.push({
            x: pt.x,
            y: pt.y,
            weight: pt.y > 465 ? 'hoof' : tag,
          })
        }
      } catch {
        // Ignore if browser fails getTotalLength before layout
      }
    })
    samplePointsRef.current = sampled

    let width = canvas.offsetWidth || 640
    let height = canvas.offsetHeight || 432
    let dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2)

    const resize = () => {
      width = canvas.offsetWidth || 640
      height = canvas.offsetHeight || 432
      dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const particles: MistParticle[] = []
    const ripples: RippleWave[] = []
    const MIST_COLORS = ['#eef8ff', '#cce8ff', '#9dd0ff', '#d6e9ff', '#b3dcff']
    const SPARK_COLORS = ['#ffffff', '#e8f5ff', '#b8deff', '#d9eeff']

    const spawnBurst = (strength = 1) => {
      const cx = width * 0.56
      const cy = height * 0.5
      ripples.push({
        radius: Math.min(width, height) * 0.08,
        maxRadius: Math.max(width, height) * (0.58 + strength * 0.14),
        alpha: Math.min(0.62, 0.42 * strength),
        lineWidth: 2.2 * strength,
      })
      if (strength > 1) {
        ripples.push({
          radius: Math.min(width, height) * 0.02,
          maxRadius: Math.max(width, height) * 0.5,
          alpha: 0.32,
          lineWidth: 1.2,
        })
      }

      const burstCount = prefersReduced ? 12 : Math.round((mobile ? 28 : 48) * strength)
      for (let i = 0; i < burstCount; i++) {
        const angle = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.3
        const speed = (0.7 + Math.random() * 2.1) * strength
        particles.push({
          x: cx + (Math.random() - 0.5) * width * 0.24,
          y: cy + (Math.random() - 0.5) * height * 0.22,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.2,
          life: 0,
          maxLife: 70 + Math.random() * 65,
          radius: 1.2 + Math.random() * 2.3,
          alpha: 0.85,
          kind: 'burst',
          hue: SPARK_COLORS[i % SPARK_COLORS.length],
        })
      }
    }

    triggerBurstRef.current = spawnBurst

    if (activeRef.current && !prefersReduced) {
      spawnBurst(1.1)
    }

    let frame = 0
    let raf = 0

    const emitAmbient = (scaleX: number, scaleY: number) => {
      const pts = samplePointsRef.current
      if (!pts.length) return

      // Soft billowing silver mist streaming backward-left from the stag contour
      const mistBudget = mobile ? 1 : 2
      for (let i = 0; i < mistBudget; i++) {
        const pt = pts[Math.floor(Math.random() * pts.length)]
        particles.push({
          x: pt.x * scaleX + (Math.random() - 0.5) * 6,
          y: pt.y * scaleY + (Math.random() - 0.5) * 6,
          vx: -0.35 - Math.random() * 0.72,
          vy: -0.22 - Math.random() * 0.38,
          life: 0,
          maxLife: 95 + Math.random() * 85,
          radius: (pt.weight === 'antler' ? 4.5 : pt.weight === 'hoof' ? 7 : 8.5) + Math.random() * 14,
          alpha: pt.weight === 'antler' ? 0.14 : 0.1,
          kind: 'mist',
          hue: MIST_COLORS[Math.floor(Math.random() * MIST_COLORS.length)],
        })
      }

      // Luminous silver-blue stardust rising from antlers & body
      if (Math.random() < (mobile ? 0.55 : 0.88)) {
        const pt = pts[Math.floor(Math.random() * pts.length)]
        const isAntler = pt.weight === 'antler'
        particles.push({
          x: pt.x * scaleX + (Math.random() - 0.5) * 8,
          y: pt.y * scaleY + (Math.random() - 0.5) * 8,
          vx: -0.18 + (Math.random() - 0.5) * 0.32,
          vy: isAntler ? -0.36 - Math.random() * 0.45 : -0.12 - Math.random() * 0.32,
          life: 0,
          maxLife: 65 + Math.random() * 65,
          radius: (isAntler ? 1.5 : 1.0) + Math.random() * 1.9,
          alpha: isAntler ? 0.92 : 0.68,
          kind: 'spark',
          hue: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
        })
      }
    }

    const render = () => {
      frame++
      ctx.clearRect(0, 0, width, height)

      const scaleX = width / viewW
      const scaleY = height / viewH

      if (activeRef.current && !prefersReduced) {
        emitAmbient(scaleX, scaleY)
      }

      ctx.save()
      ctx.globalCompositeOperation = 'lighter'

      // Subtle shimmering silver reflection / lake ripples beneath the hooves
      const reflectY = 514 * scaleY
      const reflectX = 392 * scaleX
      const t = frame * 0.025
      for (let r = 0; r < 5; r++) {
        const ry = reflectY + r * 5.5 * scaleY
        const rw = (175 - r * 24 + Math.sin(t + r * 1.4) * 14) * scaleX
        const a = (0.16 - r * 0.028) * (activeRef.current ? 1 : 0.3)
        if (a <= 0) continue
        const grad = ctx.createLinearGradient(reflectX - rw, ry, reflectX + rw, ry)
        grad.addColorStop(0, 'rgba(130, 195, 255, 0)')
        grad.addColorStop(0.5, `rgba(218, 240, 255, ${a})`)
        grad.addColorStop(1, 'rgba(130, 195, 255, 0)')
        ctx.fillStyle = grad
        ctx.fillRect(reflectX - rw, ry, rw * 2, Math.max(1.2, 2.2 * scaleY))
      }

      // Expanding Expecto Patronum silver light ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rw = ripples[i]
        rw.radius += (rw.maxRadius - rw.radius) * 0.045 + 1.8
        const progress = rw.radius / rw.maxRadius
        const alpha = rw.alpha * Math.pow(1 - progress, 1.8)
        if (alpha <= 0.005 || progress >= 1) {
          ripples.splice(i, 1)
          continue
        }
        ctx.strokeStyle = `rgba(205, 234, 255, ${alpha})`
        ctx.lineWidth = rw.lineWidth * (1 - progress * 0.6)
        ctx.beginPath()
        ctx.ellipse(width * 0.56, height * 0.5, rw.radius, rw.radius * 0.72, 0, 0, Math.PI * 2)
        ctx.stroke()
      }

      // Wispy mist & stardust particles
      const maxCap = mobile ? 95 : 190
      while (particles.length > maxCap) {
        particles.shift()
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.life++
        if (p.life >= p.maxLife) {
          particles.splice(i, 1)
          continue
        }

        const prog = p.life / p.maxLife
        if (p.kind === 'mist') {
          p.vx *= 0.992
          p.vy += Math.sin(t + i * 0.37) * 0.006 - 0.004
          p.x += p.vx
          p.y += p.vy
          const fade = Math.sin(prog * Math.PI) * p.alpha
          const rad = p.radius * (0.7 + prog * 1.1)
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad)
          g.addColorStop(0, `rgba(220, 240, 255, ${fade})`)
          g.addColorStop(0.45, `rgba(138, 198, 255, ${fade * 0.52})`)
          g.addColorStop(1, 'rgba(92, 152, 230, 0)')
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(p.x, p.y, rad, 0, Math.PI * 2)
          ctx.fill()
        } else {
          p.vx *= 0.985
          p.vy *= 0.985
          p.x += p.vx + Math.sin(t * 1.4 + i) * 0.14
          p.y += p.vy
          const twinkle = 0.6 + 0.4 * Math.sin(t * 4.5 + i * 2.1)
          const fade = Math.pow(1 - prog, 1.3) * p.alpha * twinkle
          ctx.globalAlpha = fade
          ctx.fillStyle = p.hue
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.radius * (0.5 + (1 - prog) * 0.5), 0, Math.PI * 2)
          ctx.fill()
          // Soft silver halo around spark
          ctx.globalAlpha = fade * 0.32
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.radius * 3.1, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      ctx.globalAlpha = 1
      ctx.restore()

      raf = requestAnimationFrame(render)
    }

    raf = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [prefersReduced])

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 14 }}
      animate={
        active
          ? { opacity: 1, scale: 1, y: 0 }
          : { opacity: 0.12, scale: 0.95, y: 14 }
      }
      transition={{ duration: prefersReduced ? 0.5 : 2.1, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none relative mx-auto aspect-[800/540] w-[min(92vw,660px)] select-none"
      aria-hidden="true"
    >
      {/* Luminous atmospheric silver-blue aura (Prisoner of Azkaban moonlight) */}
      <div
        className="animate-pulse-aura absolute inset-[-18%_-10%_-8%_-10%] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse 56% 52% at 54% 48%, rgba(208, 236, 255, 0.24) 0%, rgba(122, 186, 255, 0.14) 36%, rgba(68, 124, 214, 0.05) 62%, transparent 80%)',
        }}
      />

      {/* Extra radiant halo crowning the antlers */}
      <div
        className="absolute top-[-4%] left-[44%] h-[42%] w-[44%] -translate-x-1/2 rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(circle, rgba(235, 248, 255, 0.28) 0%, rgba(132, 198, 255, 0.12) 48%, transparent 76%)',
        }}
      />

      {/* Multi-layered ethereal SVG Patronus Stag */}
      <motion.svg
        ref={svgRef}
        viewBox="0 0 800 540"
        className="relative z-10 h-full w-full overflow-visible"
        animate={prefersReduced ? undefined : { y: [0, -5, 0] }}
        transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <defs>
          {/* Radiant silver-blue body gradient */}
          <linearGradient id="patronus-body" x1="18%" y1="12%" x2="86%" y2="92%">
            <stop offset="0%" stopColor="#a7d4ff" stopOpacity="0.48" />
            <stop offset="32%" stopColor="#d8efff" stopOpacity="0.82" />
            <stop offset="60%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="86%" stopColor="#c6e4ff" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#85beff" stopOpacity="0.34" />
          </linearGradient>

          {/* Softer atmospheric gradient for far legs & antlers */}
          <linearGradient id="patronus-far" x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#9ecaff" stopOpacity="0.4" />
            <stop offset="55%" stopColor="#d5edff" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#72b3ff" stopOpacity="0.22" />
          </linearGradient>

          {/* Bright incandescent antler stroke gradient */}
          <linearGradient id="patronus-antler" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#b8deff" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#edf7ff" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
          </linearGradient>

          {/* Soft silver heart-core inside chest */}
          <radialGradient id="patronus-heart" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="38%" stopColor="#cbe8ff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#72b5ff" stopOpacity="0" />
          </radialGradient>

          {/* Inner mist bloom */}
          <radialGradient id="patronus-body-mist" cx="56%" cy="48%" r="52%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.36" />
            <stop offset="60%" stopColor="#a7d7ff" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#5a9be8" stopOpacity="0" />
          </radialGradient>

          {/* Heavy soft billowing apparition glow */}
          <filter id="patronus-outer-bloom" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="14" result="blurBig" />
            <feColorMatrix
              in="blurBig"
              type="matrix"
              values="
                0.78 0 0 0 0.08
                0 0.92 0 0 0.14
                0 0 1 0 0.24
                0 0 0 0.9 0"
              result="tintedBig"
            />
            <feMerge>
              <feMergeNode in="tintedBig" />
            </feMerge>
          </filter>

          {/* Crisp luminous silver rim & core glow */}
          <filter id="patronus-glow" x="-24%" y="-24%" width="148%" height="148%">
            <feGaussianBlur stdDeviation="5.5" result="blurMid" />
            <feGaussianBlur stdDeviation="1.8" result="blurTight" />
            <feMerge>
              <feMergeNode in="blurMid" />
              <feMergeNode in="blurTight" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Antler brilliance */}
          <filter id="patronus-antler-glow" x="-32%" y="-32%" width="164%" height="164%">
            <feGaussianBlur stdDeviation="6.5" result="blurWide" />
            <feGaussianBlur stdDeviation="2.1" result="blurCore" />
            <feMerge>
              <feMergeNode in="blurWide" />
              <feMergeNode in="blurCore" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Clip internal spirit ribbons strictly inside the stag body */}
          <clipPath id="stag-body-clip">
            <path d={STAG_BODY_PATH} />
          </clipPath>
        </defs>

        {/* Layer 1: Ethereal outer vapour aura matching the exact stag silhouette */}
        <g filter="url(#patronus-outer-bloom)" opacity="0.72">
          <path d={STAG_BODY_PATH} fill="#88c5ff" />
          <path d={FAR_FRONT_LEG_PATH} fill="#76b8ff" />
          <path d={FAR_HIND_LEG_PATH} fill="#76b8ff" />
          {ANTLER_NEAR_PATHS.map((d, i) => (
            <path
              key={`oa-n-${i}`}
              d={d}
              fill="#b7dfff"
              stroke="#b7dfff"
              strokeWidth={i === 0 ? 4 : 2.5}
              strokeLinejoin="round"
            />
          ))}
          {ANTLER_FAR_PATHS.map((d, i) => (
            <path
              key={`oa-f-${i}`}
              d={d}
              fill="#8bc5ff"
              stroke="#8bc5ff"
              strokeWidth={i === 0 ? 3.5 : 2}
              strokeLinejoin="round"
            />
          ))}
        </g>

        {/* Layer 2: Far antlers & far legs (depth perspective) */}
        <g filter="url(#patronus-glow)" opacity="0.76">
          {ANTLER_FAR_PATHS.map((d, i) => (
            <path
              key={`af-${i}`}
              data-sample="antler"
              d={d}
              fill="url(#patronus-far)"
              stroke="#d5edff"
              strokeWidth="0.9"
              strokeOpacity="0.65"
              strokeLinejoin="round"
            />
          ))}
          <path d={FAR_EAR_PATH} fill="url(#patronus-far)" />
          <path d={FAR_FRONT_LEG_PATH} fill="url(#patronus-far)" />
          <path d={FAR_HIND_LEG_PATH} fill="url(#patronus-far)" />
        </g>

        {/* Layer 3: Main luminous Patronus Stag body */}
        <g filter="url(#patronus-glow)">
          <path
            data-sample="body"
            d={STAG_BODY_PATH}
            fill="url(#patronus-body)"
            fillOpacity="0.48"
            stroke="#eef8ff"
            strokeWidth="2.0"
            strokeOpacity="0.9"
            strokeLinejoin="round"
          />
          {/* Secondary inner translucent smoke fill for misty PoA depth */}
          <path d={STAG_BODY_PATH} fill="url(#patronus-body-mist)" />

          {/* Glowing inner silver energy contours / spirit ribbons clipped inside the body */}
          <g clipPath="url(#stag-body-clip)">
            {SPIRIT_CONTOUR_PATHS.map((d, i) => (
              <motion.path
                key={`sc-${i}`}
                d={d}
                fill="none"
                stroke="#f2f9ff"
                strokeWidth={i === 0 ? 2.1 : 1.4}
                strokeLinecap="round"
                strokeOpacity={0.62}
                animate={
                  prefersReduced
                    ? undefined
                    : { strokeOpacity: [0.3, 0.78, 0.3] }
                }
                transition={{
                  duration: 3.6 + i * 0.45,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: i * 0.3,
                }}
              />
            ))}
          </g>

          {/* Radiant silver core pulsing softly within the stag's chest */}
          <motion.ellipse
            cx="478"
            cy="304"
            rx="44"
            ry="34"
            fill="url(#patronus-heart)"
            animate={
              prefersReduced
                ? undefined
                : { opacity: [0.55, 0.95, 0.55], rx: [41, 48, 41], ry: [31, 37, 31] }
            }
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Subtle luminous eye */}
          <ellipse cx="562" cy="222" rx="3.4" ry="2.6" transform="rotate(-14 562 222)" fill="#ffffff" />
          <circle cx="562" cy="222" r="7.5" fill="#d9f0ff" opacity="0.42" />
        </g>

        {/* Layer 4: Majestic incandescent near antler crown (tapered organic shapes) */}
        <g filter="url(#patronus-antler-glow)">
          {ANTLER_NEAR_PATHS.map((d, i) => (
            <path
              key={`an-${i}`}
              data-sample="antler"
              d={d}
              fill="url(#patronus-antler)"
              stroke="#ffffff"
              strokeWidth="0.9"
              strokeOpacity="0.82"
              strokeLinejoin="round"
            />
          ))}
        </g>
      </motion.svg>

      {/* Live canvas layer for wispy ectoplasmic mist, rising stardust & Expecto Patronum ripples */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      />
    </motion.div>
  )
}
