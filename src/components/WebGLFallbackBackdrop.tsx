import { useMemo } from 'react'

/** Graceful zero-WebGL backdrop mirroring the midnight winter sky & golden glow */
export function WebGLFallbackBackdrop() {
  const stars = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        id: i,
        left: `${(i * 41.7) % 100}%`,
        top: `${(i * 23.3) % 100}%`,
        size: 1 + (i % 3) * 0.8,
        dur: `${3.2 + (i % 5) * 0.9}s`,
        delay: `${(i % 8) * 0.4}s`,
      })),
    []
  )

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 72% 16%, rgba(246, 228, 188, 0.16) 0%, rgba(183, 167, 217, 0.08) 38%, transparent 70%), radial-gradient(ellipse 70% 50% at 22% 76%, rgba(217, 146, 76, 0.12) 0%, transparent 72%)',
        }}
      />
      <div className="animate-pulse-aura absolute top-[12%] right-[12%] h-24 w-24 rounded-full bg-gradient-to-br from-[#fffaf0] via-[#f4dfb0] to-[#c99a4d] opacity-75 blur-[1px] shadow-[0_0_90px_rgba(246,228,188,0.45)] sm:h-32 sm:w-32" />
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
              '--twinkle-dur': s.dur,
              '--twinkle-delay': s.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}
