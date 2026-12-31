import { Volume2, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'

export function SoundToggle() {
  const [enabled, setEnabled] = useState(soundEngine.isEnabled())
  const [hasInteracted, setHasInteracted] = useState(false)

  useEffect(() => {
    return soundEngine.subscribe((state) => {
      setEnabled(state)
    })
  }, [])

  const handleToggle = () => {
    setHasInteracted(true)
    soundEngine.toggle()
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute ambient sound' : 'Enable ambient sound'}
      className="group glass-pill fixed top-5 right-5 z-50 flex cursor-pointer items-center gap-2.5 rounded-full px-3.5 py-2 text-xs font-medium tracking-[0.14em] text-[#f7f2e8]/90 uppercase transition-all duration-500 hover:border-[#e8c987]/50 hover:bg-[#131d38]/75 sm:top-6 sm:right-7 sm:px-4 sm:py-2.5"
    >
      {/* Subtle pulsing ring before user enables sound once */}
      {!hasInteracted && !enabled && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-0.5 rounded-full border border-[#e8c987]/40 opacity-60 animate-ping"
          style={{ animationDuration: '3.2s' }}
        />
      )}

      {enabled ? (
        <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden="true">
          {[0, 0.25, 0.5, 0.15].map((delay, i) => (
            <span
              key={i}
              className="w-[2px] rounded-full bg-[#e8c987]"
              style={{
                height: '100%',
                transformOrigin: 'bottom',
                animation: `soundBar ${0.9 + i * 0.18}s ease-in-out ${delay}s infinite`,
              }}
            />
          ))}
        </span>
      ) : (
        <VolumeX className="h-3.5 w-3.5 text-[#c9c3b8] transition-colors group-hover:text-[#e8c987]" />
      )}

      <span className="hidden sm:inline">
        {enabled ? 'Sound On' : 'Sound Off'}
      </span>

      {enabled && (
        <Volume2 className="h-3.5 w-3.5 text-[#e8c987] sm:hidden" />
      )}
    </button>
  )
}
