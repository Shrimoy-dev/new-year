import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { detectWebGLSupport, prefersReducedMotion } from '../utils/webgl'
import { ErrorBoundary } from './ErrorBoundary'

const Envelope3D = lazy(() => import('../three/Envelope3D'))

interface OpeningSceneProps {
  onOpenComplete: () => void
}

function GlassEnvelopeFallback({ opening }: { opening: boolean }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center perspective-[1200px]">
      <motion.div
        animate={
          opening
            ? { scale: 1.12, y: -12, opacity: 0.9 }
            : { y: [0, -10, 0], rotateY: [-3, 3, -3] }
        }
        transition={
          opening
            ? { duration: 1.2, ease: [0.22, 1, 0.36, 1] }
            : { duration: 6.2, repeat: Infinity, ease: 'easeInOut' }
        }
        className="relative h-44 w-72 rounded-xl border border-[#e8c987]/45 bg-gradient-to-br from-[#f7f2e8]/18 via-[#b7a7d9]/10 to-[#0b1224]/55 shadow-[0_28px_80px_-20px_rgba(232,201,135,0.35)] backdrop-blur-xl sm:h-52 sm:w-80"
      >
        {/* Inner glowing letter */}
        <motion.div
          animate={opening ? { y: -96, opacity: 1 } : { y: 0, opacity: 0.35 }}
          transition={{ duration: 1.1, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-x-6 top-6 bottom-6 rounded-md bg-gradient-to-b from-[#fffaf0] to-[#f0d8a3] shadow-[0_0_48px_rgba(246,228,188,0.65)]"
        />
        {/* Envelope triangular flap */}
        <motion.div
          animate={opening ? { rotateX: -165 } : { rotateX: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: 'top center', clipPath: 'polygon(0 0, 100% 0, 50% 62%)' }}
          className="absolute inset-0 rounded-t-xl border-t border-[#f6e4bc]/50 bg-gradient-to-b from-[#f7f2e8]/25 to-[#e8c987]/10"
        />
        {/* Wax seal */}
        <motion.div
          animate={opening ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="absolute top-[52%] left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#fff0c8]/60 bg-gradient-to-br from-[#f6e4bc] to-[#c99a4d] shadow-[0_0_24px_rgba(232,201,135,0.7)]"
        >
          <Sparkles className="h-4 w-4 text-[#0b1224]" />
        </motion.div>
      </motion.div>
    </div>
  )
}

export function OpeningScene({ onOpenComplete }: OpeningSceneProps) {
  const [opening, setOpening] = useState(false)
  const [webglReady] = useState(() => detectWebGLSupport())
  const pointerRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    soundEngine.setOpeningMode(true)
  }, [])

  const stars = useMemo(
    () =>
      Array.from({ length: 78 }, (_, i) => ({
        id: i,
        left: `${(i * 37.3) % 100}%`,
        top: `${(i * 19.7) % 64}%`,
        size: 1 + (i % 3) * 0.75,
        dur: `${3 + (i % 5) * 0.8}s`,
        delay: `${(i % 7) * 0.45}s`,
        opacity: 0.35 + ((i * 13) % 60) / 100,
      })),
    []
  )

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1
    const ny = (e.clientY / window.innerHeight) * 2 - 1
    pointerRef.current.x = nx
    pointerRef.current.y = ny
  }

  const handleOpen = () => {
    if (opening) return
    setOpening(true)
    soundEngine.playWhoosh()
    soundEngine.playSparkle()
    window.setTimeout(() => {
      soundEngine.setOpeningMode(false)
      onOpenComplete()
    }, prefersReducedMotion() ? 450 : 1850)
  }

  return (
    <motion.section
      onPointerMove={handlePointerMove}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Opening winter surprise for Chandra"
      className="fixed inset-0 z-40 flex flex-col items-center justify-between overflow-hidden bg-[#070c18] px-6 py-10 sm:py-12"
    >
      {/* Layered midnight sky & subtle horizon gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 55% at 50% 0%, #1c284a 0%, #0d152a 48%, #070c18 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%]"
        style={{
          background:
            'radial-gradient(ellipse 75% 65% at 50% 82%, rgba(217, 146, 76, 0.16) 0%, rgba(183, 167, 217, 0.09) 42%, rgba(7, 12, 24, 0) 78%)',
        }}
      />

      {/* Twinkling starfield */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {stars.map((s) => (
          <span
            key={s.id}
            className="animate-twinkle absolute rounded-full bg-[#f7f2e8]"
            style={
              {
                left: s.left,
                top: s.top,
                width: `${s.size}px`,
                height: `${s.size}px`,
                opacity: s.opacity,
                '--twinkle-dur': s.dur,
                '--twinkle-delay': s.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Glowing crescent moon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[9%] right-[10%] sm:top-[11%] sm:right-[14%]"
      >
        <div className="relative h-20 w-20 sm:h-28 sm:w-28">
          <div
            className="animate-pulse-aura absolute -inset-10 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(246, 228, 188, 0.34) 0%, rgba(183, 167, 217, 0.12) 44%, transparent 72%)',
            }}
          />
          <svg viewBox="0 0 120 120" className="relative h-full w-full drop-shadow-[0_0_24px_rgba(246,228,188,0.55)]">
            <defs>
              <linearGradient id="moonGlow" x1="20%" y1="10%" x2="80%" y2="90%">
                <stop offset="0%" stopColor="#fffaf0" />
                <stop offset="60%" stopColor="#f4dfb0" />
                <stop offset="100%" stopColor="#d9b775" />
              </linearGradient>
            </defs>
            <path
              d="M74 16a44 44 0 1 0 26 78.5A35.5 35.5 0 1 1 74 16z"
              fill="url(#moonGlow)"
            />
          </svg>
        </div>
      </div>

      {/* Drifting atmospheric clouds */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[20%] overflow-hidden opacity-40">
        <div
          className="animate-drift-mist mx-auto h-36 w-[125%] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse 35% 60% at 30% 50%, rgba(183, 167, 217, 0.16), transparent 70%), radial-gradient(ellipse 40% 55% at 72% 45%, rgba(216, 163, 173, 0.12), transparent 70%)',
          }}
        />
      </div>

      {/* Winter evening landscape with softly illuminated pathway */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[40%] sm:h-[44%]">
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="farHill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#161f3a" />
              <stop offset="100%" stopColor="#0a1122" />
            </linearGradient>
            <linearGradient id="midHill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#121a30" />
              <stop offset="100%" stopColor="#070c18" />
            </linearGradient>
            <linearGradient id="pathGlow" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stopColor="#f6e4bc" stopOpacity="0.62" />
              <stop offset="45%" stopColor="#d9924c" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#e8c987" stopOpacity="0.08" />
            </linearGradient>
            <radialGradient id="horizonLamp" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff4d6" stopOpacity="0.85" />
              <stop offset="40%" stopColor="#e8c987" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#e8c987" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft distant hill layer */}
          <path
            d="M0 245 Q240 165 510 218 T980 205 Q1220 155 1440 220 L1440 420 L0 420 Z"
            fill="url(#farHill)"
          />
          {/* Subtle winter snow rim */}
          <path
            d="M0 245 Q240 165 510 218 T980 205 Q1220 155 1440 220"
            fill="none"
            stroke="#c6c2d8"
            strokeOpacity="0.18"
            strokeWidth="2"
          />

          {/* Warm horizon lantern glow */}
          <circle cx="720" cy="238" r="95" fill="url(#horizonLamp)" />

          {/* Midground valley */}
          <path
            d="M0 295 Q360 228 720 250 Q1080 232 1440 288 L1440 420 L0 420 Z"
            fill="url(#midHill)"
          />

          {/* Illuminated curved winter pathway */}
          <path
            d="M712 246 C698 286 640 342 548 420 L892 420 C802 342 742 286 728 246 Z"
            fill="url(#pathGlow)"
          />
          {/* Tiny glowing pathway lanterns */}
          {[
            { x: 676, y: 288, r: 3.4 },
            { x: 766, y: 288, r: 3.4 },
            { x: 632, y: 332, r: 4.4 },
            { x: 810, y: 332, r: 4.4 },
            { x: 576, y: 382, r: 5.2 },
            { x: 866, y: 382, r: 5.2 },
          ].map((lamp, idx) => (
            <g key={idx}>
              <circle cx={lamp.x} cy={lamp.y} r={lamp.r * 5.2} fill="url(#horizonLamp)" opacity="0.55" />
              <circle cx={lamp.x} cy={lamp.y} r={lamp.r * 0.65} fill="#fff5d8" />
            </g>
          ))}

          {/* Delicate winter pine silhouettes flanking left & right */}
          {[
            { x: 118, y: 282, s: 1.0 },
            { x: 162, y: 294, s: 0.72 },
            { x: 245, y: 274, s: 0.86 },
            { x: 1210, y: 276, s: 0.92 },
            { x: 1268, y: 290, s: 0.68 },
            { x: 1326, y: 278, s: 1.05 },
          ].map((t, i) => (
            <g key={i} transform={`translate(${t.x} ${t.y}) scale(${t.s})`} opacity="0.82">
              <path d="M0 -64 L-18 -20 L-7 -20 L-24 14 L24 14 L7 -20 L18 -20 Z" fill="#090f1f" />
            </g>
          ))}

          {/* Gentle foreground slope */}
          <path
            d="M0 365 Q280 340 530 420 L0 420 Z M910 420 Q1160 340 1440 368 L1440 420 Z"
            fill="#070c18"
          />
        </svg>
      </div>

      {/* Tiny delicate top header label */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: opening ? 0 : 1, y: 0 }}
        transition={{ duration: 1.1, delay: 0.25 }}
        className="relative z-10 text-center"
      >
        <p className="text-[11px] font-medium tracking-[0.28em] text-[#e8c987]/80 uppercase">
          For Chandra · Winter Eve 2026
        </p>
      </motion.div>

      {/* Centerpiece: Floating 3D Glass Envelope */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex h-[280px] w-full max-w-[540px] flex-1 items-center justify-center sm:h-[360px]"
      >
        {/* Warm aura directly behind envelope */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute h-64 w-64 rounded-full blur-3xl transition-all duration-[1400ms] sm:h-80 sm:w-80 ${
            opening ? 'scale-[2.6] opacity-95' : 'scale-100 opacity-55'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(246, 228, 188, 0.45) 0%, rgba(217, 146, 76, 0.16) 45%, transparent 72%)',
          }}
        />

        {webglReady ? (
          <ErrorBoundary fallback={<GlassEnvelopeFallback opening={opening} />}>
            <Suspense fallback={<GlassEnvelopeFallback opening={opening} />}>
              <Envelope3D opening={opening} pointer={pointerRef} />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <GlassEnvelopeFallback opening={opening} />
        )}
      </motion.div>

      {/* Poetic headline & interactive button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: opening ? 0 : 1, y: opening ? 16 : 0 }}
        transition={{ duration: opening ? 0.65 : 1.15, delay: opening ? 0 : 0.45 }}
        className="relative z-10 flex flex-col items-center text-center"
      >
        <h1 className="font-editorial text-glow-warm text-3xl font-light tracking-[0.02em] text-[#f7f2e8] sm:text-5xl">
          Some moments deserve a little magic...
        </h1>
        <p className="mt-2.5 max-w-md text-sm font-light tracking-[0.06em] text-[#d5ced9]/90 sm:text-base">
          Especially the beginning of a new year.
        </p>

        <button
          type="button"
          onClick={handleOpen}
          disabled={opening}
          className="group relative mt-7 inline-flex cursor-pointer items-center gap-2.5 overflow-hidden rounded-full border border-[#e8c987]/55 bg-gradient-to-r from-[#e8c987]/18 via-[#f6e4bc]/22 to-[#d8a3ad]/18 px-8 py-3.5 text-sm font-medium tracking-[0.08em] text-[#f7f2e8] shadow-[0_18px_48px_-14px_rgba(232,201,135,0.48),inset_0_1px_0_rgba(255,250,240,0.28)] backdrop-blur-xl transition-all duration-500 hover:scale-[1.03] hover:border-[#f6e4bc]/85 hover:shadow-[0_24px_64px_-12px_rgba(232,201,135,0.65)] active:scale-[0.98] disabled:cursor-default sm:mt-8 sm:px-9 sm:py-4 sm:text-[15px]"
        >
          {/* Subtle light sweep on hover */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[#fff8e6]/30 to-transparent transition-transform duration-1000 group-hover:translate-x-full"
          />
          <span className="relative z-10">Open your little surprise ✨</span>
        </button>
      </motion.div>

      {/* Warm luminous light bloom overlay when envelope opens */}
      <AnimatePresence>
        {opening && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.05, delay: 0.72, ease: [0.4, 0, 0.2, 1] }}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-50"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, rgba(255, 246, 224, 0.96) 0%, rgba(236, 204, 142, 0.85) 38%, rgba(16, 23, 44, 0.94) 100%)',
            }}
          />
        )}
      </AnimatePresence>
    </motion.section>
  )
}
