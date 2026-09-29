# EV5 UX Audit

Status: **FAIL — mandatory findings open**  
Mode: read-only; auditor did not edit production during this audit.

## EV5-UX-001 — MAJOR — R28 limited tabs and usable node content

The selected Conversation surface can exceed the minimum node height, while `.node-visual__content` clips overflow. Its capture action can become unreachable. Tab labels also use 9 px text below the approved metadata token, and the tablist does not implement arrow-key movement.

Required correction: make dense selected content reachable, use the design token for tab text, and implement deterministic Left/Right/Home/End tab navigation without interfering with Canvas shortcuts.

## EV5-UX-002 — MAJOR — R30 truthful provider identity

The provider id is a free-form input even when no provider is linked. It can make an arbitrary typed string appear to be a real provider integration.

Required correction: show a controlled explicit source choice. Use the configured provider when one exists; otherwise offer a clearly labeled manual selection source without implying provider authentication.

## Positive evidence

The six unselected structures are visually distinct in Pure Light, state remains text-backed rather than color-only, Note/Files/Diagram/Browser content is recognizable, Browser observation is labeled untrusted, and Terminal actions are explicit. Native screenshots are under `docs/evidence/ev5/native-2026-09-09T18-42-41.426Z/`.
