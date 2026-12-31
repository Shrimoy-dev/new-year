import { motion } from 'framer-motion'

export function LoadingVeil() {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070c18]"
      aria-live="polite"
    >
      <div className="relative mb-6 flex h-16 w-16 items-center justify-center">
        <span className="absolute inset-0 rounded-full border border-[#e8c987]/25 animate-pulse-aura" />
        <span
          className="absolute inset-2 rounded-full border border-[#b7a7d9]/30 animate-spin"
          style={{ animationDuration: '8s' }}
        />
        <span className="h-2.5 w-2.5 rounded-full bg-[#f6e4bc] shadow-[0_0_24px_rgba(232,201,135,0.95)]" />
      </div>
      <p className="font-editorial text-xl italic tracking-[0.06em] text-[#f7f2e8]/80">
        Gathering a little starlight…
      </p>
    </motion.div>
  )
}
