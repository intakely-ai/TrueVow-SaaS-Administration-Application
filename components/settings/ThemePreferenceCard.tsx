`use client`

import { useTheme } from '@/lib/contexts/ThemeContext'

const OPTIONS: { id: 'light' | 'dark' | 'system'; label: string; description: string }[] = [
  { id: 'light', label: 'Light', description: 'Bright UI for well-lit environments.' },
  { id: 'dark', label: 'Dark', description: 'Low‑glare UI for long admin sessions.' },
  { id: 'system', label: 'System', description: 'Follow your OS appearance settings.' },
]

export function ThemePreferenceCard() {
  const { theme, resolvedTheme, setTheme } = useTheme()

  return (
    <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-tv-text-primary">Theme preference</h2>
      <p className="mt-1 text-xs text-tv-text-secondary">
        Choose how TrueVow Admin appears. Current effective theme:{' '}
        <span className="font-medium text-tv-text-primary">{resolvedTheme}</span>.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        {OPTIONS.map((option) => {
          const isActive = theme === option.id
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setTheme(option.id)}
              className={[
                'flex flex-col items-start rounded-lg border px-3 py-3 text-left text-xs transition-colors',
                isActive
                  ? 'border-tv-accent-primary bg-tv-accent-primary/10 text-tv-text-primary'
                  : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <span className="text-sm font-medium text-tv-text-primary">{option.label}</span>
              <span className="mt-1 text-[11px] text-tv-text-secondary">
                {option.description}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}


