import { useEffect, useLayoutEffect, useState } from 'react'
import { applyAppearance, browserPreferenceStorage, readAppearance, saveAppearance, type AppearanceSettings } from './appearance.js'

export function useAppearance() {
  const [initial] = useState(() => readAppearance(browserPreferenceStorage))
  const [settings, setSettings] = useState(initial.settings)
  const [error, setError] = useState(initial.persistenceError)
  const [osDark, setOsDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const [chromeError, setChromeError] = useState<string | null>(null)
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const changed = () => setOsDark(query.matches)
    changed()
    query.addEventListener('change', changed)
    return () => query.removeEventListener('change', changed)
  }, [])
  useLayoutEffect(() => {
    const theme = applyAppearance(document.documentElement, settings, osDark)
    let current = true
    const bridge = window.nodus?.appearance
    if (bridge) void bridge.apply(theme).then(() => { if (current) setChromeError(null) }).catch(() => { if (current) setChromeError('Native window appearance could not be updated.') })
    return () => { current = false }
  }, [settings, osDark])
  const update = (patch: Partial<AppearanceSettings>) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    setError(saveAppearance(browserPreferenceStorage, next))
  }
  return { settings, update, error: error ?? chromeError, osDark }
}
