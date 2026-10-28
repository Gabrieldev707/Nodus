# EV14-D tooling manifest V2 — prospective host method

The original [V1 manifest](EV14_D_TOOLING_MANIFEST.json), SHA-256 `16ee3c851f9afe3433f47e99efef6dfc1967f11151cf4b229e0bf4cc71533f8b`, and the sealed formal series `ev14-d-formal-20261003t042645z` remain immutable. V1 is superseded **only for a future, separately authorized formal series**; it is the authority for the historical blocked series.

The new [V2 manifest](EV14_D_TOOLING_MANIFEST_V2.json) is canonical compact JSON, `status=FROZEN`, 137 distinct paths, SHA-256 `f58803723edfbf94a43c4eec19695ac057093c82b5b231aaad5f79b0b2618ece`. It carries every V1 file plus the prospective [host-gate method annex](EV14_D_HOST_GATE_METHOD.md) and the safe [non-acceptance host observation summary](performance/ev14-d-host-method-v2-20261003t045213z/summary.json). All 137 path bytes and hashes were verified before writing V2; a future formal runner must verify them again before host sampling.

| V2 role | SHA-256 |
| --- | --- |
| HOST_COLLECTOR | `0aa449639ac285fe2426d22a83804f21260d0ae126064191b7219eeb5621a709` |
| HOST_POLICY | `27506141cd393830b5dd22646df9b642575dcaf19b9bafca10ca70541ff49d8b` |
| FORMAL_RUNNER | `06e46664993b0b71b025d5b8119c0b8a3849fd1d95def61be764b84c8e940141` (unchanged) |
| FORMAL_CORE | `b99492122060451fb22f73c82f0d5a829b2ac7e973608420cb66be4fdc2c1e7f` |
| CONTRACT / envelope validator | `2c8bd99ea414ebb6282fd35fd60e866c56d92c912684b9de94437b676769737c` |
| EVIDENCE_SCHEMA | `1901d9c9947b18e8bcdce24bf6a4c4a15674395fb6bf2d80475eed02099ae1a9` |
| HOST_METHOD_ANNEX | `c5541d12441efe62d6c5cac299f3e3a22642a545e490e21b9e903fc5c6e4b8f4` |

Method qualification is supported by deterministic offline tests for stable/churning identities, CPU maxima/sum, empty/missing telemetry, envelope pairs, terminal STOP, sealing, late-result rejection and manifest mismatch. The one authorized `METHOD_QUALIFICATION / NON_ACCEPTANCE` runtime observation recorded 89 stable classified processes and one start during its three-second interval. It correctly wrote `SAMPLE_VALIDITY=INVALID`, `BLOCKED_BY_METHOD`, null largest/combined CPU and stopped after sample 1. **That observation did not establish host eligibility or a complete two-sample valid host run.** The raw process roster remains local and is not included in V2 or the versioned checkpoint. No formal D02 or EV4 attempt was made.

V2 freezes this prospective method, not an acceptance result. It does not authorize a new formal series. Any future formal execution requires explicit human authorization, a new series identity and an exact V2 hash/path preflight; no silent retry or reuse of V1 evidence is allowed.
