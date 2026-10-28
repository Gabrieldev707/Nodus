# Scoped polish findings

| ID | Observed problem | Correction | Status |
| --- | --- | --- | --- |
| CP-01 | Oversized account/local Git cards and unused space | Compact overview; branch, short HEAD and change count are scannable; full root/SHA/remotes retained in disclosure. | FIXED |
| CP-02 | Repository cards were difficult to scan and selection unclear | Bounded repository rows, selected state, loaded count, search placeholder and honest no-match/empty states. | FIXED |
| CP-03 | Commits and context looked like technical dumps | Object icons, author/date/SHA metadata, keyboard disclosure, compact explicit Source action and localized object labels. | FIXED |
| CP-04 | Connections lacked visual hierarchy and consistent service identity | External integrations separated from AI browser launchers; compact status badges, official Google logos and readable requirements; unsupported services remain unimplemented. | FIXED |
| CP-05 | Builder fields/actions were misaligned and looked provisional | Aligned provider/model controls and credential row, masked input placeholder, explicit credential presence, separate removal action and preserved per-request consent copy. | FIXED |
| CP-06 | Nodus mark and app icon had insufficient presence | Sidebar mark 17 to 30 px; app-icon symbol viewport 692 to 800 on the same tile; canonical paths/material unchanged; 16–1024 PNGs and seven-frame ICOs regenerated. | FIXED |
| CP-07 | Technical labels and initial state were distracting | Full Git data moved into accessible details; UNKNOWN remains explicit; local Git loading no longer falsely says unavailable; model display names are friendly while original IDs remain unchanged and inspectable. | FIXED |
| CP-08 | Profile/repository URLs were not usable actions | Explicit browser open actions restricted in main process to constructed https://github.com profile/repository destinations after verified connection; malformed/foreign URLs rejected. | FIXED |
| CP-09 | Global input padding caused search-icon/text overlap | Scoped input class wins the cascade; native computed left inset is 34 px; final captures verified. | FIXED |

No blocking product finding remains. Tool observer errors (unavailable native observer, a minimized window screenshot timeout and an ambiguous text selector) were corrected by restoring the owned packaged window and using observed public controls; they are not product failures. The first search-padding correction lost to a more specific global rule; the final scoped class and measured 34 px inset resolve it.
