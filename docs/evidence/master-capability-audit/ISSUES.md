# Confirmed fixes and remaining findings

Ten bounded fixes implemented and validated at their stated level. No new major connector or architecture.

| ID | Before | Cause | Change | Validation |
|---|---|---|---|---|
|AUD01|Misleading static connector availability|Static cards implied connectability without runtime|Explicit not-implemented truth in Connections/Builder|Connections tests + native PT/EN screens|
|AUD02|Remote authorization could lose modal ownership|Consent used a noncritical modal|Apply existing critical NavigationDialog contract|Build/controlled dialog tests; configured live consent still BLOCKED_BY_CONFIG|
|AUD03|Long diamond labels clipped into corners|Rectangular label box ignored diamond inscribed area|Inscribed label bounds, bounded lines/full SVG title; source text unchanged|3 geometry tests + native before/after and full saved Source|
|AUD04|Known Handoff warnings remained English|Backend controlled literals bypassed presentation translation|Map only two known warnings, preserve user/raw technical text|Controlled i18n tests; all native warning variants not claimed|
|AUD05|Sixth PTY capacity failure was raw IPC text|Known capacity error lacked actionable headline|Localized close-one/retry headline with collapsed exact detail|Native five/six/release/retry|
|AUD06|Stopped Terminal output vanished after restart|Only in-memory live scrollback read|Recover bounded owned regular-file log; normalize archived control sequences|5 ownership/bounds tests + old marker native restart|
|AUD07|Shutdown could kill removed/already stopping PTY twice|Captured sessions array stale during exits|Skip removed, do not issue second kill while STOPPING|Before two failures, focused after 11 passes + graceful native shutdowns|
|AUD08|Built-in recipe/path titles untranslated in PT|Stored built-in English title treated as user text|Presentation translation only exact builtin ID/version/name; preserve renamed data|4 ownership tests / 22 adjacent tests + native Path titles|
|AUD09|Imported Result appeared after newer local messages|Result imported outside sorted timeline|Merge captured Results/messages/Runs by authoritative time and deduplicate|4 ordering tests /17 adjacent tests + native chronology/restart|
|AUD10|Denied Start feedback disappeared in ~607ms|750ms successful snapshot poll cleared action error|Separate action and snapshot read error; clear action on next attempt|Native before lifecycle; after >5s persistence; revoke/retry real PTY|

Open findings (PARTIAL, not newly confirmed functional breakage): Result changed-files attribution includes preexisting workspace changes; duplicate History Source action returns a generic error; archived Windows terminal output retains redraw whitespace; some raw technical/internal labels remain English; generic ecommerce suggestion lacks specialist depth; full fresh-profile project chooser and live provider flows remain unqualified. Broad closure passed, but earlier timeout sensitivity remains recorded. No confirmed unfixed BROKEN row; this does not prove absence of latent defects.
