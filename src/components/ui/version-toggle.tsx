import { useState } from 'react'

/**
 * A small switch at the foot of the screen between the two presentations:
 * V1 in bottle green, ivory and gold set in Newsreader; V2 in monochrome,
 * set in Manrope with Instrument Serif headings and black and white
 * photography. The choice is remembered and the page reloads into it.
 */
export function VersionToggle() {
  const [theme] = useState(() => (typeof document !== 'undefined' ? document.documentElement.dataset.theme || 'v1' : 'v1'))
  const next = theme === 'v2' ? 'v1' : 'v2'
  const go = () => {
    localStorage.setItem('sb-theme', next)
    window.scrollTo(0, 0)
    window.location.reload()
  }
  return (
    <button
      type="button"
      onClick={go}
      aria-label={`Switch to ${next.toUpperCase()}`}
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full border border-ivory/30 bg-green-950/70 px-4 py-2 text-[14px] text-ivory backdrop-blur-md transition-colors hover:border-ivory hover:bg-ivory hover:text-green-950 md:bottom-6 md:right-6"
    >
      <span className="opacity-60">{theme.toUpperCase()}</span>
      <span aria-hidden="true" className="h-3 w-px bg-current opacity-40" />
      <span>See {next.toUpperCase()}</span>
    </button>
  )
}
