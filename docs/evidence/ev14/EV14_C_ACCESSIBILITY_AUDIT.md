# EV14-C accessibility audit — partial

ACCESSIBILITY_AUDIT: **BLOCKED / PARTIAL** on current production renderer under offline deterministic fixtures. No real assistive technology or native OS text-scaling certification is claimed.

The [broad result](c/runtime/ev14-c-20261002-01/result.json) passed keyboard Palette, disabled command, roving Environment tabs, Focus return, Quick Look Escape/return, modal tab containment, visible focus, 40px Appearance close target, reduced-motion style and bounded 200% renderer reflow. The Palette check used Ctrl+K/command trigger, combobox `aria-activedescendant`, ArrowDown, disabled option refusal, Escape and focus return. No formal PERF-01 timing was taken.

Representative actual renderer paths were exercised for Sidebar, Canvas, Inspector, Palette, Quick Look, Conversation/Files/Browser/Note/Terminal/Diagram Focus, Execute With, Settings, Permission Center and Notifications. Role/name assertions and inspected screenshots support those bounded observations. Operational states expose words and marks alongside color. The exact scope is the checks in the JSON result, not every interactive control in each surface.

Open E01/E02 work: keyboard ownership in full structured Diagram editing, remaining modal/overlay hierarchy, all icon-only and disabled controls, exhaustive high zoom paths, and **computed contrast of ordinary rendered text across all three themes** were not established by this run. The focused `contrast.test.ts` passed as part of 136 tests but is token-level evidence; it cannot substitute for the computed renderer and manual AA review required by E02. No accessibility PASS is issued.

No new Critical or Important accessibility product defect was proven in the inspected 47-image set. Incomplete method coverage is an Important EV14-C acceptance blocker.

## Continuation evidence (2026-10-02)

The prior PARTIAL checkpoint above is retained. [Computed renderer contrast](c/runtime/ev14-c-20261002-contrast-03/result.json) passed 3/3 theme checks with 0 page errors. Ordinary sampled text in Graphite, Pure Light and True Black met the contract's 4.5:1 threshold for normal, hover, focus-context and error/status samples; the lowest observed ratio was 5.36:1 (Pure Light node type). Disabled Palette options were checked for native disabled semantics and excluded from the ordinary-text threshold. [Visible interactive name sweep](c/runtime/ev14-c-20261002-a11y-sweep-01/result.json) passed across Canvas/Sidebar, Palette, Inspector, Note Focus, Appearance, Permission Center, Notifications, Usage, Environment and Execute With. The original keyboard/ARIA/modal/focus/reduced-motion/200% checks remain in the [broad result](c/runtime/ev14-c-20261002-01/result.json). These are bounded renderer observations, without an assistive-technology or native OS text-only scaling verdict.

E01: PASS_RENDERER for the registered keyboard/focus matrix. E02: PASS_RENDERER for the registered computed contrast, non-color status, renderer scale and reduced-motion matrix. The final additional C07 edge-pointer check was not run because automatic approval review refused command execution after the usage limit; EV14-C remains OPEN for that separate methodology gap.

Final C07-only continuation: the last sentence above is retained as the prior blocked checkpoint. The [edge-pointer run](c/runtime/ev14-c-20261002-edge-pointer-01/result.json) subsequently passed with 0 page errors. E01/E02 evidence and their renderer-only limits remain as stated; no accessibility finding reopened. ACCESSIBILITY_AUDIT: **PASS_RENDERER**, 0 Critical and 0 Important owned findings.
