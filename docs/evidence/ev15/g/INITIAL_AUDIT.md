# EV15-G pre-edit audit

Baseline: `9b2bf282cbb2f2b4756935c701bf4a651cab3f12`, branch `codex/ev14-full-regression-product-audit`, upstream equal, no tracked changes. Existing untracked EV14 raw process records are excluded. No AGENTS.md found in the checkout or parent chain.

Inventory: 76 renderer owners (499,566 characters), 75 package owners, 37 Electron owners; 503 interactive/control declarations and 1,251 static message occurrences. No centralized locale owner exists. Appearance uses local renderer preferences; Navigation/WorkSession, Library, History, notifications and permissions retain durable repository owners. Locale will own only a renderer-local preference, independent of content/execution state.

Core composes existing services/repositories. Conversation, Terminal, Note, Diagram, Files and Browser remain the six primitives. Library composes Recipes; Preview retains a draft, Apply commits visual structure. Sources/compiled context and immutable archives/Handoffs/Results retain separate owners. No relationship initiates execution. Remote Builder requires explicit consent and schema-valid proposals. Provider views have no preload or privileged IPC; external browser opening retains authentication UNKNOWN.

All 498 freeze hashes match. Frozen paths include manifests and compiled outputs. Historical development manifests (0.1.0) cannot change: new release metadata and generated package copies will carry product version 0.0.1. Isolated compilation/packaging preserve frozen output. No installer/updater pipeline or single-instance gate exists. A self-contained Windows directory package is the bounded target; signing, installation, update delivery and public publication require separate qualification.

Security findings: privileged renderer navigation currently accepts every local file URL outside Vite. Restrict it to the configured entry document. Prevent simultaneous instances opening the same profile. Gate development/fixture flags in packaged execution. Startup rejection needs a visible bounded failure instead of an unhandled startup.

F's 869 tests, 116 native assertions and 22 AX snapshots remain historical evidence, not G results. PROVIDER-AUTH-001 OPEN/UNQUALIFIED; Claude Code live UNVERIFIED; EV14 recertification/screen-reader certification unqualified. Seventeen inherited visual/content areas remain deferred. G will add structured inventories/plans, centralized EN/PT-BR, minimal functional layout fixes, packaged recovery and one representative loop. No visual baseline archive or aesthetic redesign in G.
