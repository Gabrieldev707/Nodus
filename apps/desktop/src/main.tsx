import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './App.js'
import { initializeLocalePreference } from './i18n/i18n.js'
import './styles.css'
import { applyAppearance, browserPreferenceStorage, readAppearance } from './appearance/appearance.js'

applyAppearance(document.documentElement, readAppearance(browserPreferenceStorage).settings, window.matchMedia('(prefers-color-scheme: dark)').matches)
document.documentElement.dataset['platform'] = window.nodus?.runtime.platform ?? 'preview'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Nodus renderer root was not found')
}

async function mount() {
await initializeLocalePreference()
createRoot(root!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
}
void mount()

import './appearance/polish.css'

import './appearance/connections-polish.css'

import './appearance/targeted-product-pass.css'
