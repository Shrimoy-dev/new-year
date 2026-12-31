import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { BookOpen, Sparkles } from 'lucide-react'
import { useState, type ReactNode } from 'react'

interface FinaleBookRevealProps {
  isOpen: boolean
  onOpen: () => void
  children: ReactNode
}

const BOOK_EASE = [0.64, 0.04, 0.22, 1] as const

/** Corner filigree flourish for the enchanted hardcover book */
function CornerFlourish({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none h-10 w-10 text-[#e8c987]/55 sm:h-14 sm:w-14 ${className}`}
    >
      <path
        d="M6 58V18C6 11.373 11.373 6 18 6H58"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M13 50V22C13 17.029 17.029 13 22 13H50"
        stroke="currentColor"
        strokeWidth="0.7"
        strokeOpacity="0.6"
      />
      <path
        d="M12 12L21 21M18 10C18 14.418 14.418 18 10 18"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <circle cx="22" cy="22" r="1.8" fill="currentColor" opacity="0.85" />
    </svg>
  )
}

/**
 * Wraps the final chapter in a tactile 3D enchanted hardcover folio.
 * When opened, two midnight-velvet covers and trailing vellum flyleaf pages
 * swing outward to reveal the Patronus stag, golden fireworks, and closing wish.
 */
export function FinaleBookReveal({ isOpen, onOpen, children }: FinaleBookRevealProps) {
  const prefersReduced = useReducedMotion()
  const [hovered, setHovered] = useState(false)

  return (
    <div
      className="relative flex min-h-[108svh] w-full flex-col items-center justify-between overflow-hidden"
      style={{ perspective: '2200px' }}
    >
      {/* Revealed open-book inner spread (Patronus + Fireworks + Closing Wish) */}
      <motion.div
        initial={false}
        animate={
          isOpen
            ? { opacity: 1, scale: 1 }
            : { opacity: 0.16, scale: prefersReduced ? 1 : 0.965 }
        }
        transition={{
          duration: prefersReduced ? 0.45 : 1.15,
          delay: isOpen ? (prefersReduced ? 0 : 0.22) : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={`relative flex min-h-[108svh] w-full flex-col items-center justify-between ${
          isOpen ? 'pointer-events-auto' : 'pointer-events-none select-none'
        }`}
      >
        {/* Subtle open-book golden frame edging left/right pages once revealed */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{ opacity: isOpen ? 1 : 0 }}
          transition={{ duration: 1.2, delay: isOpen ? 0.65 : 0 }}
          className="pointer-events-none absolute inset-x-3 inset-y-4 z-10 rounded-xl border border-[#e8c987]/14 sm:inset-x-8 sm:inset-y-6"
          style={{
            boxShadow:
              'inset 0 0 80px rgba(15, 28, 56, 0.35), inset 1px 0 0 rgba(232, 201, 135, 0.08), inset -1px 0 0 rgba(232, 201, 135, 0.08)',
          }}
        >
          {/* Faint center crease / spine shimmer fading delicately into the night sky */}
          <div
            className="absolute inset-y-0 left-1/2 w-[1px] -translate-x-1/2"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, rgba(232,201,135,0.16) 18%, rgba(206,232,255,0.12) 50%, rgba(232,201,135,0.16) 82%, transparent 100%)',
            }}
          />
          <CornerFlourish className="absolute top-2.5 left-2.5 opacity-60" />
          <CornerFlourish className="absolute top-2.5 right-2.5 rotate-90 opacity-60" />
          <CornerFlourish className="absolute bottom-2.5 left-2.5 -rotate-90 opacity-60" />
          <CornerFlourish className="absolute right-2.5 bottom-2.5 rotate-180 opacity-60" />
        </motion.div>

        {children}
      </motion.div>

      {/* Luminous silver-gold light burst escaping from the book spine as it opens */}
      <AnimatePresence>
        {isOpen && !prefersReduced && (
          <motion.div
            key="book-seam-burst"
            aria-hidden="true"
            initial={{ opacity: 0.9, scaleX: 0.04, scaleY: 0.9 }}
            animate={{ opacity: 0, scaleX: 1.5, scaleY: 1.15 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-y-0 left-1/2 z-40 w-[min(70vw,540px)] -translate-x-1/2"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(168, 214, 255, 0.25) 36%, rgba(255, 248, 224, 0.85) 50%, rgba(168, 214, 255, 0.25) 64%, transparent 100%)',
              filter: 'blur(18px)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Enchanted 3D Double-Cover Book Doors + Trailing Vellum Flyleaf Pages */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            key="book-cover-stage"
            className="absolute inset-0 z-30 flex items-center justify-center px-3 py-5 sm:px-8 sm:py-8"
            style={{ perspective: '2200px', transformStyle: 'preserve-3d' }}
            exit={{ opacity: 0, transition: { duration: 0.4, delay: prefersReduced ? 0.1 : 1.05 } }}
          >
            <div
              className="relative h-full min-h-[96svh] w-full max-w-6xl"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Soft floor shadow beneath the closed enchanted book */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl"
                style={{
                  boxShadow:
                    '0 40px 100px -20px rgba(0, 0, 0, 0.85), 0 0 80px -24px rgba(232, 201, 135, 0.22)',
                }}
              />

              {/* Subtle golden stacked page edges peeking along left & right sides */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2.5 -left-1.5 w-2 rounded-l-md border-l border-[#f6e4bc]/40 bg-gradient-to-r from-[#cbb488]/60 via-[#efe0be]/70 to-[#9c8660]/50"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2.5 -right-1.5 w-2 rounded-r-md border-r border-[#f6e4bc]/40 bg-gradient-to-l from-[#cbb488]/60 via-[#efe0be]/70 to-[#9c8660]/50"
              />

              {/* ===== INNER VELLUM FLYLEAF PAGES (trail behind heavy covers for realistic depth) ===== */}
              {!prefersReduced && (
                <>
                  <motion.div
                    aria-hidden="true"
                    initial={{ rotateY: 0 }}
                    exit={{
                      rotateY: -102,
                      opacity: [0.95, 0.9, 0],
                      transition: { duration: 1.05, delay: 0.12, ease: BOOK_EASE },
                    }}
                    className="pointer-events-none absolute inset-y-1.5 left-0 w-1/2 origin-left rounded-l-xl border border-[#e8c987]/28"
                    style={{
                      transformStyle: 'preserve-3d',
                      backfaceVisibility: 'hidden',
                      background:
                        'linear-gradient(90deg, #1b2440 0%, #243054 78%, #151d36 100%)',
                    }}
                  />
                  <motion.div
                    aria-hidden="true"
                    initial={{ rotateY: 0 }}
                    exit={{
                      rotateY: 102,
                      opacity: [0.95, 0.9, 0],
                      transition: { duration: 1.05, delay: 0.12, ease: BOOK_EASE },
                    }}
                    className="pointer-events-none absolute inset-y-1.5 right-0 w-1/2 origin-right rounded-r-xl border border-[#e8c987]/28"
                    style={{
                      transformStyle: 'preserve-3d',
                      backfaceVisibility: 'hidden',
                      background:
                        'linear-gradient(270deg, #1b2440 0%, #243054 78%, #151d36 100%)',
                    }}
                  />
                </>
              )}

              {/* ===== LEFT HARDCOVER DOOR ===== */}
              <motion.div
                aria-hidden="true"
                initial={{ rotateY: 0 }}
                animate={{
                  rotateY: hovered && !prefersReduced ? -6 : 0,
                }}
                exit={
                  prefersReduced
                    ? { opacity: 0, transition: { duration: 0.4 } }
                    : {
                        rotateY: -116,
                        opacity: [1, 1, 0],
                        transition: { duration: 1.18, ease: BOOK_EASE },
                      }
                }
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2 origin-left overflow-hidden rounded-l-2xl border border-r-0 border-[#e8c987]/35"
                style={{
                  transformStyle: 'preserve-3d',
                  backfaceVisibility: 'hidden',
                  background:
                    'radial-gradient(ellipse 130% 80% at 100% 50%, #1d2b52 0%, #0f1730 58%, #090e20 100%)',
                  boxShadow:
                    'inset -22px 0 42px -18px rgba(0, 0, 0, 0.72), inset 1px 1px 0 rgba(246, 228, 188, 0.22)',
                }}
              >
                {/* Embossed gold double border */}
                <div className="absolute inset-3 rounded-l-xl border border-[#e8c987]/26 sm:inset-5" />
                <div className="absolute inset-4.5 rounded-l-lg border border-[#e8c987]/12 sm:inset-7" />
                <CornerFlourish className="absolute top-3 left-3 sm:top-5 sm:left-5" />
                <CornerFlourish className="absolute bottom-3 left-3 -rotate-90 sm:bottom-5 sm:left-5" />
                {/* Subtle velvet diagonal sheen */}
                <div
                  className="absolute inset-0 opacity-25"
                  style={{
                    background:
                      'linear-gradient(125deg, rgba(246, 228, 188, 0.14) 0%, transparent 42%, rgba(160, 210, 255, 0.08) 100%)',
                  }}
                />
                {/* Faint silver-gold book spine line */}
                <div className="absolute inset-y-0 right-0 w-[2px] bg-gradient-to-b from-transparent via-[#f6e4bc]/55 to-transparent" />
              </motion.div>

              {/* ===== RIGHT HARDCOVER DOOR ===== */}
              <motion.div
                aria-hidden="true"
                initial={{ rotateY: 0 }}
                animate={{
                  rotateY: hovered && !prefersReduced ? 6 : 0,
                }}
                exit={
                  prefersReduced
                    ? { opacity: 0, transition: { duration: 0.4 } }
                    : {
                        rotateY: 116,
                        opacity: [1, 1, 0],
                        transition: { duration: 1.18, ease: BOOK_EASE },
                      }
                }
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-y-0 right-0 w-1/2 origin-right overflow-hidden rounded-r-2xl border border-l-0 border-[#e8c987]/35"
                style={{
                  transformStyle: 'preserve-3d',
                  backfaceVisibility: 'hidden',
                  background:
                    'radial-gradient(ellipse 130% 80% at 0% 50%, #1d2b52 0%, #0f1730 58%, #090e20 100%)',
                  boxShadow:
                    'inset 22px 0 42px -18px rgba(0, 0, 0, 0.72), inset -1px 1px 0 rgba(246, 228, 188, 0.22)',
                }}
              >
                <div className="absolute inset-3 rounded-r-xl border border-[#e8c987]/26 sm:inset-5" />
                <div className="absolute inset-4.5 rounded-r-lg border border-[#e8c987]/12 sm:inset-7" />
                <CornerFlourish className="absolute top-3 right-3 rotate-90 sm:top-5 sm:right-5" />
                <CornerFlourish className="absolute right-3 bottom-3 rotate-180 sm:right-5 sm:bottom-5" />
                <div
                  className="absolute inset-0 opacity-25"
                  style={{
                    background:
                      'linear-gradient(235deg, rgba(246, 228, 188, 0.14) 0%, transparent 42%, rgba(160, 210, 255, 0.08) 100%)',
                  }}
                />
                <div className="absolute inset-y-0 left-0 w-[2px] bg-gradient-to-b from-transparent via-[#f6e4bc]/55 to-transparent" />
              </motion.div>

              {/* Center seam glow inviting the user to part the book */}
              <motion.div
                aria-hidden="true"
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
                animate={{ opacity: hovered ? 0.95 : 0.45 }}
                transition={{ duration: 0.45 }}
                className="pointer-events-none absolute inset-y-8 left-1/2 w-10 -translate-x-1/2 blur-xl"
                style={{
                  background:
                    'linear-gradient(180deg, transparent 0%, rgba(206, 232, 255, 0.45) 35%, rgba(246, 228, 188, 0.65) 50%, rgba(206, 232, 255, 0.45) 65%, transparent 100%)',
                }}
              />

              {/* ===== INTERACTIVE CENTER EMBLEM / CLASP (Click anywhere on cover to open!) ===== */}
              <motion.button
                type="button"
                onClick={onOpen}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                onFocus={() => setHovered(true)}
                onBlur={() => setHovered(false)}
                exit={{
                  opacity: 0,
                  scale: prefersReduced ? 1 : 0.88,
                  transition: { duration: 0.28, ease: 'easeIn' },
                }}
                aria-label="Open the final chapter book"
                className="group absolute inset-0 z-10 flex cursor-pointer flex-col items-center justify-center rounded-2xl px-6 text-center focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-[#e8c987]"
              >
                {/* Luminous crescent & book seal */}
                <motion.div
                  animate={
                    prefersReduced
                      ? undefined
                      : hovered
                        ? { scale: 1.06 }
                        : { scale: [1, 1.03, 1] }
                  }
                  transition={
                    hovered
                      ? { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
                      : { duration: 4.4, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="relative mb-7 flex h-24 w-24 items-center justify-center rounded-full border border-[#e8c987]/55 bg-[#0b1328]/85 shadow-[0_0_52px_-8px_rgba(232,201,135,0.45),inset_0_0_24px_rgba(200,232,255,0.18)] backdrop-blur-md sm:h-28 sm:w-28"
                >
                  <div className="absolute inset-2 rounded-full border border-[#cfe8ff]/30" />
                  <BookOpen className="h-9 w-9 text-[#f6e4bc] drop-shadow-[0_0_16px_rgba(232,201,135,0.75)] transition-transform duration-500 group-hover:scale-110 sm:h-10 sm:w-10" />
                  <Sparkles className="absolute -top-1 -right-1 h-4.5 w-4.5 text-[#d8f0ff] drop-shadow-[0_0_8px_rgba(200,232,255,0.9)]" />
                </motion.div>

                <span className="text-[11px] font-medium tracking-[0.34em] text-[#e8c987]/88 uppercase sm:text-xs">
                  Final Chapter · 2027
                </span>

                <h2 className="font-editorial text-champagne-gradient text-glow-warm mt-4 text-4xl leading-[1.15] font-normal sm:text-6xl">
                  A Beautiful Beginning
                </h2>

                <div className="hairline-gold my-6 w-32 sm:my-7 sm:w-44" />

                <p className="max-w-md text-sm leading-relaxed font-light text-[#e6edf8]/82 sm:text-base">
                  A quiet promise waits inside these pages — lit by golden wishes and a
                  familiar silver light.
                </p>

                <span className="glass-pill mt-9 inline-flex items-center gap-2.5 rounded-full border-[#e8c987]/45 px-6 py-3 text-xs font-medium tracking-[0.24em] text-[#f6e4bc] uppercase shadow-[0_12px_36px_-12px_rgba(232,201,135,0.4)] transition-all duration-500 group-hover:border-[#f6e4bc]/80 group-hover:bg-[#1a284c]/75 group-hover:shadow-[0_12px_40px_-8px_rgba(206,232,255,0.38)]">
                  <BookOpen className="h-3.5 w-3.5" />
                  Open the book
                </span>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
