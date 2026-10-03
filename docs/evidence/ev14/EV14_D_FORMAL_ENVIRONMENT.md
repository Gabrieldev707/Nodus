# EV14-D formal execution environment (prospective V4)

Authority is limited to environment discovery/inheritance. No host sampling, D02, EV4 or product interaction is permitted during qualification. The terminal V3 formal series ev14-d-formal-v3-20261003tformal01 is immutable BLOCKED_BY_METHOD before sample 1.

## Observed process chain and cause

The tool shell is bundled PowerShell 7. It directly invoked the exact qualified Node executable by absolute path. Node used child_process.spawn('powershell.exe', args, {cwd: repo, windowsHide: true, stdio: pipes}) without an env override. Windows PowerShell 5 inherited Node's process snapshot. It called bare git at the sourceHead lookup. That inherited PATH had no Git directory, although the registered machine PATH contained Git. No partial env object or sanitizing wrapper occurred inside the runner. The available interactive-session Git identity in the user screenshot and registered installation path explain why a newly opened terminal could resolve Git while the long-running Codex environment could not. Root classification: PARENT_PATH_STALE_VS_REGISTERED_MACHINE_PATH; stale process snapshot, not child PATH replacement.

The preflight oracle also exposed PSModulePath inheritance from bundled PowerShell 7 into Windows PowerShell 5: Get-FileHash failed discovery despite a later Windows module entry. Prepending the selected Windows PowerShell's own Modules directory qualified that command. Required commands are only resolved, never invoked for CPU/process/GPU telemetry.

## Deterministic propagation

Require nonempty parent PATH; absent PATH blocks. Copy the entire parent environment and merge deliberate overrides case-insensitively. Preserve inherited PATH entries, append registered Windows Machine and User PATH entries, deduplicate case-insensitively, and prepend the active exact Node directory. Git is discovered by ordered PATH/PATHEXT lookup; no machine-specific Git install path is encoded. Resolve PowerShell from the inherited environment. Prepend its own Modules directory to inherited PSModulePath. Explicitly bind executable identities using NODUS_EV14_ENV_IDENTITY. No credential/environment store is inspected or dumped.

Before formal series creation, verify the manifest/runtime and execute the PowerShell oracle with exactly the cwd, env object, resolved PowerShell executable and execFile API used to qualify collection. The collector uses spawn with that same object and executable, then repeats the same oracle immediately before sampling. Git --version, Node --version, repo root, exact branch and HEAD must succeed. The child proves cwd, PATH digest, PATHEXT, PSModulePath digest and executable hashes. All adapters inherit the qualified snapshot; the native adapter retains only its existing deliberate fixture overrides and filtering.

Git, Node, Windows PowerShell, Chrome, Electron and powercfg are required and recorded with path, version and hash. Chrome/Electron are checked by file identity and version metadata without launching them. pnpm is NOT_USED_BY_FORMAL_EXECUTION and is not a formal prerequisite. PowerShell foreground/native-state observer scripts are already protected by the inherited manifest; their existing canonical Windows PowerShell executable is the same available Windows binary. No observer is started in environment qualification.

## Separate qualification boundary

The explicit --qualify-environment entry point does not create a formal series. It uses TOOLING_QUALIFICATION / NON_ACCEPTANCE and the same runner/collector chain. The collector writes an exclusive fsynced environment receipt then returns before the host plan, process snapshots and sample loop. The runner writes an exclusive fsynced summary. The sanity has a 60-second cancellation deadline, owned child cleanup, no retry and no CPU preview. Exactly one collector sanity is authorized after deterministic validation. Read-only oracle qualification before that sanity is distinct and never starts the collector.

## Version impact and remaining authority

Prospective V4 rehashes the changed runner, collector, core verifier and LF policy, and adds the environment component, oracle, focused tests and this policy. V1, V2 and V3 manifests and historical sealed series are preserved byte-for-byte. V3 is no longer prospectively executable with modified protected files; V4 retains all product/runtime/workload/protocol/threshold bytes from V3. It freezes discovered Git, Windows PowerShell and powercfg hashes in environmentIdentity in addition to inherited Node/Chrome/Electron runtimeIdentity. A one-byte mismatch must reject before environment discovery or series creation.

Environment qualification has zero new Critical/Important findings only after its tests, audits and one sanity pass. The older explicit HOST_ID envelope finding remains OPEN outside this PATH-only repair scope. V4 does not claim complete formal evidence qualification or authorize another acceptance series. EV14-D stays OPEN; EV4-PERF-001 OPEN; EV4-SEQUENCE-WAIVER-001 REMAINS_ACTIVE. Separate human authority is required for future formal execution and resolution of the retained envelope issue.

## V4.1 canonical-index finalization

The one environment sanity observed V4 manifest cde882211877af8355cbbf17abd831e2637f36e337c485d2947be8043f7a0040. A pre-push index audit found that the test file alone had local CRLF bytes despite its existing canonical LF Git policy. Prospective V4.1 normalizes that non-executed test file and appends this authority clarification. No runner, collector, oracle, preflight component, executable, product, build output, workload, protocol or threshold byte changes after the single sanity. V4 and its receipt remain unchanged. V4.1 derives environment qualification only from those identical execution identities, with focused tests repeated for the normalized test. This is not another sanity or performance series. The safe index records both hashes and the complete two-file non-runtime difference.
