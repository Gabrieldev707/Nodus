// Pure design data shared by native chrome and renderer; no Electron capability.
export const themePalettes = {
  light: {
    background: '#ffffff', canvas: '#ffffff', 'canvas-dot': '#465469', surface: '#f7f7f7', 'surface-secondary': '#eeeeee',
    border: '#dedede', 'border-strong': '#888888', text: '#171717', 'text-secondary': '#525252',
    'text-muted': '#666666', hover: '#ebebeb', selected: '#e3e3e3',
    running: '#28753e', waiting: '#805610', blocked: '#984414', failed: '#b02e35',
    'path-blue': '#30649c', 'path-green': '#28753e', 'path-amber': '#805610', 'path-purple': '#76529e', 'path-neutral': '#666666',
  },
  graphite: {
    background: '#181818', canvas: '#181818', 'canvas-dot': '#9ca6b4', surface: '#202020', 'surface-secondary': '#292929',
    border: '#363636', 'border-strong': '#777777', text: '#f2f2f2', 'text-secondary': '#c0c0c0',
    'text-muted': '#a3a3a3', hover: '#303030', selected: '#383838',
    running: '#7dca91', waiting: '#dfb76a', blocked: '#e59a6b', failed: '#ef8a91',
    'path-blue': '#83b6e1', 'path-green': '#7dca91', 'path-amber': '#dfb76a', 'path-purple': '#b49bdc', 'path-neutral': '#a3a3a3',
  },
  'true-black': {
    background: '#000000', canvas: '#000000', 'canvas-dot': '#b1bac8', surface: '#101010', 'surface-secondary': '#1b1b1b',
    border: '#2b2b2b', 'border-strong': '#707070', text: '#f5f5f5', 'text-secondary': '#c3c3c3',
    'text-muted': '#a3a3a3', hover: '#242424', selected: '#303030',
    running: '#7dca91', waiting: '#dfb76a', blocked: '#e59a6b', failed: '#ef8a91',
    'path-blue': '#83b6e1', 'path-green': '#7dca91', 'path-amber': '#dfb76a', 'path-purple': '#b49bdc', 'path-neutral': '#a3a3a3',
  },
} as const
export type ResolvedTheme = keyof typeof themePalettes
export const windowChromeHeight = 36
export const handoffMotionMs = 250
