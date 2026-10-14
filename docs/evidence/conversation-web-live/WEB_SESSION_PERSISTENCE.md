# WEB session persistence

Date: 2026-10-13. Baseline: c880c5db2f35113346f51e92da2279ee21c25472. Branch: codex/nodus-brand-integration.

| Property | Existing implementation | Live authenticated result |
| --- | --- | --- |
| Provider isolation | Three distinct persistent partitions | NOT_TESTED with accounts |
| Leave Focus/change provider | Active view closed; metadata reset | Account persistence NOT_TESTED |
| Disconnect | Closes view without clearing storage | Logout NOT_TESTED; disconnect is not provider logout |
| Restart | Same partition names; gateway confirmation resets UNKNOWN | Authenticated persistence NOT_TESTED |
| Same chat | Home URL reloaded; remote conversation ID not stored | NOT_TESTED; provider owns history selection |
| Reset | Separate human confirmation, selected partition only | No account storage was cleared |

UI disconnect/provider selection/Focus return were exercised during the 36-case public-page matrix. This verifies navigation controls and public layout only. Persistent storage was not inspected, copied or cleared. The frontend patch does not change persistence. Authentication, real chat responses, logout, authenticated return to the same chat and authenticated restart persistence remain unqualified. No provider DOM, cookies, tokens, passwords or private account history were extracted. Public webpage loading is not authenticated integration. The browser session is separate from Nodus. No API, CLI or Builder credentials were reused.

WEB history belongs to the provider. Nodus keeps explicit local excerpts/Sources/Handoffs only; no automatic remote-history import or scraping was added. Persistence score: NOT_QUALIFIED.
