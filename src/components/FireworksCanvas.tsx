import { useEffect, useRef } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { isMobileViewport, prefersReducedMotion } from '../utils/webgl'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
  trail: { x: number; y: number }[]
}

interface Shell {
  x: number
  y: number
  targetY: number
  vy: number
}

const PALETTES = [
  ['#fff6df', '#f6e4bc', '#e8c987'],
  ['#fff0dc', '#f0c684', '#d9924c'],
  ['#f7e6e9', '#e2b5bd', '#f6e4bc'],
  ['#ece6f7', '#c5b5e2', '#f6e4bc'],
]

export function FireworksCanvas({
  active,
  onBloom,
}: {
  active: boolean
  onBloom?: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const triggerRef = useRef<((x: number, y: number) => void) | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = prefersReducedMotion()
    const mobile = isMobileViewport()
    let width = canvas.offsetWidth || window.innerWidth
    let height = canvas.offsetHeight || window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2)

    const resize = () => {
      width = canvas.offsetWidth || window.innerWidth
      height = canvas.offsetHeight || window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const particles: Particle[] = []
    const shells: Shell[] = []
    const timers: number[] = []

    const spawnExplosion = (x: number, y: number, playAudio = true) => {
      const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)]
      const count = reduced ? 24 : mobile ? 48 : 76
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16
        const ring = i % 3 === 0 ? 0.54 : i % 3 === 1 ? 0.84 : 1.1
        const speed = (1.1 + Math.random() * 2.15) * ring
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 92 + Math.random() * 54,
          size: 1.3 + Math.random() * 1.9,
          color: palette[i % palette.length],
          trail: [],
        })
      }
      if (playAudio && active) {
        soundEngine.playFireworkBloom()
      }
    }

    triggerRef.current = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect()
      spawnExplosion(clientX - rect.left, clientY - rect.top, true)
    }

    let autoInterval: number | null = null
    if (active && !reduced) {
      timers.push(
        window.setTimeout(() => {
          spawnExplosion(width * 0.5, height * 0.27, true)
        }, 380)
      )
      timers.push(
        window.setTimeout(() => {
          spawnExplosion(width * 0.27, height * 0.35, true)
        }, 1250)
      )
      timers.push(
        window.setTimeout(() => {
          spawnExplosion(width * 0.73, height * 0.31, true)
        }, 2100)
      )

      autoInterval = window.setInterval(() => {
        shells.push({
          x: width * (0.18 + Math.random() * 0.64),
          y: height * 0.96,
          targetY: height * (0.15 + Math.random() * 0.33),
          vy: -5.4 - Math.random() * 1.3,
        })
      }, mobile ? 3600 : 2850)
    }

    let raf = 0
    const render = () => {
      ctx.clearRect(0, 0, width, height)

      // Rising golden shells
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i]
        s.y += s.vy
        s.vy *= 0.985

        const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 12)
        grad.addColorStop(0, 'rgba(255, 248, 224, 0.95)')
        grad.addColorStop(1, 'rgba(232, 201, 135, 0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(s.x, s.y, 12, 0, Math.PI * 2)
        ctx.fill()

        if (s.y <= s.targetY || s.vy > -1.2) {
          spawnExplosion(s.x, s.y, active)
          shells.splice(i, 1)
        }
      }

      // Blooming delicate trails & sparks
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.life++
        if (p.life >= p.maxLife) {
          particles.splice(i, 1)
          continue
        }

        p.trail.push({ x: p.x, y: p.y })
        if (p.trail.length > 7) p.trail.shift()

        p.vx *= 0.972
        p.vy = p.vy * 0.972 + 0.022
        p.x += p.vx
        p.y += p.vy

        const progress = p.life / p.maxLife
        const alpha = Math.pow(1 - progress, 1.55)

        if (p.trail.length > 1) {
          ctx.strokeStyle = p.color
          ctx.lineWidth = p.size * 0.85
          ctx.lineCap = 'round'
          ctx.globalAlpha = alpha * 0.42
          ctx.beginPath()
          ctx.moveTo(p.trail[0].x, p.trail[0].y)
          for (let j = 1; j < p.trail.length; j++) {
            ctx.lineTo(p.trail[j].x, p.trail[j].y)
          }
          ctx.stroke()
        }

        ctx.globalAlpha = alpha
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * (0.65 + (1 - progress) * 0.45), 0, Math.PI * 2)
        ctx.fill()

        ctx.globalAlpha = alpha * 0.25
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * 3.1, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.globalAlpha = 1
      raf = requestAnimationFrame(render)
    }

    raf = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(raf)
      timers.forEach((id) => window.clearTimeout(id))
      if (autoInterval !== null) window.clearInterval(autoInterval)
      window.removeEventListener('resize', resize)
    }
  }, [active])

  return (
    <canvas
      ref={canvasRef}
      onClick={(e) => {
        triggerRef.current?.(e.clientX, e.clientY)
        onBloom?.()
      }}
      title="Tap anywhere in the sky to bloom a golden wish"
      className="absolute inset-0 z-10 h-full w-full cursor-pointer"
    />
  )
}
