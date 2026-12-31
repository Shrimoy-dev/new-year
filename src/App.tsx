import { AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { soundEngine } from './audio/soundEngine'
import { AmbientOverlay } from './components/AmbientOverlay'
import { LoadingVeil } from './components/LoadingVeil'
import { OpeningScene } from './components/OpeningScene'
import { SoundToggle } from './components/SoundToggle'
import { StoryExperience } from './components/StoryExperience'

export function App() {
  const [booting, setBooting] = useState(true)
  const [hasOpened, setHasOpened] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setBooting(false)
    }, 950)
    return () => {
      window.clearTimeout(timer)
      soundEngine.dispose()
    }
  }, [])

  const handleOpenComplete = () => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    setHasOpened(true)
    soundEngine.playChime(0)
  }

  const handleReplayOpening = () => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    soundEngine.setOpeningMode(true)
    setHasOpened(false)
  }

  return (
    <div className="relative min-h-[100svh] bg-[#070c18] text-[#f7f2e8]">
      {/* Subtle filmic grain texture for warm tactile depth */}
      <div className="film-grain" aria-hidden="true" />

      {/* Always-accessible sound toggle (never autoplays) */}
      <SoundToggle />

      {/* Soft drifting golden fireflies & cursor-responsive particles */}
      <AmbientOverlay intensity={hasOpened ? 1 : 0.85} />

      {/* Main story mounts right after the envelope opens */}
      {hasOpened && <StoryExperience onReplayOpening={handleReplayOpening} />}

      {/* Full-screen opening envelope experience */}
      <AnimatePresence mode="wait">
        {!hasOpened && <OpeningScene key="opening" onOpenComplete={handleOpenComplete} />}
      </AnimatePresence>

      {/* Brief dreamy loading veil on initial arrival */}
      <AnimatePresence>{booting && <LoadingVeil key="booting" />}</AnimatePresence>
    </div>
  )
}

export default App
