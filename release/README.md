# Internal desktop package target

Product target: **Nodus 0.0.1**, unsigned Windows x64 directory package. `desktop.json` is release metadata; `scripts/package-desktop.mjs` creates product/runtime manifests from isolated compiled output. Frozen development manifests retain their historical version.

Set NODUS_COMPILED_DESKTOP to the qualified compiled desktop directory and NODUS_PACKAGE_OUTPUT to a new output outside the frozen checkout, then run the packager. Existing outputs are refused. CLI executors require separately installed authorized tools; local Canvas/Library/Builder/History do not require an account/model. Data belongs to the selected Electron userData profile, not the application directory.

See [G readiness](../docs/evidence/ev15/g/REPORT.md) and [the exact supported/unqualified/deferred boundary](../docs/evidence/ev15/g/RELEASE_BOUNDARY.md). Embedded provider authentication and Claude live remain unqualified. Installer/signing/updater/public publication are deferred. No release/tag is created by this configuration.
