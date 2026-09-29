param(
  [Parameter(Mandatory = $true)][Int64]$TargetHwnd,
  [switch]$Recover
)

Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;

public static class NodusWindowState {
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
  [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
  [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint attach, uint attachTo, bool value);
  [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hWnd, int command);
  [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern IntPtr SetFocus(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
}
"@

function Read-WindowState([IntPtr]$target) {
  $foreground = [NodusWindowState]::GetForegroundWindow()
  [uint32]$foregroundPid = 0
  [void][NodusWindowState]::GetWindowThreadProcessId($foreground, [ref]$foregroundPid)
  $title = [Text.StringBuilder]::new(512)
  [void][NodusWindowState]::GetWindowText($foreground, $title, $title.Capacity)
  $processName = $null
  if ($foregroundPid -gt 0) {
    try { $processName = (Get-Process -Id $foregroundPid -ErrorAction Stop).ProcessName } catch {}
  }
  $rect = [NodusWindowState+RECT]::new()
  $hasRect = [NodusWindowState]::GetWindowRect($target, [ref]$rect)
  [ordered]@{
    timestamp = [DateTimeOffset]::UtcNow.ToString('o')
    exists = [NodusWindowState]::IsWindow($target)
    visible = [NodusWindowState]::IsWindowVisible($target)
    minimized = [NodusWindowState]::IsIconic($target)
    targetIsForeground = $foreground -eq $target
    bounds = if ($hasRect) { [ordered]@{ x = $rect.Left; y = $rect.Top; width = $rect.Right - $rect.Left; height = $rect.Bottom - $rect.Top } } else { $null }
    foregroundHwnd = $foreground.ToInt64()
    foregroundPid = [int]$foregroundPid
    foregroundProcess = $processName
    foregroundTitle = $title.ToString() -replace '\p{Cc}', ' '
  }
}

$target = [IntPtr]::new($TargetHwnd)
$before = Read-WindowState $target
$operations = $null

if ($Recover) {
  $foreground = [NodusWindowState]::GetForegroundWindow()
  [uint32]$foregroundPid = 0
  [uint32]$targetPid = 0
  $foregroundThread = [NodusWindowState]::GetWindowThreadProcessId($foreground, [ref]$foregroundPid)
  $targetThread = [NodusWindowState]::GetWindowThreadProcessId($target, [ref]$targetPid)
  $currentThread = [NodusWindowState]::GetCurrentThreadId()
  $attachedForeground = $false
  $attachedTarget = $false
  try {
    if ($foregroundThread -ne 0 -and $foregroundThread -ne $currentThread) { $attachedForeground = [NodusWindowState]::AttachThreadInput($currentThread, $foregroundThread, $true) }
    if ($targetThread -ne 0 -and $targetThread -ne $currentThread -and $targetThread -ne $foregroundThread) { $attachedTarget = [NodusWindowState]::AttachThreadInput($currentThread, $targetThread, $true) }
    $shown = [NodusWindowState]::ShowWindowAsync($target, 9)
    $raised = [NodusWindowState]::BringWindowToTop($target)
    $foregroundSet = [NodusWindowState]::SetForegroundWindow($target)
    $priorFocus = [NodusWindowState]::SetFocus($target)
    $operations = [ordered]@{ shown = $shown; raised = $raised; foregroundSet = $foregroundSet; priorFocusHwnd = $priorFocus.ToInt64(); attachedForeground = $attachedForeground; attachedTarget = $attachedTarget }
  } finally {
    if ($attachedTarget) { [void][NodusWindowState]::AttachThreadInput($currentThread, $targetThread, $false) }
    if ($attachedForeground) { [void][NodusWindowState]::AttachThreadInput($currentThread, $foregroundThread, $false) }
  }
  Start-Sleep -Milliseconds 250
}

[ordered]@{ before = $before; recovery = $operations; after = Read-WindowState $target } | ConvertTo-Json -Compress -Depth 5
