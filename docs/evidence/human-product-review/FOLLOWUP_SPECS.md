# Follow-up concepts — specification only

This is the Human Product Review mission after 2cb8f75, not EV16. No new execution or provider authority is introduced.

## Reusable Library knowledge

Extend the existing versioned Blueprint / Recipe / Path model only after current stability gates. Candidate classes: prompts, reference and guidance packs, images, fonts, design references, API/auth/database/testing/deployment/automation recipes. Every external asset records origin, license/provenance, version and explicit inclusion. A reference pack may propose Sources; Apply creates local structure only and never selects all files or dispatches. Keep public reusable definitions separate from project-specific/private answers. Editing a definition cannot rewrite an already applied Path.

## Frontend advisory groups

Optional UI, motion, UX, accessibility, responsive, landing-page, dashboard, e-commerce and design-system advice can accompany a validated Builder proposal. Advice is text with evidence, confidence and optional Recipe identifiers. It must not execute tools, supply authoritative pixel positions, change semantic node types, override permissions, or mutate Canvas from raw model output. The deterministic Builder remains available without credentials; explicit per-request consent and no hidden provider fallback remain mandatory. A proposed schema extension needs domain validation, IPC trust tests and a compatible version migration before implementation.

## Completion Review

Result -> user explicitly requests Review -> findings -> user chooses a finding for a new Handoff. Findings: severity, requirement/capability, evidence locator, confidence, suggested action, status (missing / needs review / passed). Evaluate security capability rather than requiring a named library (Argon2, managed auth and other qualified mechanisms can satisfy password protection). Unobserved facts remain unqualified. No automatic fixes, dispatch, universal approval badge or background review. Sources and Results remain immutable evidence; later findings cannot alter earlier execution provenance.

## Optional geometry-only layout

Current Diagram semantic shapes and Canvas alignment/distribution are retained. Before introducing Vertical / Horizontal / Decision / Compact / Architecture rearrangement, require explicit user activation, selection-scoped ownership, one undo transaction, saved-layout preservation and deterministic geometry. Tests must cover branch labels, diamonds, long text, edge crossings and stable untouched nodes. The current mission validated newly applied Blueprint spacing; it does not install an independent layout engine or rewrite historical overlaps.

## Configuration change provenance

Where a trusted executor reports concrete changes, classify project files / project configuration / global configuration with explicit evidence. An unknown boundary is unknown. Global settings, providers, credentials, integrations and shared permissions require a separate human decision. Never infer zero global changes solely from an empty Git diff.
