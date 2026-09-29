import { createContext, useContext, useRef, useState, type ReactNode } from 'react'

import { DiagramEditor } from './DiagramEditor.js'
import './diagram.css'

interface DiagramFocusValue { open(nodeId: string, nodeTitle: string): void }
const DiagramFocusContext = createContext<DiagramFocusValue | null>(null)

export function useDiagramFocus(): DiagramFocusValue | null { return useContext(DiagramFocusContext) }

export function DiagramFocusProvider({ projectId, children, onOpen }: { readonly projectId: string; readonly children: ReactNode; readonly onOpen?: (nodeId: string) => void }) {
  const [active, setActive] = useState<{ nodeId: string; nodeTitle: string } | null>(null)
  const origin = useRef<HTMLElement | null>(null)
  const open = (nodeId: string, nodeTitle: string) => {
    if (onOpen) { onOpen(nodeId); return }
    origin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setActive({ nodeId, nodeTitle })
  }
  const close = () => {
    setActive(null)
    queueMicrotask(() => origin.current?.isConnected && origin.current.focus({ preventScroll: true }))
  }
  return <DiagramFocusContext.Provider value={{ open }}>
    {children}
    {active ? <DiagramEditor key={active.nodeId} projectId={projectId} nodeId={active.nodeId} nodeTitle={active.nodeTitle} onClose={close} /> : null}
  </DiagramFocusContext.Provider>
}
