# PRE-EV13 UX Refinement Round 2

Status: **IMPLEMENTED AND VALIDATED WITH DOCUMENTED BASELINES**

EV13 and EV14 remain `NOT STARTED`. EV12 classifications and historical evidence remain unchanged.

## Outcome

- `Execute with...` now presents Codex, Claude Code, and API as three immediate choices.
- Codex/Claude primary execution no longer asks for a model or profile; existing Execution Profiles remain available under Advanced and are still snapshotted by the canonical Run path.
- Run running/success/failed surfaces now lead with executor, operational state, elapsed time/material changes, deterministic failure reason, and relevant actions.
- Technical metadata remains accessible under Details.
- One controlled connection preview covers explicit and native drag, retains magnetic acquisition/validation, and masks the cable behind node cards.
- Final semantic edge rendering remains unchanged.
- Reusable SVG/icon alignment is centralized for representative 16/20/24 px surfaces.

## Approved architectural deviation

`OPTIONAL_EXPLICIT_API_EXECUTOR` is recorded as approved. This round implements only the explicit unconfigured UX boundary:

- no provider framework exists;
- no secure credential-vault integration exists;
- no API executor, route, automatic selection, hidden fallback, supervisor, judge, or provider call was added.

The API card says `Configure provider` and cannot dispatch. A real executor remains a separately authorized architecture task.

## Evidence

- [Implementation map](../evidence/pre-ev13-ux-refinement-round-2/IMPLEMENTATION_MAP.md)
- [Validation results](../evidence/pre-ev13-ux-refinement-round-2/VALIDATION_RESULTS.md)
- [Spec audit](../evidence/pre-ev13-ux-refinement-round-2/SPEC_AUDIT.md)
- [Engineering audit](../evidence/pre-ev13-ux-refinement-round-2/ENGINEERING_AUDIT.md)
- [UX audit](../evidence/pre-ev13-ux-refinement-round-2/UX_AUDIT.md)
- [Regression audit](../evidence/pre-ev13-ux-refinement-round-2/REGRESSION_AUDIT.md)
- [Screenshot index](../../screenshots/pre-ev13-ux-refinement-round-2/SCREENSHOT_INDEX.md)

## Boundaries preserved

No EV13, EV14, Phase U, Sections/GitHub redesign, full Conversation redesign, fake chat, internal LLM, router, automatic model/provider selection, reconnect, Nodus logo redesign, EV12 reopening, native runtime investigation, benchmark, commit, push, or deploy occurred.
