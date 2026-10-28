# Call and token map

```mermaid
flowchart LR
 S[Send] --> SL[Persist local Source] --> SC[0 LLM calls]
 H[Prepare] --> HL[Compile explicit context] --> HC[0 LLM calls; estimated tokens]
 E[Confirm execution] --> EP[Versioned profile + permission]
 EP --> SH[Shell: native command; 0 Nodus LLM]
 EP --> CX[Codex/Claude: 1 CLI process]
 CX --> VC[Vendor context/tools/history; LLM request count UNKNOWN]
 VC --> US[Raw events may contain tokens; Usage does not ingest]
 SH --> R[Structured Result]
 US --> R
 R --> RL[Deterministic return; 0 extra interpretation calls]
 B[Confirm remote Builder consent] --> BC[Catalog GET] --> BM[1 constrained completion; free-price guard]
```

Code evidence E02/E09/E13/E21/E28/E30; real cycle evidence R01. Browser/provider website internal requests remain UNKNOWN. One CLI process is not one model call. Cost can occur through an explicitly launched AI CLI according to its existing auth route; no auth route was inspected. No monetary amount is manufactured.
