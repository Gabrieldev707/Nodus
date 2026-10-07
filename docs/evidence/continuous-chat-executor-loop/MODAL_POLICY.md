# Modal ownership and dismissal

NavigationDialog accepts an explicit critical flag. Permission, execution and transfer families default to critical. Remove-project and active-process node-removal confirmation explicitly opt in. These keep backdrop dismissal disabled; X, Cancel and Escape call the existing close handler and honor its pending-work guard.

Other NavigationDialog families dismiss only when the click target is the dialog itself and pointer coordinates are outside its content rectangle. Clicking content never closes the dialog. Native HTML dialog owns focus, Escape and inert background behavior. No security/permission decision is implied by dismissal.

Native qualification: Commands (data-critical=false) outside click closes; Handoff (data-critical=true) outside click stays open and Escape cancels. Narrow Inspector deliberately makes the sidebar inert until closed. Result details retain their existing ownership and are now layered above Conversation Focus.
