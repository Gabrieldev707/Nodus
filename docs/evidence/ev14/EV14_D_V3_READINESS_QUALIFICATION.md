# EV14-D V3 readiness qualification and bootstrap

Date:2026-10-03, America/Fortaleza. **V3 TOOLING=QUALIFIED / FROZEN. EV14-D remains OPEN for separately authorized formal acceptance.** No formal host gate, PERF-01/D02 or EV4 was executed. EV14-E/F and Phase U remain NOT_STARTED.

HOST_ID=`ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712`. The immutable [V3 manifest](EV14_D_TOOLING_MANIFEST_V3.json) is canonical compact JSON,160 distinct paths, SHA-256 `6eb504c9a23467c85d889f1fc5c3d6c4a0b8193d1fdaecb3f8d886bd5e8bbd6b`. Portability model=**HOST_BOUND_BUT_REPRODUCIBLE**. Exact reproduction was verified from an isolated Git checkout plus the reviewed prospective candidate overlay, locked install and independent build on this same physical host at a different absolute path. No cross-host claim is made. V1/V2 manifests and all earlier blocked evidence remain unchanged.

## D02 root cause and correction

Classification: **HARNESS_READINESS_DEFECT / EARLY_SNAPSHOT**; mechanism: RENDER_COMMIT_DELAY. Node and edge definitions are built synchronously by buildCanvasFixture. The initializer provides all100 nodes,200 connections, one Frame and six child relationships through the fixture APIs. CanvasWorkspace awaits the two snapshot promises, maps all nodes/edges together and creates CanvasEditor. React Flow still measures node dimensions/handles asynchronously: its edge wrapper returns null while source/target positions are null. The former surface/first-node wait therefore did not establish edge readiness. Static source evidence establishes the incorrect harness boundary; no additional fixture-only diagnostic was needed or run. The old observed100/0 result is preserved, not relabelled.

The minimal D02-only wrapper reuses the unchanged EV4 waitForFixtureReady oracle. It requires exact rendered100/200, fixture API100/200, expected Frame identity and six named child relationships. The timeout remains15,000ms, polling observable conditions every50ms; no fixed sleep establishes readiness. Trace fields are timestamp, elapsedMs, rendered/fixture node/edge counts, Frame count and required relation count. READY precedes bringToFront, DPR/presentation validation and adapter input eligibility. On timeout the last fixture state/counts and elapsed time are attached to FIXTURE_NOT_READY / BLOCKED_BY_METHOD. After timeout/cancellation the wrapper cannot publish a late READY or further trace.

The shared EV4 validator SHA-256 remainsf979c933e499be1978b48dea695a2065bb0b2dba0efe3c1e204a8bb697591a86; EV4 adapter remains1fbb4c349375f6a8627ef845b7aaf259d40bb80f99d4c9c8066d1f3adab037ae. Product source, D02 timing/thresholds/four cells, diagnostic-only exact combobox focus, host methodology and EV4's18-segment schedule/Frame Undo authority were not changed.

## Exactly one new D02 sanity and one EV4 sanity

D02 run `v3-d02-2026-10-03t21-28-24-134z`: TOOLING_QUALIFICATION / NON_ACCEPTANCE / RENDERER_CHROME / D02_READINESS_CONTINUATION_1. Both100/200 cells observed READY with one Frame/six required relationships before input. Palette dispatch, trusted delivery and visible response qualified; then node-menu dispatch, trusted delivery and visible response qualified. DPR=1.0000000149011612 qualified under the existing1e-6 representation tolerance; hardware renderer=Intel UHD Graphics, not software rendering. Zero page errors; interaction and cell cleanup COMPLETE.

Informational upper-bound latencies: Palette=42.34719999999834ms; node menu=57.489500011921336ms. No comparison to100ms, no formal measurement, no extra attempt or replacement. Readiness elapsed times are fixture completion observations, outside input timing.

EV4 run `v3-ev4-2026-10-03t21-29-04-627z`: one24/48 native workload, one continuing app state, canonical pan → pinch-wheel zoom → Frame drag with children. Exact fixture counts, trusted actions, native window validity, state assertions, six children following Frame and one atomic Undo restoring structure passed. Durable captures preceded cleanup; cleanup COMPLETE. No formal FPS judgment, no retry and none of the18 formal segments executed.

Safe [D02 summary](v3/ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712/d02-readiness-continuation-1/d02-summary.json), [EV4 summary](v3/ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712/d02-readiness-continuation-1/ev4-summary.json), [host metadata](v3/ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712/d02-readiness-continuation-1/qualified-host.json) and [seal receipts](v3/ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712/d02-readiness-continuation-1/seal-receipts.json) are frozen by V3. The receipts verify30 D02 and5 EV4 fsync'd entries. Raw captures/window telemetry/SQLite/profile directories remain ignored local evidence and are not versioned. Original blocked phase receipts remain in their original namespace. The explicit continuation namespace admits one new identity; create-new receipts prevent a second run.

## Build identity and isolated verification

Original build1/build2 are preserved:101/101 required runtime outputs byte-identical. No build-producing input changed and the active qualified worktree was not rebuilt. The isolated bootstrap test necessarily builds its own outputs, using no copied original/active generated artifact. All160 exact manifest paths, including101 runtime outputs, then validate against the original V3 hash. Thus absolute checkout location does not change this selected execution set on the same host. Declarations, maps, tsbuildinfo and attribution-only text remain outside runtime identity.

The V3 preflight additionally binds Node platform/architecture/version, Electron version and exact Node/Chrome/Electron executable SHA-256 values. These identities are checked before host collection; automatic browser/toolchain drift fails closed. Locked package versions and install prerequisites remain part of the baseline.

The active manifest verifier passes; canonical serialization/hash is deterministic. A protected D02 readiness file with one byte mutated only in isolated scratch produces BLOCKED / TOOLING_MISMATCH before any host/product call. Offline orchestration tests continue to prove immutable seal, mismatch rejection, cancellation/late-result STOP, exact D02 schedule/MAX and EV4 continuity. No formal driver main entry point was executed.

## Exact qualified bootstrap

1. Windows x64, Git2.56.0.windows.1, Node24.19.0, pnpm11.11.0. Put node/pnpm/git on PATH for nested package scripts. Rust/Cargo are not needed by this build.
2. Clone the authorized GitHub Nodus repository with `git -c core.longpaths=true clone --branch codex/ev14-full-regression-product-audit <authorized-Nodus-URL> <new-directory>`. Verify the exact V3-qualified source checkpoint/branch and origin. For an already-created clone, set repository-local `git config core.longpaths true`. The initial isolated checkout failed on an old evidence path exceeding Windows path limits; enabling this local setting completed checkout. No machine-wide Git setting/history reset was used.
3. Committed .gitattributes controls LF execution/build bytes independently of autocrlf. Historical evidence-specific -text rules remain. The established357-path checkout regression passed autocrlf=true,false,input. Canonical pnpm-lock.yaml SHA-256=9cd9f7ced6f34e2de5d24aac686c58f6affcd512c62d46c41ceabe1ff73b1c58.
4. At root run `pnpm install --frozen-lockfile --store-dir .tmp/pnpm-store`. An offline install from the existing package store was used only in the isolated experiment; it resolved the same pinned dependencies without changing the lockfile.
5. Run `pnpm --filter @nodus/desktop exec install-electron`: the pinned Electron44.2.0 package has an explicit installer instead of automatic lifecycle installation. Cached download or official download verifies package checksums; no old build output is copied.
6. At root run `pnpm build`. Workspace scripts build dependency-ordered packages via tsc; desktop's committed script cleans its outputs via tsc --clean and Vite emptyOutDir, then validates main/preload/renderer/CSP. The existing chunk-size warning is informational.
7. Verify runtime prerequisites: exact Node, Electron and Chrome executable identities must match V3. Chrome must be installed at the committed adapter's Program Files path. Headful hardware renderer and native Win32 observer are prerequisites. No CPU eligibility preview is part of bootstrap.
8. Run `node apps/desktop/scripts/ev14-d-v3-portability.mjs --verify docs/evidence/ev14/EV14_D_TOOLING_MANIFEST_V3.json`: require PASS and approved hash `6eb504c9a23467c85d889f1fc5c3d6c4a0b8193d1fdaecb3f8d886bd5e8bbd6b`.
9. Run Node --test over ev14-d-*.test.mjs, the offline host-policy PowerShell test, focused Vitest clocks/fixture/reset/Frame Undo tests, typecheck, scoped lint, syntax and git diff --check. Historical fixture tests need apps/desktop/.tmp.
10. **Do not rerun either sanity or any formal benchmark under this checkpoint.** A future formal series needs human authorization, a fresh series identity and the exact approved manifest hash. Host eligibility remains UNPROVEN.

## Audits

D02_FIXTURE_READINESS_AUDIT=PASS; D02_TOOLING_AUDIT=PASS for two qualified100/200 paths; EV4_TOOLING_AUDIT=PASS for24/48 native method; BUILD_REPRODUCIBILITY_AUDIT=PASS, preserved101/101 plus isolated exact reproduction; TOOLING_IMMUTABILITY_AUDIT=PASS,160-path verifier/canonical hash/one-byte pre-host rejection/runtime drift rejection; EVIDENCE_INTEGRITY_AUDIT=PASS for current sanity seals and cleanup; PORTABILITY_AUDIT=PASS for documented same-host model; ENGINEERING_AUDIT=PASS in tooling scope. **0Critical /0Important methodology or portability findings remain open within this qualification scope.** Higher-workload real formal readiness, formal host eligibility and acceptance are unexecuted and carry no product verdict.

Validation:49/49 Node tooling tests PASS; focused Vitest44 tests and23 host-policy assertions remain applicable from the migration checkpoint with their sources unchanged; desktop typecheck PASS; scoped ESLint PASS; syntax PASS; git diff --check PASS. Isolated Node/bootstrap verification is recorded in the final delivery report.

Only legitimate tooling/test/line-ending changes, V3 manifest, safe qualification summaries and migration/bootstrap/closure documentation are candidates for the authorized commit `test(ev14): qualify portable V3 performance tooling`. Exact staged secret scan, commit/push and final0/0 are recorded after verification in the final delivery report. No raw process/window/profile evidence is staged.

STOP after normal commit/push. No formal V3 host gate, PERF-01/D02, EV4, EV14-E/F or Phase U.
