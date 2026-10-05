# EV15-G final readiness

**EV15_G_STATUS = PASS_WITH_QUALIFICATION_LIMITATIONS**

**0.0.1 decision = READY_FOR_VISUAL_POLISH.** No new Critical issue or Important functional blocker remains. This qualifies the functional baseline for a separately authorized visual phase; it does not publish a release or qualify missing external executors/provider authentication.

Central English/PT-BR resources now cover the core UI, with 1,493 matching stable keys, system/explicit preference, fallback, interpolation/plurals and live locale subscriptions that preserve the session. A native force-kill exposed recent language loss in Chromium storage; the final desktop implementation uses a trusted Main atomic/versioned locale record, confirmed writes and startup hydration. Browser preview alone uses localStorage. Seven implicit select values were made canonical, preserving permission/process semantics after translation.

The privileged renderer now accepts only its configured local document, production ignores development/fixture startup flags, same-profile launches reuse one owner, and startup storage failure exits visibly without resetting data. Version 0.0.1 is coherent in product release metadata, generated package manifests, runtime and Settings. Historical frozen development manifests remain unchanged. A real self-contained unsigned Windows directory package was built and tested; installer/signing/updater remain deferred.

## Final qualified gates

| Gate | Final result / receipt |
| --- | --- |
| Automated unique tests | **881 PASS, 0 final FAIL, 0 pending**: 538 packages/renderer/Electron, 87 desktop Vitest, 253 node:test, 3 real official Codex opt-ins. Default 3 live skips were separately exercised, never double counted. `validation/tests-04.log`, `validation/live-codex-01.log`. |
| Native checks | **94 distinct scoped checks**: 17 readiness outcomes + 15 Blueprint scenario cases + 48 locale/layout checkpoints + 14 final-loop outcomes. Final READINESS/BLUEPRINTS and FINAL_LOOP receipts. AX supplements overlap these checkpoints and is not added again. |
| Accessibility | **48 native AX snapshots**, no unnamed visible button/combobox/textbox/dialog; bounded actual keyboard/trap/return checks. No screen-reader or WCAG certification. |
| I18n | EN/PT-BR, two widths, three themes, six actual Focus surfaces, canonical policy writes, localized Library search, Builder empty/disabled/invalid proposal, confirmed language crash recovery, system/corrupt-record fallback. Eleven architecture/IPC/permission SSR tests are included in 881. Six functional images inspected; not the future visual baseline. |
| Final dogfood | Packaged Library/Builder/Path → Files text/diff and Source → saved Note/Diagram Sources → Conversation/immutable History → explicit exact Handoff preview/permission → real Terminal exit/artifacts → Result return/notification → clean restart. No mocked executor Result. |
| Build/typecheck | PASS, `validation/build-11.log`; seven packages, Electron and renderer in isolated outputs. Existing large renderer-chunk warning retained. |
| Product/current-work lint | PASS: **69 code/harness files, 0 errors, 0 warnings**. Global **186 inherited errors**, unchanged file/rule/message multiplicities against F; zero introduced. `validation/LINT_COMPARISON.json` and raw current output. |
| Packaging | PASS real 0.0.1 Nodus.exe; 36 dereferenced runtime packages, 8,732 contained files, zero symlinks/junction dependencies. Entry/build hashes and qualifications in PACKAGING_AUDIT.json. Fresh migration, local first run, no account/model requirement, second launch, existing owned data, normal/abnormal restart and project reopening pass. |
| Secret/integrity | Canonical staged scan and INTEGRITY manifest before commit; final post-push receipt verifies actual Git/remote state. No database/profile/cookie/credential/auth artifacts selected. |
| EV14 / C / D / E / F | **498/498 frozen hashes**; C/D/E/F evidence unchanged. D/E/F original canonical baseline manifests remain verified at their original commits, even where current G production source evolved. No formal EV14 recertification. |

Raw node-pty AttachConsole stderr appeared in the final automated run; all actual tests/terminal outcomes passed. It remains in the log as host/runtime evidence rather than suppressed or rewritten. Prior failed G attempts are documented in ATTEMPTS.md, with selected original logs/receipts. No historical counts are added to G.

## Independent readiness

| Category | Decision |
| --- | --- |
| Functional Core / Persistence / Context / Library / History | SUPPORTED within documented local ownership/security bounds. |
| Execution | SUPPORTED_WITH_LIMITATIONS: Terminal and authorized official Codex; Claude live unavailable. |
| Builder | SUPPORTED offline; remote feature remains consented/free-only/schema-gated with external availability limits. No G remote inference attempted. |
| Files / Browser | SUPPORTED_WITH_LIMITATIONS: explicit file type/size/path rules; site embedding/auth policies can reject Browser/provider surfaces. |
| Accessibility / I18n | SUPPORTED_WITH_LIMITATIONS: bounded keyboard/AX/EN/PT layout checks; original content/advanced diagnostics retain identity; final content review deferred. |
| Security | PASS with bounded audits, staged secret/selection gates and preserved provenance. |
| Packaging | SUPPORTED_WITH_LIMITATIONS: unsigned directory only; installer/signing/update delivery deferred. |
| Provider auth | **PROVIDER-AUTH-001 OPEN / UNQUALIFIED**. External Chrome access is not connected/authenticated Nodus evidence. |
| Claude Code | **LIVE UNVERIFIED on this host**, no fallback qualification. |
| Visual polish | DEFERRED; **24 consolidated debt categories**, mapping inherited F areas. |
| EV14 performance certification | DEFERRED; frozen hashes only. |

`OPEN_CRITICAL=0`, `OPEN_IMPORTANT=0` refer to new in-scope functional blockers. External qualification debts are listed independently. General Assets manager, external connectors, provider-response notifications, billing metrics, installer/updater and certifications are explicitly deferred/unsupported, not invented successes.

The complete return fields and evidence scope are in [STATUS.json](STATUS.json). [AUDITS.md](AUDITS.md) covers architecture, settings owners, Connections truthfulness, Usage/Assets, security, failure/command/overlay and governance review. [BLUEPRINT_CONTRACTS.md](BLUEPRINT_CONTRACTS.md) reviews each of the fifteen workflows; [I18N.md](I18N.md) documents the locale owner; [RELEASE_BOUNDARY.md](RELEASE_BOUNDARY.md) defines the exact product/data/install boundary. Machine-readable controls/buttons/overlays/content inventory is under `validation/inventory/`.

[VISUAL_DEBT.md](VISUAL_DEBT.md) is the authoritative deferred register. [VISUAL_BASELINE_PLAN.md](VISUAL_BASELINE_PLAN.md) prepares **220 future screenshots**, including button archetypes/states, all Focus surfaces, themes and locale variants. That plan was not executed.

Baseline commit: `9b2bf282cbb2f2b4756935c701bf4a651cab3f12`; branch `codex/ev14-full-regression-product-audit`. One scoped normal commit/push follows the seal. Exact final commit/remote/upstream/clean-state fields are in the local post-push receipt `C:/Users/dluxa/OneDrive/Documentos/ChatGPT/Nodus/evidence/ev15g-final-status.json`; avoiding a self-referential commit hash in a committed file preserves evidence integrity. Fifty preexisting untracked EV14 raw files remain excluded.

**STOP. No Visual Baseline Audit, Product Polish, public release or tag.**
