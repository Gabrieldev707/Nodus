import { createContext, useContext } from 'react'
import type { SessionVisual } from '@nodus/domain'
export const SessionContext = createContext<{ getVisual: () => SessionVisual | null; change: (patch: Partial<SessionVisual>) => void; beginMutation: () => () => void; flush?: () => Promise<void>; registerFlush: (flush: () => Promise<void>) => () => void } | null>(null)
export const useSessionContext = () => useContext(SessionContext)
