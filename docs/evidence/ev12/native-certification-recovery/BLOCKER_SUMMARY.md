# EV12 Native Certification Recovery — proved blocker

Date: 2026-09-14

## Formal state

EV12 remains **FAIL / PENDING CERTIFICATION**.

EV13 STARTED: NO  
EV14 STARTED: NO

## Root-cause result

- Exit decimal: `-1073741515`
- Exit hexadecimal: `0xC0000135`
- Windows meaning: `STATUS_DLL_NOT_FOUND`; mapped Win32 error `126` (`ERROR_MOD_NOT_FOUND`).
- ROOT CAUSE: intermittent Windows GPU subprocess loader/dependency failure on this host. The exact missing module is UNPROVEN.
- ROOT CAUSE CONFIDENCE: high for the failure boundary; low for the exact module/environmental mechanism.
- PRODUCT BUG: NO (high confidence for EV12 application code).
- ENVIRONMENTAL ISSUE: YES; exact mechanism UNPROVEN.

`GPU process isn't usable` is the final Chromium consequence after repeated GPU subprocess exits; it does not identify a driver, hardware, Electron, or application defect by itself.

## Validity correction

The EV12 synthetic evidence seam called `app.disableHardwareAcceleration()` when `NODUS_EV12_FIXTURE=1`. That was equivalent to the prohibited GPU workaround. It was removed and an enforcement test was added.

All earlier evidence directories remain unchanged, but native runs performed through that seam are not valid final certification under the recovery contract.

## Evidence summary

- The Electron 44.2.0 distribution matched the official cached archive (73/73 files).
- Minimal Electron and Nodus reached ready in short product-default smokes with no GPU flags.
- After removal of the acceleration override, full acceptance reproduced nine GPU exits at `0xC0000135` and then `GPU process isn't usable`.
- Playwright `_electron.launch` reproduced the failure with a minimal app and with Nodus.
- Renderer-only CDP reduced a main-process-inspector confounder and passed multiple isolated runs, but full EV12 acceptance still reproduced the GPU failure. Reliability is therefore not established.
- Process Monitor changes the reproduction: launches that fail outside capture completed during capture. Successful traces contained no unresolved DLL candidate and cannot prove the missing module.
- No matching faulting-module entry was found in Windows Application Event Log.
- `sxstrace` could not start without elevation (`StartTrace: Access denied`); it produced no trace.
- After the large Process Monitor captures the host also stopped launching trivial shell commands for several minutes. No user process was terminated and no runtime, driver, package, or system setting was changed.

## Changes

- Removed the invalid EV12-only hardware-acceleration override from `apps/desktop/electron/main/index.ts`.
- Added tests rejecting GPU-disabling certification behavior.
- Added diagnostic launchers and Process Monitor sanitization.
- Changed the acceptance harness to attempt a normal executable launch with renderer-only CDP, without Node-main inspection or GPU flags. This did not restore reliable full acceptance.

## Certification boundary

- NODUS_DESKTOP_READY: observed in short normal smokes, not reliable enough for closure.
- Permissions, Recovery, Import/Export: implementation/automated tests remain PASS; earlier native screenshots are preserved but invalid for final certification because hardware acceleration had been disabled.
- Native performance: PENDING; not executed after the proved blocker.
- UX re-audit: PARTIAL / PENDING.
- Fresh post-recovery regression/integrity closure: PENDING.

Per the explicit STOP contract, work stops on this proved blocking cause. EV4 was not touched. No feature, EV13, or EV14 work was started.
