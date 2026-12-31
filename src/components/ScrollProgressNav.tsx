export interface ChapterItem {
  id: string
  label: string
}

interface ScrollProgressNavProps {
  chapters: ChapterItem[]
  activeId: string
  onNavigate: (id: string) => void
}

export function ScrollProgressNav({
  chapters,
  activeId,
  onNavigate,
}: ScrollProgressNavProps) {
  return (
    <nav
      aria-label="Story chapters"
      className="fixed top-1/2 right-5 z-40 hidden -translate-y-1/2 flex-col items-end gap-4 md:flex lg:right-7"
    >
      {chapters.map((chapter) => {
        const isActive = chapter.id === activeId
        return (
          <button
            key={chapter.id}
            type="button"
            onClick={() => onNavigate(chapter.id)}
            aria-label={`Jump to ${chapter.label}`}
            aria-current={isActive ? 'true' : undefined}
            className="group flex cursor-pointer items-center gap-3 py-0.5"
          >
            <span
              className={`pointer-events-none text-[10px] tracking-[0.22em] uppercase transition-all duration-500 ${
                isActive
                  ? 'translate-x-0 text-[#e8c987] opacity-100'
                  : 'translate-x-2 text-[#c9c3b8]/70 opacity-0 group-hover:translate-x-0 group-hover:opacity-100'
              }`}
            >
              {chapter.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-500 ${
                isActive
                  ? 'h-2.5 w-2.5 bg-[#e8c987] shadow-[0_0_14px_rgba(232,201,135,0.85)]'
                  : 'h-1.5 w-1.5 bg-[#f7f2e8]/30 group-hover:scale-125 group-hover:bg-[#f7f2e8]/75'
              }`}
            />
          </button>
        )
      })}
    </nav>
  )
}
