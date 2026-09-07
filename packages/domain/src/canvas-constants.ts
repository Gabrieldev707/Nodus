import type { NodeType } from './entities.js'
/** Pure renderer-safe geometry contract; no schema/validation runtime import. */
export const NODE_MIN_SIZE: Readonly<Record<NodeType, { width: number; height: number }>> = Object.freeze({ CONVERSATION: { width: 260, height: 160 }, TERMINAL: { width: 260, height: 160 }, NOTE: { width: 220, height: 120 }, DIAGRAM: { width: 240, height: 160 }, FILES: { width: 240, height: 160 }, BROWSER: { width: 280, height: 180 } })
