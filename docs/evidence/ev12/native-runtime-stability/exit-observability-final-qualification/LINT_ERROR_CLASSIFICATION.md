# Six-Error Scoped-Lint Classification

This classification precedes the authorized repair. The authoritative scoped lint reproduced exactly six `no-undef` errors and zero warnings.

| File and line | Symbol | Execution context | Expected runtime | Validity | Minimum correction |
| --- | --- | --- | --- | --- | --- |
| `ev12-canonical-harness-recovery.mjs:34` | `document` | Function serialized into Playwright `page.evaluate` | Chromium renderer DOM | Valid browser global | Narrow file-level ESLint global declaration |
| `ev12-canonical-harness-recovery.mjs:35` | `window` | Function serialized into Playwright `page.evaluate` | Chromium renderer Window | Valid browser global | Narrow file-level ESLint global declaration |
| `ev12-canonical-harness-recovery.mjs:36` | `document` | Function serialized into Playwright `page.evaluate` | Chromium renderer DOM | Valid browser global | Same narrow declaration |
| `ev12-canonical-harness-recovery.mjs:37` | `document` | Function serialized into Playwright `page.evaluate` | Chromium renderer DOM | Valid browser global | Same narrow declaration |
| `ev12-canonical-harness-recovery.test.mjs:205` | `URL` | Node test assertion constructs a URL from `import.meta.url` | Node.js WHATWG URL global | Valid Node global | Narrow file-level ESLint global declaration |
| `ev12-cdp-launch.test.mjs:15` | `queueMicrotask` | Node test fake schedules an asynchronous exit event | Node.js microtask global | Valid Node global | Narrow file-level ESLint global declaration |

Root cause: the repository's ESLint flat configuration enables recommended `no-undef` rules but does not register browser or Node environment globals. The established repository convention is a narrow `/* global ... */` declaration at the top of scripts that intentionally execute against those globals. No runtime implementation, behavior, production source, or global ESLint rule needs to change.

