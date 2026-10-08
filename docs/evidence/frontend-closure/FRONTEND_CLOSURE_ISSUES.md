# Frontend closure issue registry

Nine scoped gaps/defects fixed. No observed new functional failure. Validation limitations below are not presented as fixed product defects.

## FC-001

- ID: FC-001
- SURFACE: First use
- OBSERVED_PROBLEM: No bounded first-use guidance
- REPRODUCTION: Launch a genuinely fresh profile
- ROOT_CAUSE: Setup metadata and flow absent
- CHANGE: Add skippable setup reusing existing Profile, folder picker, Connections and Conversation
- VALIDATION: Fresh profile; partial/completed/skip/rerun restart; core and metadata checks
- STATUS: FIXED

## FC-002

- ID: FC-002
- SURFACE: History / Sources
- OBSERVED_PROBLEM: Sources lacked one coherent provenance/context view
- REPRODUCTION: Open existing History and inspect real Source inventory
- ROOT_CAUSE: Existing archive screen did not render the Source repository
- CHANGE: Add Sources mode and truthful real Run/Result modes inside History
- VALIDATION: 32 real Sources; GitHub/browser/file filters; provenance; explicit actions and restart
- STATUS: FIXED

## FC-003

- ID: FC-003
- SURFACE: Usage
- OBSERVED_PROBLEM: Operational project/provider/executor rows and cost availability unclear
- REPRODUCTION: Open Usage with durable Runs
- ROOT_CAUSE: Aggregate-only usage surface
- CHANGE: Extend current Usage from durable metadata; filters; known/estimated/unknown/no-cost distinctions
- VALIDATION: 20 real Runs, 12 Codex/8 Shell; 10 durable Conversation spaces; project isolation; unknown billing; restart
- STATUS: FIXED

## FC-004

- ID: FC-004
- SURFACE: Onboarding heading
- OBSERVED_PROBLEM: Large keyboard outline and excessive heading spacing
- REPRODUCTION: Fresh Welcome screenshot
- ROOT_CAUSE: Generic dialog heading typography/focus styles overrode setup heading
- CHANGE: Scope the informational heading size and spacing; retain control focus styling
- VALIDATION: Six native theme/locale Welcome screenshots and focus containment
- STATUS: FIXED

## FC-005

- ID: FC-005
- SURFACE: History modes
- OBSERVED_PROBLEM: Capture grid remained visible in Sources mode
- REPRODUCTION: Select Sources; observe capture area below Sources
- ROOT_CAUSE: Author display rule overrode native hidden display
- CHANGE: Scope explicit display:none for hidden capture grid
- VALIDATION: Final package Sources grid hidden; capture mode retains existing content
- STATUS: FIXED

## FC-006

- ID: FC-006
- SURFACE: History origin labels
- OBSERVED_PROBLEM: Internal lowercase origin keys in primary labels
- REPRODUCTION: View real Sources cards and Origin selector
- ROOT_CAUSE: Fallback exposed repository origin keys directly
- CHANGE: Use service metadata and translated origin labels, preserving original provenance
- VALIDATION: GitHub service filter; EN/PT-BR native Sources; regression checks
- STATUS: FIXED

## FC-007

- ID: FC-007
- SURFACE: Usage filters
- OBSERVED_PROBLEM: Unbalanced wide gap before Executor
- REPRODUCTION: Open operational Usage at normal width
- ROOT_CAUSE: Shared first-filter flex rule expanded Provider label
- CHANGE: Scope operational filter layout to compact consistent controls
- VALIDATION: Wide/narrow native Usage screenshots across themes
- STATUS: FIXED

## FC-008

- ID: FC-008
- SURFACE: Older GitHub Source titles
- OBSERVED_PROBLEM: Full commit URLs wrapped across cards
- REPRODUCTION: Open previously captured GitHub commits without title metadata
- ROOT_CAUSE: Legacy Sources had object identity but no title metadata
- CHANGE: Compact the actual commit identity; keep full URL/SHA in provenance; retain new capture title
- VALIDATION: Real two-Source UI comparison; title/provenance regression check
- STATUS: FIXED

## FC-009

- ID: FC-009
- SURFACE: History / Sources first viewport
- OBSERVED_PROBLEM: Capture-only guidance displaced Source filters below narrow first viewport
- REPRODUCTION: Select Sources at 960x640
- ROOT_CAUSE: Archive-only explanatory chrome shown in all modes
- CHANGE: Keep capture policy/help in All/Captures; Source help stays beside Sources
- VALIDATION: Final native narrow Source filters; existing capture controls retained
- STATUS: FIXED

## Qualification limits

- Native folder picker was retained and not automated; the supported no-project first-use path was tested.
- Physical trackpad was not available to this harness; no trackpad PASS.
- Earlier intermittent freeze was not reproduced in the observed repeated native cycles.
- Provider billing telemetry is absent in this local integration. Unknown costs/tokens remain unknown. Provider filtering has fixture coverage; native historical Conversation objects have no provider metadata.
- Existing non-failing renderer bundle-size warning remains.
- Support-only selector/hit-test errors and one launch attempted before package completion were corrected; they are not counted as product defects.
