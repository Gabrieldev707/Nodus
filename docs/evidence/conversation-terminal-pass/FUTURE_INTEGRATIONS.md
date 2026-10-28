# Future integration requirements

This pass implements no new remote connector or OAuth flow. Browser login is never proof of a Nodus connection. Preserve explicit authorization and truthful Connected / Not connected / Unavailable / Configuration required / Unqualified states.

Priority: GitHub, Google Drive, Gmail, Google Calendar, Notion, then Chrome/Edge Browser Sources.

GitHub: explicit provider authentication; expose the authenticated identity/avatar, selected repository, branch, commits, remote, ahead/behind and sync state only when supported by verified remote data. Local repository inspection remains distinctly local.

Google Drive: browse deliberately, select documents/assets, create Sources, select project context and include selected content in Handoff review. No automatic bulk ingestion.

Gmail / Calendar / Notion: narrowly scoped human consent, deliberate item selection and immutable provenance; review content before remote transfer or execution.

Chrome / Edge: explicit source capture from the selected page; preserve origin and capture time. Do not copy cookies or reuse browser authentication silently.

No passwords stored, no hidden authentication, no fabricated connection state. Each integration needs its own qualification and permission review.
