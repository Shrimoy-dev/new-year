import { motion, useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  BookOpen,
  ChevronDown,
  Coffee,
  Flower2,
  Heart,
  Home,
  MessageCircleHeart,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import type { LittleThingKey } from '../three/LittleThings3D'
import { detectWebGLSupport } from '../utils/webgl'
import { ErrorBoundary } from './ErrorBoundary'
import { FinaleBookReveal } from './FinaleBookReveal'
import { FireworksCanvas } from './FireworksCanvas'
import { PatronusStag } from './PatronusStag'
import { ScrollProgressNav, type ChapterItem } from './ScrollProgressNav'
import { WebGLFallbackBackdrop } from './WebGLFallbackBackdrop'

gsap.registerPlugin(ScrollTrigger)

const WorldCanvas = lazy(() => import('../three/WorldCanvas'))
const LittleThings3D = lazy(() => import('../three/LittleThings3D'))

interface StoryExperienceProps {
  onReplayOpening: () => void
}

const CHAPTERS: ChapterItem[] = [
  { id: 'hero', label: '2027' },
  { id: 'wish', label: 'A Little Wish' },
  { id: 'little-things', label: 'Little Things' },
  { id: 'possibilities', label: 'Possibilities' },
  { id: 'heartfelt', label: 'Heartfelt Wish' },
  { id: 'finale', label: 'Beginning' },
]

interface LittleThingMeta {
  key: LittleThingKey
  title: string
  note: string
  showcaseLabel: string
  showcaseQuote: string
  icon: typeof Sparkles
  accent: string
}

const LITTLE_THINGS: LittleThingMeta[] = [
  {
    key: 'laughter',
    title: 'Unexpected laughter',
    note: 'The kind that catches you off guard and makes the whole evening glow.',
    showcaseLabel: 'Pure light',
    showcaseQuote:
      'May your days echo with inside jokes, bright eyes, and joy that arrives without warning.',
    icon: Sparkles,
    accent: 'from-[#f6e4bc]/25 to-[#d9924c]/10',
  },
  {
    key: 'places',
    title: 'Familiar places',
    note: 'Quiet corners that wrap around you like a warm coat in winter.',
    showcaseLabel: 'Soft sanctuary',
    showcaseQuote:
      'May every return feel like exhaling — where the light falls just the way you love it.',
    icon: Home,
    accent: 'from-[#d9924c]/22 to-[#b7a7d9]/12',
  },
  {
    key: 'conversations',
    title: 'Lovely conversations',
    note: 'Hours that dissolve effortlessly over stories, warmth, and honesty.',
    showcaseLabel: 'Unrushed hours',
    showcaseQuote:
      'Here is to talks that drift past midnight and leave your heart a little lighter.',
    icon: MessageCircleHeart,
    accent: 'from-[#b7a7d9]/25 to-[#d8a3ad]/14',
  },
  {
    key: 'food',
    title: 'Favourite food',
    note: 'Comforting plates, rising steam, and small rituals worth savouring.',
    showcaseLabel: 'Warm rituals',
    showcaseQuote:
      'First sips, late-night cravings, and flavours that always taste a little like home.',
    icon: Coffee,
    accent: 'from-[#e8c987]/24 to-[#d8a3ad]/10',
  },
  {
    key: 'days',
    title: 'Days that turn out better than expected',
    note: 'Soft surprises waiting quietly behind ordinary mornings.',
    showcaseLabel: 'Gentle wonder',
    showcaseQuote:
      'For plans that shift into something sweeter, and golden skies you never saw coming.',
    icon: Sun,
    accent: 'from-[#d8a3ad]/24 to-[#f6e4bc]/16',
  },
]

const easeLux = [0.22, 1, 0.36, 1] as const

export function StoryExperience({ onReplayOpening }: StoryExperienceProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef(0)
  const pointerRef = useRef({ x: 0, y: 0 })
  const littleThingsSectionRef = useRef<HTMLElement>(null)

  const [webglReady] = useState(() => detectWebGLSupport())
  const [activeChapter, setActiveChapter] = useState('hero')
  const [activeThing, setActiveThing] = useState<LittleThingKey>('laughter')
  const [showLittleThings3D, setShowLittleThings3D] = useState(false)
  const [finaleVisible, setFinaleVisible] = useState(false)
  const [finaleBookOpen, setFinaleBookOpen] = useState(false)
  const [patronusPulse, setPatronusPulse] = useState(0)
  const finaleTimersRef = useRef<number[]>([])

  const lastChimedChapter = useRef<string>('hero')
  const prefersReduced = useReducedMotion()

  // Clean up any pending finale reveal timers on unmount
  useEffect(() => {
    const timers = finaleTimersRef.current
    return () => {
      timers.forEach((id) => window.clearTimeout(id))
    }
  }, [])

  const handleOpenFinaleBook = () => {
    if (finaleBookOpen) return
    setFinaleBookOpen(true)
    soundEngine.playPageTurn()
    finaleTimersRef.current.push(
      window.setTimeout(() => {
        setFinaleVisible(true)
        soundEngine.playFinaleBell()
        soundEngine.playPatronusShimmer()
      }, 420)
    )
  }

  const handleCloseFinaleBook = () => {
    finaleTimersRef.current.forEach((id) => window.clearTimeout(id))
    finaleTimersRef.current = []
    setFinaleBookOpen(false)
    setFinaleVisible(false)
    soundEngine.playPageTurn()
  }

  // Pointer parallax passed into the 3D scene via ref (zero re-renders)
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointerRef.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [])

  // Mount Little Things 3D canvas lazily only while scrolled near Section 2
  useEffect(() => {
    const el = littleThingsSectionRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setShowLittleThings3D(true)
        })
      },
      { rootMargin: '260px 0px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  // GSAP ScrollTrigger orchestration: tracks global progress, active chapter chimes, and subtle parallax
  useEffect(() => {
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.4,
        onUpdate: (self) => {
          scrollRef.current = self.progress
        },
      })

      CHAPTERS.forEach((chapter, idx) => {
        const el = document.getElementById(chapter.id)
        if (!el) return
        ScrollTrigger.create({
          trigger: el,
          start: 'top 52%',
          end: 'bottom 48%',
          onEnter: () => {
            setActiveChapter(chapter.id)
            if (lastChimedChapter.current !== chapter.id) {
              lastChimedChapter.current = chapter.id
              if (chapter.id === 'finale') {
                // Keep the enchanted book calmly closed until opened; only chime softly on arrival
                soundEngine.playChime(idx)
              } else {
                soundEngine.playChime(idx)
              }
            }
          },
          onEnterBack: () => {
            setActiveChapter(chapter.id)
          },
        })
      })

      // Gentle editorial vertical parallax on section eyebrows / poetic quotes
      if (!prefersReduced) {
        gsap.utils.toArray<HTMLElement>('[data-parallax-y]').forEach((el) => {
          const amount = Number(el.dataset.parallaxY || 32)
          gsap.fromTo(
            el,
            { y: amount },
            {
              y: -amount,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.7,
              },
            }
          )
        })
      }
    }, containerRef)

    return () => ctx.revert()
  }, [prefersReduced])

  // Gentle auto-cycle hint on Little Things desktop when idle? Keep user-controlled for calm elegance.
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' })
    }
  }

  const currentThing = LITTLE_THINGS.find((t) => t.key === activeThing) || LITTLE_THINGS[0]

  return (
    <div ref={containerRef} className="relative min-h-screen w-full overflow-x-clip">
      {/* Subtle dynamic background gradient atmosphere blending midnight, lavender, rose & amber */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 60% at 50% 0%, #172342 0%, #0a1122 52%, #070c18 100%)',
        }}
      />

      {/* Single persistent shared 3D universe background (with WebGL fallback) */}
      {webglReady ? (
        <ErrorBoundary fallback={<WebGLFallbackBackdrop />}>
          <Suspense fallback={<WebGLFallbackBackdrop />}>
            <WorldCanvas scrollRef={scrollRef} pointerRef={pointerRef} />
          </Suspense>
        </ErrorBoundary>
      ) : (
        <WebGLFallbackBackdrop />
      )}

      {/* Minimal top-left monogram */}
      <header className="pointer-events-none fixed top-5 left-5 z-40 sm:top-6 sm:left-7">
        <p className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[11px] font-medium tracking-[0.22em] text-[#f7f2e8]/85 uppercase sm:px-4 sm:py-2.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#e8c987] shadow-[0_0_10px_rgba(232,201,135,0.9)]" />
          For Chandra · 2027
        </p>
      </header>

      {/* Right-edge chapter progress dots */}
      <ScrollProgressNav
        chapters={CHAPTERS}
        activeId={activeChapter}
        onNavigate={scrollToSection}
      />

      <main className="relative z-20">
        {/* ================= HERO — MAIN GREETING ================= */}
        <section
          id="hero"
          className="relative flex min-h-[100svh] flex-col items-center justify-center px-6 py-28 text-center"
        >
          {/* Soft readability halo behind hero typography */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-[420px] w-[min(92vw,760px)] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(ellipse, rgba(7, 12, 24, 0.56) 0%, rgba(16, 23, 44, 0.28) 54%, transparent 78%)',
            }}
          />

          <div className="relative z-10 mx-auto max-w-4xl">
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.0, delay: 0.2, ease: easeLux }}
              className="mb-6 text-[11px] font-medium tracking-[0.34em] text-[#e8c987]/90 uppercase sm:text-xs"
            >
              A New Year Wish · January 1, 2027
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.2, delay: 0.42, ease: easeLux }}
              className="font-editorial text-champagne-gradient text-glow-warm text-5xl leading-[1.08] font-normal tracking-[0.01em] sm:text-7xl lg:text-[5.5rem]"
            >
              Happy New Year,
              <br />
              <span className="italic">Chandra!</span>{' '}
              <span className="inline-block text-[#f6e4bc] not-italic" aria-hidden="true">
                ✨
              </span>
            </motion.h1>

            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 1.1, delay: 0.78, ease: easeLux }}
              className="hairline-gold mx-auto my-8 w-36 sm:my-10 sm:w-48"
            />

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.15, delay: 0.92, ease: easeLux }}
              className="mx-auto max-w-2xl text-base leading-[1.85] font-light tracking-[0.02em] text-[#f7f2e8]/90 sm:text-xl sm:leading-[1.9]"
            >
              May 2027 bring you beautiful surprises, quiet happiness, endless reasons
              to smile, and countless moments worth remembering.
            </motion.p>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1.1, delay: 1.45 }}
              className="mt-14 flex flex-col items-center gap-3"
            >
              <button
                type="button"
                onClick={() => scrollToSection('wish')}
                className="group flex cursor-pointer flex-col items-center gap-2 text-[11px] tracking-[0.26em] text-[#e8c987]/80 uppercase transition-colors hover:text-[#f6e4bc]"
              >
                <span>Begin the story</span>
                <ChevronDown className="h-4 w-4 animate-bounce opacity-80" />
              </button>
            </motion.div>
          </div>
        </section>

        {/* ================= SECTION 1 — A LITTLE WISH ================= */}
        <section
          id="wish"
          className="relative flex min-h-[100svh] flex-col items-center justify-center px-6 py-28"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 68% 48% at 50% 52%, rgba(217, 146, 76, 0.14) 0%, rgba(183, 167, 217, 0.06) 46%, transparent 76%)',
            }}
          />

          <motion.div
            data-parallax-y="26"
            initial={{ opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 1.15, ease: easeLux }}
            className="glass-dream relative z-10 mx-auto max-w-3xl rounded-[2rem] px-8 py-14 text-center sm:px-14 sm:py-20"
          >
            <span className="mb-6 inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.3em] text-[#e8c987]/90 uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Chapter I · A little wish
            </span>

            <h2 className="font-editorial text-moon-gradient text-3xl leading-[1.32] font-light sm:text-5xl sm:leading-[1.28]">
              &ldquo;Another year begins, bringing with it another collection of
              possibilities.&rdquo;
            </h2>

            <div className="hairline-gold mx-auto mt-9 w-24" />
            <p className="mt-6 text-sm font-light tracking-[0.06em] text-[#d4ced9]/80 sm:text-base">
              Fresh mornings, quiet wonder, and warm light waiting along the path ahead.
            </p>
          </motion.div>
        </section>

        {/* ================= SECTION 2 — LITTLE THINGS ================= */}
        <section
          id="little-things"
          ref={littleThingsSectionRef}
          className="relative flex min-h-[110svh] flex-col items-center justify-center px-6 py-28"
        >
          <div className="relative z-10 mx-auto w-full max-w-6xl">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 1.05, ease: easeLux }}
              className="mx-auto max-w-3xl text-center"
            >
              <span className="mb-5 inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.3em] text-[#e8c987]/90 uppercase">
                <Flower2 className="h-3.5 w-3.5" />
                Chapter II · Little things
              </span>

              <h2 className="font-editorial text-glow-warm text-3xl leading-[1.35] font-light text-[#f7f2e8] sm:text-5xl">
                May you find happiness in the little things
              </h2>

              <p className="mt-6 text-base leading-[1.85] font-light text-[#e3dce5]/90 sm:text-lg">
                &ldquo;May you find happiness in the little things: unexpected laughter,
                familiar places, lovely conversations, favourite food, and days that turn
                out better than expected.&rdquo;
              </p>
            </motion.div>

            {/* Interactive sculptural 3D showcase + refined selector cards */}
            <div className="mt-14 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              {/* Left / Top: Live 3D floating sculptural object */}
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 1.1, ease: easeLux }}
                className="relative lg:col-span-6"
              >
                <div className="glass-dream relative flex aspect-[4/3.6] w-full flex-col items-center justify-center overflow-hidden rounded-[2rem] p-6">
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${currentThing.accent} opacity-75 transition-all duration-700`}
                  />

                  <div className="relative h-full w-full">
                    {webglReady && showLittleThings3D ? (
                      <ErrorBoundary
                        fallback={
                          <div className="flex h-full w-full items-center justify-center">
                            <currentThing.icon className="h-24 w-24 text-[#f6e4bc]/80 drop-shadow-[0_0_32px_rgba(232,201,135,0.5)]" />
                          </div>
                        }
                      >
                        <Suspense
                          fallback={
                            <div className="flex h-full w-full items-center justify-center">
                              <span className="h-12 w-12 rounded-full border border-[#e8c987]/35 animate-pulse-aura" />
                            </div>
                          }
                        >
                          <LittleThings3D active={activeThing} />
                        </Suspense>
                      </ErrorBoundary>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <currentThing.icon className="h-24 w-24 text-[#f6e4bc]/80 drop-shadow-[0_0_32px_rgba(232,201,135,0.5)]" />
                      </div>
                    )}
                  </div>

                  {/* Distinct poetic reflection inside showcase (avoids repeating the list card) */}
                  <div className="relative z-10 mt-2 max-w-md text-center">
                    <p className="text-[10px] font-medium tracking-[0.28em] text-[#e8c987]/88 uppercase sm:text-[11px]">
                      {currentThing.showcaseLabel}
                    </p>
                    <p className="font-editorial mt-2 text-xl leading-[1.4] italic font-normal text-[#f7f2e8]/95 sm:text-2xl">
                      &ldquo;{currentThing.showcaseQuote}&rdquo;
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Right: Poetic interactive moment list */}
              <div className="flex flex-col gap-3.5 lg:col-span-6">
                {LITTLE_THINGS.map((item, idx) => {
                  const Icon = item.icon
                  const isActive = item.key === activeThing
                  return (
                    <motion.button
                      key={item.key}
                      type="button"
                      initial={{ opacity: 0, x: 24 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.75, delay: idx * 0.08, ease: easeLux }}
                      onClick={() => {
                        setActiveThing(item.key)
                        soundEngine.playSparkle()
                      }}
                      onMouseEnter={() => setActiveThing(item.key)}
                      aria-pressed={isActive}
                      className={`group flex w-full cursor-pointer items-start gap-4 rounded-2xl border p-4 text-left backdrop-blur-lg transition-all duration-500 sm:p-5 ${
                        isActive
                          ? 'border-[#e8c987]/55 bg-[#15203c]/68 shadow-[0_18px_42px_-16px_rgba(232,201,135,0.28)]'
                          : 'border-[#f7f2e8]/10 bg-[#0b1224]/38 hover:border-[#e8c987]/32 hover:bg-[#111a34]/55'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all duration-500 ${
                          isActive
                            ? 'border-[#e8c987]/55 bg-[#e8c987]/18 text-[#f6e4bc]'
                            : 'border-[#f7f2e8]/14 bg-[#f7f2e8]/5 text-[#c9c3b8] group-hover:text-[#e8c987]'
                        }`}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <span>
                        <span
                          className={`font-editorial block text-xl transition-colors sm:text-2xl ${
                            isActive ? 'text-[#f6e4bc]' : 'text-[#f7f2e8]/88'
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="mt-1 block text-xs leading-relaxed font-light text-[#cfc9d4]/82 sm:text-sm">
                          {item.note}
                        </span>
                      </span>
                    </motion.button>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ================= SECTION 3 — A UNIVERSE OF POSSIBILITIES ================= */}
        <section
          id="possibilities"
          className="relative flex min-h-[110svh] flex-col items-center justify-center px-6 py-28 text-center"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 65% 50% at 50% 50%, rgba(183, 167, 217, 0.14) 0%, rgba(16, 23, 44, 0.18) 48%, transparent 78%)',
            }}
          />

          <motion.div
            data-parallax-y="22"
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 1.2, ease: easeLux }}
            className="relative z-10 mx-auto max-w-3xl"
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#b7a7d9]/30 bg-[#0b1224]/48 px-4 py-1.5 text-[11px] font-medium tracking-[0.28em] text-[#d8ccf0] uppercase backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-[#e8c987]" />
              Chapter III · A universe of possibilities
            </div>

            <h2 className="font-editorial text-glow-warm text-3xl leading-[1.34] font-light text-[#f7f2e8] sm:text-5xl lg:text-[3.4rem]">
              May the coming year surprise you in the most wonderful ways.
            </h2>

            <p className="mx-auto mt-8 max-w-2xl text-base leading-[1.9] font-light text-[#e8e1ec]/92 sm:text-xl">
              &ldquo;May new doors open, dreams take shape, and beautiful adventures find
              their way to you.&rdquo;
            </p>

            <p className="mt-8 text-xs tracking-[0.22em] text-[#e8c987]/75 uppercase">
              Watch the crescent constellation gather behind the stars as you scroll
            </p>
          </motion.div>
        </section>

        {/* ================= SECTION 4 — A HEARTFELT WISH ================= */}
        <section
          id="heartfelt"
          className="relative flex min-h-[105svh] flex-col items-center justify-center px-6 py-28"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 75% 58% at 50% 50%, rgba(217, 146, 76, 0.19) 0%, rgba(216, 163, 173, 0.11) 42%, transparent 78%)',
            }}
          />

          <motion.div
            data-parallax-y="20"
            initial={{ opacity: 0, y: 34 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 1.2, ease: easeLux }}
            className="glass-dream relative z-10 mx-auto max-w-3xl rounded-[2.2rem] px-8 py-14 text-center sm:px-14 sm:py-20"
          >
            <span className="mb-6 inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.3em] text-[#f0c8a8] uppercase">
              <Heart className="h-3.5 w-3.5 text-[#d8a3ad]" />
              Chapter IV · A heartfelt wish
            </span>

            <h2 className="font-editorial text-glow-warm text-3xl leading-[1.36] font-light text-[#f7f2e8] sm:text-5xl">
              Whatever this year brings, I hope it is kind to you.
            </h2>

            <div className="hairline-gold mx-auto my-8 w-28" />

            <p className="mx-auto max-w-2xl text-base leading-[1.9] font-light text-[#f2eae0]/92 sm:text-xl">
              &ldquo;I hope you find reasons to smile even on ordinary days, and that life
              gives you more beautiful moments than you could ever count.&rdquo;
            </p>
          </motion.div>
        </section>

        {/* ================= FINAL SECTION — A BEAUTIFUL BEGINNING (ENCHANTED BOOK) ================= */}
        <section
          id="finale"
          className="relative flex min-h-[108svh] flex-col items-center justify-between overflow-hidden text-center"
        >
          {/* Deep luminous night sky veil for finale fireworks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(7, 12, 24, 0.08) 0%, rgba(7, 12, 24, 0.62) 40%, rgba(5, 8, 17, 0.88) 100%)',
            }}
          />

          <FinaleBookReveal isOpen={finaleBookOpen} onOpen={handleOpenFinaleBook}>
            {/* Interactive golden fireworks canvas */}
            <FireworksCanvas
              active={finaleVisible}
              onBloom={() => {
                setPatronusPulse((n) => n + 1)
                soundEngine.playPatronusShimmer()
              }}
            />

            {/* Spacer to let the fireworks bloom proudly in the upper night sky */}
            <div className="relative z-20 px-6 pt-24 sm:pt-28">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#c9e6ff]/30 bg-[#0b1224]/48 px-4 py-1.5 text-[11px] font-medium tracking-[0.3em] text-[#d8eeff]/92 uppercase backdrop-blur-md">
                A beautiful beginning
              </span>
            </div>

            <motion.div
              initial={false}
              animate={finaleBookOpen ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
              transition={{ duration: 1.35, delay: finaleBookOpen ? 0.45 : 0, ease: easeLux }}
              className="pointer-events-none relative z-20 mx-auto my-auto flex w-full max-w-4xl flex-col items-center px-6 py-6 sm:py-8"
            >
              {/* Ethereal silver-blue Patronus stag (Prisoner of Azkaban inspired) */}
              <div className="relative -mb-4 w-full sm:-mb-6">
                <PatronusStag active={finaleVisible} pulseCount={patronusPulse} />
              </div>

              <h2 className="font-editorial text-champagne-gradient text-glow-warm relative z-10 text-4xl leading-[1.16] font-normal sm:text-6xl lg:text-7xl">
                Here&rsquo;s to a beautiful 2027,
                <br />
                <span className="italic">Deerest Deer.</span>
              </h2>

              <div className="hairline-gold mx-auto my-7 w-36 sm:my-8" />

              <p className="mx-auto max-w-xl text-base leading-[1.9] font-light tracking-[0.03em] text-[#f7f2e8]/92 sm:text-xl">
                Stay happy. Keep shining. And never stop being wonderfully you.{' '}
                <span aria-label="heart" role="img">
                  ❤️
                </span>
              </p>

              <p className="mt-7 text-[11px] tracking-[0.24em] text-[#cfe8ff]/75 uppercase">
                Tap anywhere in the night sky to bloom a wish &amp; summon the silver light
              </p>
            </motion.div>

            {/* Subtle luxury footer & replay controls */}
            <footer className="relative z-20 flex flex-col items-center gap-5 px-6 pt-8 pb-12">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleCloseFinaleBook}
                  className="glass-pill group inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs tracking-[0.18em] text-[#d8eeff]/85 uppercase transition-all duration-500 hover:border-[#c9e6ff]/55 hover:text-white"
                >
                  <BookOpen className="h-3.5 w-3.5 transition-transform duration-500 group-hover:scale-105" />
                  Close book
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSparkle()
                    onReplayOpening()
                  }}
                  className="glass-pill group inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs tracking-[0.18em] text-[#f7f2e8]/85 uppercase transition-all duration-500 hover:border-[#e8c987]/55 hover:text-[#f6e4bc]"
                >
                  <RotateCcw className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-rotate-45" />
                  Open envelope again
                </button>
              </div>

              <p className="font-editorial text-base italic tracking-[0.04em] text-[#d6cfe0]/78 sm:text-lg">
                Made with a little warmth and lots of good wishes.
              </p>
            </footer>
          </FinaleBookReveal>
        </section>
      </main>
    </div>
  )
}
