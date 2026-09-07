/// <reference types="vite/client" />

import type {
  CanvasDocument, CanvasCommitInput, CanvasRuntimeItem,
  Connection,
  BrowserSession,
  BrowserObservation,
  CreateBrowserSessionInput,
  NavigateBrowserInput,
  ObserveBrowserInput,
  CreateSurfaceHandoffInput,
  CreateCanvasConnectionInput,
  CreateCanvasNodeInput,
  Node,
  Project,
  UpdateCanvasNodeGeometryInput,
  Diagram,
  FileSelection,
  Note,
  SaveDiagramInput,
  SaveNoteInput,
  SetFileSelectionInput,
  ToggleChecklistItemInput,
  WorkspaceEntry,
  UsageSnapshot,
  NavigationCommand,
  NavigationResult,
  NavigationSnapshot,
} from '@nodus/domain'
import type { BrowserNodeSnapshot, CanvasSnapshot, ContextSelection, ContextHandoffService } from '@nodus/orchestration'

declare global {
  interface Window {
    readonly nodus?: {
      readonly canvasStructure: { snapshot(projectId: string): Promise<CanvasDocument>; commit(input: CanvasCommitInput): Promise<CanvasDocument>; runtime(projectId: string): Promise<CanvasRuntimeItem[]>; stopNode(input: { projectId: string; nodeId: string }): Promise<void> }
      readonly navigation: { snapshot(): Promise<NavigationSnapshot>; command(input: NavigationCommand): Promise<NavigationResult>; onFlush(flush: () => Promise<void>, onCancel: () => void): () => void }
      readonly appearance: { apply(theme: 'light' | 'graphite' | 'true-black'): Promise<void> }
      readonly usage: { snapshot(): Promise<UsageSnapshot> }
      readonly runtime: {
        readonly appName: 'Nodus'
        readonly platform: NodeJS.Platform
      }
      readonly canvas: {
        listProjects(): Promise<readonly Project[]>
        openProject(): Promise<Project | null>
        snapshot(projectId: string): Promise<CanvasSnapshot>
        createNode(input: CreateCanvasNodeInput): Promise<Node>
        updateNodeGeometry(input: UpdateCanvasNodeGeometryInput): Promise<Node>
        createConnection(input: CreateCanvasConnectionInput): Promise<Connection>
      }
      readonly context: {
        createHandoff(input: CreateSurfaceHandoffInput): ReturnType<ContextHandoffService['create']>
        filesSnapshot(projectId: string, nodeId: string): Promise<readonly WorkspaceEntry[]>
        setFileSelection(input: SetFileSelectionInput): Promise<readonly FileSelection[]>
        getNote(projectId: string, nodeId: string): Promise<Note | null>
        saveNote(input: SaveNoteInput): Promise<Note>
        toggleChecklistItem(input: ToggleChecklistItemInput): Promise<Note>
        getDiagram(projectId: string, nodeId: string): Promise<Diagram | null>
        saveDiagram(input: SaveDiagramInput): Promise<Diagram>
        contextForNode(projectId: string, nodeId: string, ordinal?: number): Promise<readonly ContextSelection[]>
      }
      readonly browser: {
        snapshot(projectId: string, nodeId: string): Promise<BrowserNodeSnapshot>
        create(input: CreateBrowserSessionInput): Promise<BrowserSession>
        navigate(input: NavigateBrowserInput): Promise<BrowserSession>
        reload(projectId: string, sessionId: string): Promise<BrowserSession>
        observe(input: ObserveBrowserInput): Promise<BrowserObservation>
        close(projectId: string, sessionId: string): Promise<BrowserSession>
      }
    }
  }
}

export {}
