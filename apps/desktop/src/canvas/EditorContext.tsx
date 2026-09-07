import { createContext, useContext } from 'react'
import { useStore } from 'zustand'
import type { CanvasEditor, EditorState } from './editor-store.js'
export const EditorContext = createContext<CanvasEditor | null>(null)
export function useEditor() { const editor = useContext(EditorContext); if (!editor) throw new Error('Canvas editor is unavailable'); return editor }
export function useEditorSlice<T>(selector: (state: EditorState) => T) { return useStore(useEditor().store, selector) }
