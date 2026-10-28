# EV15-C execution attempts and repaired findings

Final evidence contains successful scoped checks; failed attempts were investigated and retested, not counted as PASS. Private raw attempts remain in the calling workspace; human contents/SQLite files are not published.

- Initial separate renderer build resolved frozen domain dist and lacked the new enum; validation Vite config now explicitly resolves development package exports. Original frozen dist was untouched.
- Initial Electron launch lacked GraphQL transitive links in the validation runtime; package dependency junctions corrected.
- Sandboxed tsc could not resolve installed junction dependencies; identical configs on the authorized host passed. Baseline unrelated types were not rewritten.
- Migration test fixture initially named an old project column incorrectly; corrected fixture to repository column; latest migration checks pass.
- Native Focus capture overlap and retained Inspector inert ownership were real product findings I001/I002, repaired and exercised again.
- Search 'ação' also matched the supplied human response; replaced the invalid exclusion oracle with 'Histórico sintético'. Partial pin state was accounted for with unpin/pin.
- Narrow/zoom native pointer failed on a collapsed list row (I003); final actual mouse click and both zooms pass. A persisted validation zoom also required resetting zoom before launch geometry checks.
- Final command locator initially matched sidebar and header; scoped to first visible command button. The native Focus return oracle first assumed a native dialog, but Focus is an ARIA modal. Further diagnostics exposed actual body focus and nested Escape handling (I004); repaired, rebuilt, final native Focus remains open and focused.
- Updated env.d.ts to ordinary type imports after changed-file lint rejected import() annotations. Final changed-file lint and renderer check pass.

No formal performance series was run. No assertion of kill during an archive IPC call: native staged import was interrupted before Save; a separate isolated SQLite child was killed before transaction COMMIT. No real provider history read or login automated.
