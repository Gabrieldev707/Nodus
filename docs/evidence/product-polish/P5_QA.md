# P5 — native visual corrections

Native comparison found an existing provider presentation mismatch: the CSS selector expected canonical AUTH_REQUIRED while the renderer supplied a translated label. The data attribute now receives the canonical state; visible status receives enumLabel. No gateway state transition, bounds owner, auth confirmation, release, consent or provider service changed.

Conversation now keeps Add to Handoff as its primary capture action, with Save to History secondary. Save Capture in the explicit archive confirmation remains primary. The provider overflow uses a labeled MoreHorizontal icon and established provider display names.

Final renderer/desktop typecheck and product lint passed. 110 relevant existing tests passed after these corrections, with no ignored or failed tests.

Narrow capture initially tried to click an inert background Focus button while the responsive Inspector owned modality. The acquisition helper now dismisses the Inspector through its actual Close control before using Focus. This respects the existing focus trap; no product code change or forced click was required. Source capture ambiguity was corrected by scoping the first Focus source owner. Failed acquisition attempts remain in the evidence.
