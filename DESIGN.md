# Nodus — desktop design direction

Based on the macOS, controls and layout skills discovered through the user-confirmed VoltAgent/awesome-agent-skills catalog. Pinned upstream repositories and skill snapshots are in docs/design/references/awesome-agent-skills/. This is an adaptation for the existing Nodus Electron/React workspace on Windows; keep native platform window controls and keyboard conventions.

## Product and layout

Nodus keeps conversations, agents, terminals and notes in one spatial workspace. Preserve the canvas, local state, drafts and existing actions. Settings and Connections use a quiet desktop split layout: a concise introduction, provider rows with brand icons and observed status, then the selected provider's relevant controls. A compact Deferred disclosure contains user-frozen features. Avoid repeated empty cards and marketing hero sections.

## Palette and type

Use existing semantic tokens and all three themes. Light reference: white #ffffff workspace, #f5f5f7 secondary surface, #1d1d1f text, #6e6e73 secondary text and #d2d2d7 separators; existing focus ring handles keyboard focus. Preserve Nodus's monochrome primary actions and official provider colors. Graphite and true black use existing theme equivalents, not light hex overrides. Keep the user's selected UI font; bundled Geist and JetBrains Mono remain fallbacks. Do not download or redistribute SF Pro.

## Hierarchy and controls

Desktop titles 24–28px/600; section headings 16–18px/600; controls and body 13–14px with readable line height; help text at least 12px. Use a 4px spacing rhythm: 8/12px within a group, 16/24px between groups, 32px between unrelated sections. Controls use existing rounded 8–12px geometry, actual button/input states, explicit labels and icons. One primary action per active step. Thin separators communicate grouping; shadows are for floating layers, not every row.

## Language and state

Use natural Portuguese and existing English localization. Placeholders are examples or short hints, never the only label. A disabled action explains the missing configuration and offers a recovery path. Distinguish not configured, signing in, session connected, request running and response observed. Never mark a provider connected because its public page loaded. Preserve selections and drafts on navigation, Escape and reopening.

## Responsive and accessible

Verify 1320/980/720/400px. Rows stack into a clear vertical flow; primary actions remain visible; dialogs scroll within the viewport. Keep visible keyboard focus, Escape order, focus return, useful accessible names, reduced motion and adequate contrast in all themes. Avoid animated decoration.

## Current product boundary

MCP, Google Drive, Google Calendar, Gmail and Notion are frozen by user request. Keep their implementation unchanged; show Deferred status where appropriate. This document does not authorize cloud account creation, paid services, provider-token reuse, telemetry or external messages.
