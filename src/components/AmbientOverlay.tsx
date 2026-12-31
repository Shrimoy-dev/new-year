import { useEffect, useRef } from 'react'
import { isMobileViewport, prefersReducedMotion } from '../utils/webgl'

interface Firefly {
  x: number
  y: number
  vx: number
  vy: number
  baseSize: number
  phase: number
  speed: number
  hue: 'gold' | 'ivory' | 'rose' | 'lavender'
  followWeight: number
}

interface AmbientOverlayProps {
  /** Slightly warmer, richer glow inside the main journey */
  intensity?: number
}

export function AmbientOverlay({ intensity = 1 }: AmbientOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const pointerRef = useRef({ x: -1000, y: -1000, active: false })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = prefersReducedMotion()
    const mobile = isMobileViewport()
    const count = reduced ? 14 : mobile ? 26 : 48

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()

    const hues: Firefly['hue'][] = ['gold', 'gold', 'gold', 'ivory', 'lavender', 'rose']
    const fireflies: Firefly[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.08 - Math.random() * 0.18,
      baseSize: 1.1 + Math.random() * 2.1,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 1.1,
      hue: hues[i % hues.length],
      followWeight: i < (mobile ? 6 : 12) ? 0.0005 + Math.random() * 0.0009 : 0,
    }))

    const colorMap: Record<Firefly['hue'], [number, number, number]> = {
      gold: [240, 206, 134],
      ivory: [247, 242, 232],
      rose: [224, 172, 182],
      lavender: [192, 177, 224],
    }

    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = e.clientX
      pointerRef.current.y = e.clientY
      pointerRef.current.active = true
    }

    const onPointerLeave = () => {
      pointerRef.current.active = false
    }

    window.addEventListener('resize', resize)
    if (!reduced) {
      window.addEventListener('pointermove', onPointerMove, { passive: true })
      window.addEventListener('pointerleave', onPointerLeave)
    }

    let raf = 0
    let lastTime = performance.now()

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.67, 2.5)
      lastTime = now
      const t = now * 0.001

      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i]

        if (!reduced) {
          // Organic gentle wandering
          f.vx += Math.sin(t * 0.5 + f.phase) * 0.005 * dt
          f.vy += Math.cos(t * 0.4 + f.phase * 1.3) * 0.004 * dt

          // Soft cursor attraction for leading fireflies
          if (f.followWeight > 0 && pointerRef.current.active) {
            const dx = pointerRef.current.x - f.x
            const dy = pointerRef.current.y - f.y
            const dist = Math.hypot(dx, dy)
            if (dist > 36 && dist < 340) {
              f.vx += dx * f.followWeight * dt * 0.14
              f.vy += dy * f.followWeight * dt * 0.14
            } else if (dist <= 36 && dist > 1) {
              // Orbit delicately instead of clumping
              f.vx += -dy * 0.002 * dt
              f.vy += dx * 0.002 * dt
            }
          }

          // Gentle velocity damping
          f.vx *= 0.985
          f.vy = f.vy * 0.988 - 0.0016 * dt

          f.x += f.vx * dt
          f.y += f.vy * dt

          // Soft wrap-around
          if (f.y < -20) {
            f.y = height + 20
            f.x = Math.random() * width
          }
          if (f.x < -20) f.x = width + 20
          if (f.x > width + 20) f.x = -20
        }

        const pulse = 0.48 + 0.52 * Math.sin(t * f.speed + f.phase)
        const alpha = Math.min(0.95, pulse * 0.72 * intensity)
        const [r, g, b] = colorMap[f.hue]
        const radius = f.baseSize * (0.85 + pulse * 0.35)

        // Outer soft halo
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, radius * 5.2)
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`)
        grad.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, ${alpha * 0.38})`)
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)

        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(f.x, f.y, radius * 5.2, 0, Math.PI * 2)
        ctx.fill()

        // Warm core spark
        ctx.fillStyle = `rgba(255, 250, 238, ${Math.min(1, alpha * 1.15)})`
        ctx.beginPath()
        ctx.arc(f.x, f.y, radius * 0.72, 0, Math.PI * 2)
        ctx.fill()
      }

      if (!reduced) {
        raf = requestAnimationFrame(render)
      }
    }

    raf = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [intensity])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 opacity-90"
    />
  )
}
