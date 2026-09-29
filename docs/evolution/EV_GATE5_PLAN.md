# EV-GATE 5 — Node Visual Systems plan

Date: 2026-09-09  
Authority: Master Spec + post-MASTER Evolution Spec + EV0 matrix + `EV4-SEQUENCE-WAIVER-001`

## Gate boundary

Implement the six approved node visual systems while preserving Core ownership and Canvas performance. EV5 does not implement EV6 Diagram authoring, EV7 source workflows, EV8 execution profiles, EV11 Focus Mode or EV14 certification debt.

## Requirements

- R28: distinct structure before title and only the approved tabs per node type.
- R29: Terminal uses the real Core-owned PTY with streaming output, input, resize, interrupt, terminate, lifecycle, bounded scrollback, disk logs and project cwd; visual unmount never terminates the process.
- R30: Conversation exposes explicit provider/capture truth; Files, Note and Diagram reuse persisted real data and do not fabricate private provider access.
- R31/R53: Browser uses isolated Core/Electron runtime truth and renders its real captured page observation inside browser chrome; no privileged web content, personal profile or automatic instruction path.

## Implementation sequence

1. Add pure visual contracts and failing tests for tab sets, labels and safe previews.
2. Add a narrow validated Terminal IPC boundary and tests, including ownership checks and explicit attach/detach without unmount termination.
3. Project project/configuration truth into node data.
4. Implement memoized type-specific shells and selected-node live surfaces.
5. Add native EV5 acceptance for six structures, approved tabs, real persisted Note/Files/Diagram, real PTY interaction/lifecycle, Browser observation/security and Conversation truth.
6. Run typecheck, lint, full suite, build, smoke, EV1–EV4 regression and performance contract before audits.
7. Run separate read-only Spec, Engineering and UX audits; fix mandatory findings; rerun affected validation.
8. Update EV5 report, evidence, integrity and ledger. Stop before EV6.

## PASS rule

EV5 can PASS only when deterministic checks, native acceptance, required performance checks, all three audits, mandatory fixes, final regression and evidence/integrity closure are complete. EV4 remains FAIL / PENDING CERTIFICATION throughout.
