# Continuous chat ↔ executor loop

CONTINUOUS_CHAT_EXECUTION_STATUS = PASS (local/manual Conversation and real execution continuity).

Conversation now preserves the complete working loop: send a local message, prepare an explicit Handoff, review the existing compiled execution, approve, observe the real Run, receive its actual Result, and prepare the next cycle in the same Conversation. A normal message never starts an executor. No remote assistant response is fabricated.

## Publication

- BASELINE_COMMIT = a0592f4e0214d67a55c0ea8dc476773ae5db74c6
- FINAL_COMMIT = containing Git commit; exact publication receipt is maintained with the local delivery report after push.
- BRANCH = codex/nodus-brand-integration
- PUSH_RESULT = delivery is gated on a verified push; exact remote receipt is recorded in the local PUBLICATION.json and delivery report.

## Product status

| Required field | Result |
|---|---|
| CONVERSATION_CENTER_STATUS | PASS; normal execution does not exit Conversation Focus |
| SEND_MESSAGE_STATUS | PASS; explicit local unselected Source, no provider dispatch |
| PREPARE_HANDOFF_STATUS | PASS; existing validated immutable Handoff |
| INLINE_HANDOFF_REVIEW | PASS; local execution review, compiled payload and advanced details remain accessible |
| EXECUTION_ACTIVITY_IN_CONVERSATION | PASS; actual persisted Run, model, effort, elapsed time and Stop |
| RESULT_IN_CONVERSATION | PASS; actual RunResult reconciled idempotently into the originating Conversation |
| FAILURE_IN_CONVERSATION | PASS; observed historical real exit-7 Run plus renderer coverage |
| TIMEOUT_IN_CONVERSATION | PASS_AUTOMATED; distinct timeout/failed/interrupted rendering and existing deadline integration; no new native 10-minute timeout forced |
| STOP_IN_CONVERSATION | PASS_NATIVE; real Shell stop returned INTERRUPTED, not completed |
| NEXT_MESSAGE_CONTINUITY | PASS; message while Codex runs, next instruction, cancel once, retry and second execution |
| RESULT_AS_NEXT_CONTEXT | PASS; explicitly selected previous Result only, not all project Sources |
| HANDOFF_BOUNDARY_PRESERVED | YES; no dispatch from Send, no hidden retry/resume |
| PERMISSIONS_PRESERVED | YES; existing one-time reviewed permission, no remembered grant or global changes |
| CONTEXT_COMPILER_PRESERVED | YES; existing preview and exact compiled payload path |
| RUN_PROVENANCE_PRESERVED | YES; actual Run, Handoff, project, terminal session and runtime detail |
| RESULT_PROVENANCE_PRESERVED | YES; actual Result Source, durable origin and repeated reconciliation without duplicates |
| CONVERSATION_HEADER_WEIGHT | PASS; compact provider/status/actions; existing Focus shell preserved |
| CONVERSATION_COMPOSER_CLARITY | PASS; Send primary, Prepare Handoff secondary, explicit project/context |
| PURE_LIGHT_CONVERSATION | PASS; near-white content with restrained differentiated composer/cards; inspected for at least 5.95 minutes |
| GRAPHITE_CONVERSATION | PASS_NATIVE in EN/PT-BR |
| TRUE_BLACK_CONVERSATION | PASS_NATIVE in EN/PT-BR |
| GLASS_MATERIAL_STATUS | PASS; restrained composer/review layering, readable opaque content |
| NON_CRITICAL_MODAL_BACKDROP_CLOSE | PASS_NATIVE; Commands closes outside, X and Escape retained |
| CRITICAL_MODAL_PROTECTION | PASS_NATIVE; Handoff outside click does not dismiss; explicit cancel/Escape honored; permission, execution, transfer and destructive dialogs classified |
| TESTS | PASS; 129 focused/integration, 595 broad offline product regression (3 skipped), 19 final renderer; overlapping suites |
| TYPECHECK | PASS; packages, Electron main/preload, renderer and final renderer |
| LINT | PASS; 132 product files, zero errors/warnings |
| BUILD | PASS; Vite/compilation/package; native final v3 startup |
| SECRET_SCAN | PASS; high-confidence patterns over changed sources and controlled published evidence; no credential values accessed |
| HEADED_UI_VALIDATION | PASS; real packaged Electron, real executor and local persisted state |
| RESTART_VALIDATION | PASS; first two cycles and final v3 restart preserve messages, seven actual Runs and next draft |
| REGRESSIONS_FOUND | 1: optional diagnostic panel below Focus (CL09) |
| REGRESSIONS_FIXED | 1: scoped layer correction; pointer open/close verified |
| REGRESSIONS_OPEN | 0 new functional failures observed within this pass; limitations below remain |
| DEFERRED_VOICE_INPUT | YES; future transcription writes editable composer text; Send/review remain distinct; no recording/transcription shipped |
| DEFERRED_REMOTE_PROVIDER_AUTH | YES; no live ChatGPT/Claude/Gemini login claimed |
| DEFERRED_CONNECTIONS | YES; no new provider architecture, OAuth or Connections expansion |
| EV14_STATUS | BLOCKED_BY_BENCHMARK_ENVIRONMENT |
| EV14_FREEZE | PRESERVED; all 498 frozen hashes; 50 preexisting untracked EV14 files excluded from publication |
| EV16_STATUS | NOT_STARTED |

## Actual native dogfood

The existing disposable mini-checklist project was used. The first normal local message saved without creating a Run. The task changed only the clear-button label to “Limpar checklist” and added one file-reading test. Handoff review showed the actual project/cwd and compiled context. The existing Deep Work profile selected official Codex with gpt-5.6-terra and Medium effort. The user-controlled permission path used a one-time authorization; no global model or permission configuration changed.

Official Run e66c869d-f14b-4446-b161-050440eb37c2 completed in 2 minutes 8 seconds. A normal message could be sent while it ran. Older reading position stayed stable across polling; Go to latest returned to the tail. The actual Result returned to this Conversation without selecting itself as future context.

The two task files were independently inspected and the mini-project test command passed 5/5. The disposable project has no Git repository and the actual RunResult has no testResults value. Accordingly the inline card says tests/changes were not observed by the architecture. Independent verification is recorded here, not fabricated inside Result. Raw vendor narrative remains provenance, not parsed test evidence.

The previous Result was explicitly included in the next Handoff. One preparation was cancelled and retried. The real Shell Run 3b2fc299-73f6-4537-8c86-b8e1fb2eb77f ran the test command and completed. Leaving and returning preserved the loop. After a full native restart, two local messages, six Run cards, Source relations and the next draft were preserved. A separate real sleeping Shell Run fa4d69c5-ccd9-4314-8afd-e4c7b60bbee1 was stopped; its returned card showed INTERRUPTED after approximately 21.5 seconds.

Final v3 restart preserved three local messages and all seven Runs. Opening the persisted Codex completion notification returned to the originating Conversation, focused the exact e66c869d card, and left the saved next draft untouched. FINAL_NATIVE_CHECK.json records this public UI observation.

## Interaction and visual qualification

All three themes were observed in both EN and PT-BR. Narrow windows at 962×700/701 DIP exposed the actions without horizontal overflow. Long Unicode text (ação, conexão, café, São Paulo, ç, ã) remained readable. Tab/Shift+Tab moved between composer/context, Ctrl+Enter saved only a local message, Enter opened the selected Conversation, Escape respected modal ownership. Reduced-motion renderer media yielded a 0s Focus animation. The normal native size and OS motion preference were restored after testing.

Noncritical command-modal backdrop dismissal and critical Handoff protection were tested through visible pointer input. The sidebar was intentionally inert while the narrow Inspector owned interaction; closing Inspector with Escape restored Settings pointer access. Sandbox startup errors were resolved by authorized elevated launch and are not product failures. Screenshot 04 captures an approval/waiting state despite its filename; screenshot 06 is the actual running Codex state.

## Click comparison and usability observation

| Field | Qualification |
|---|---|
| MEANINGFUL_CLICKS_REQUEST_TO_EXECUTION | Baseline code reconstruction: 4 required review clicks; new: 4. The improvement is continuity, not removing authorization. Actual first native Codex path: 7 including Advanced/profile selection and one-time permission. |
| MEANINGFUL_CLICKS_RESULT_TO_NEXT_EXECUTION | Baseline reconstruction: approximately 7 (manual result attachment/destination, return to Conversation, review). New: 4 required review clicks; actual second path 6 including explicit previous Result and Shell choice. Cancel/retry clicks are separate verification actions. |
| WHERE_DO_I_GO_NOW_EVENTS | One new diagnostic layering dead end (CL09), fixed and retested. Zero further normal-loop navigation dead ends observed after the fix. Baseline surface hops are code-derived, not a measured human study. |
| FIRST_USE_USABILITY_SCORE | 8/10 agent heuristic; double review and explicit profile choice still require learning |
| LEARNED_USE_USABILITY_SCORE | 9/10 agent heuristic; next loop stays in the same place |
| CONTINUITY_SCORE | 9/10 agent heuristic; actual persisted state follows user and restart |
| REQUIRED_INTERNAL_PRODUCT_KNOWLEDGE | NO for the normal reviewed local execution loop; advanced diagnostics remain optional |
| NODUS_FEELS_LIKE_ONE_CONTINUOUS_WORKFLOW | MOSTLY; remote provider conversations remain unavailable in this qualification |

These scores describe this agent’s dogfood observation, not a user study. Old click counts were reconstructed from baseline code; they are not historical measured traces. Actual UI actions are retained in the local USER_ACTION_TRACE.json and screenshots.

## Limits and preservation

No remote login was performed, no voice feature was implemented, no new Library/Builder/Connections capability was added, and no complete application was generated. A new forced native timeout was intentionally not repeated; deadline integration and all status renderer cases pass. New Result cards expose real changed paths and evidence under provenance plus the optional actual Run/Result panel. No automatic browser launch, resume, permission grant, Git push from chat, or Source inclusion occurs.

The existing Canvas/Focus/Inspector/Quick Look/Terminal architecture, navigation and approved brand assets remain. The EV14 protocol and frozen files are unchanged. Existing untracked EV14 evidence is preserved. No new security regression was observed in trusted IPC and context/provenance tests; this is bounded validation, not a universal security guarantee.

## Evidence

- CONTINUITY_LOOP_ISSUES.md: eight corrected baseline frictions and the one fixed qualification regression.
- MODAL_POLICY.md: dismissal classification and verification.
- VALIDATION_SUMMARY.json: suite counts and gates (do not add overlapping counts).
- SOURCE_CHECKS.json: secret/UTF-8/diff/freeze verification.
- RESTART_CHECK.json and FINAL_NATIVE_CHECK.json: public native UI recovery receipts.
- gallery.html and screenshots/: actual headed screenshots; no mocked remote responses.

STOP: no EV14 certification or EV16 work started.
