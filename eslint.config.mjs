import eslint from '@eslint/js'
import tseslint from 'typescript-eslint'

const nodeGlobals = Object.fromEntries(['process', 'Buffer', 'console', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'URL', 'URLSearchParams', 'fetch', 'performance', 'structuredClone', 'AbortController', 'TextDecoder', 'TextEncoder', 'queueMicrotask', 'WebSocket', 'globalThis'].map(name => [name, 'readonly']))

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/dist-electron/**',
      'apps/desktop/mcp/**',
      '**/coverage/**',
      '**/.data/**',
      // Agent worktrees live under .claude/ and are separate checkouts.
      '.claude/**',
      // Frozen historical evidence harnesses (EV3-EV15); they are records, not maintained code.
      'docs/evidence/**',
      // Scratch (gitignored): usability probes and captures, not maintained code.
      '.tmp/**',
    ],
  },
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],

    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  { files: ['**/*.{mjs,js,cjs}'], languageOptions: { globals: nodeGlobals }, rules: { 'no-redeclare': ['error', { builtinGlobals: false }] } },
  // Frozen EV12 native harnesses are historical records; their style is not maintained.
  { files: ['apps/desktop/scripts/ev12-*.mjs', 'apps/desktop/fixtures/**'], languageOptions: { globals: { window: 'readonly', document: 'readonly' } }, rules: { 'no-useless-assignment': 'off', '@typescript-eslint/no-unused-vars': 'off' } },
  {
    files: ['**/*.cts'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
)
