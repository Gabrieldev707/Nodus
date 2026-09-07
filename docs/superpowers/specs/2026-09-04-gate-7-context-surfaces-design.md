# Gate 7 Files, Notes, and Diagram Design

## Scope

Gate 7 adds three practical context surfaces to the existing project Canvas:

- Files: bounded workspace tree, explicit persisted selection, Git status, deterministic Handoff context.
- Notes: persisted Markdown, checklist toggling, deterministic Handoff context.
- Diagram: a small structured node/edge document with deterministic text export for Handoffs.

The Browser, Terminal UI, Usage, GitHub integration, general-purpose visual editing, and automatic context transfer remain outside this gate.

## Ownership and boundaries

Core owns all documents, selections, filesystem validation, Git observation, and context export. The renderer is a projection/control surface and receives only narrow serialized commands through preload IPC. A Files node can address only paths resolved inside its Project workspace. Absolute paths, parent traversal, and resolved symlink escapes are rejected before reads or persisted selection changes.

SQLite persists Notes, Diagrams, and selected relative file paths. Workspace file contents stay in the workspace and are copied into an immutable Handoff only when explicitly included.

## Domain model

- `Note`: one Markdown document optionally attached to a NOTE Canvas node, monotonically versioned.
- `Diagram`: title plus bounded typed elements and directed edges, optionally attached to a DIAGRAM Canvas node, monotonically versioned.
- `FileSelection`: a normalized project-relative path attached to a FILES Canvas node.
- `WorkspaceEntry`: read-only tree projection with relative path, kind, size, and Git status.

Checklist state is canonical Markdown (`- [ ]` and `- [x]`); toggling an item rewrites only the addressed checklist line and increments the Note version.

Diagram export is deterministic: elements and edges are sorted by stable IDs and serialized as a labeled `DIAGRAM_EXPORT` text format. It is deliberately not a general drawing format.

## UI

Selecting a Files, Note, or Diagram node exposes a restrained right inspector while preserving the Canvas as the primary surface. The inspector uses the frozen neutral token system, compact SVG icons, no decorative color, and simple functional empty states.

- Files inspector: hierarchical tree, checkboxes, Git status text, selected count.
- Note inspector: Markdown editor plus checklist controls derived from canonical content.
- Diagram inspector: compact lists/forms for structured elements and edges with a read-only deterministic export preview.

## Acceptance

- traversal/symlink escapes are rejected;
- file tree and Git status come from a real temporary Git workspace;
- selections, Notes, checklist state, and Diagrams survive SQLite restart;
- selected files, Notes, and Diagram exports become immutable Handoff context in deterministic order;
- production Electron UI renders and exercises all three inspectors;
- typecheck, lint, tests, migration, build, smoke, and ledger evidence pass.
