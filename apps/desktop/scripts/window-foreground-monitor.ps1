param(
  [Parameter(Mandatory = $true)][Int64]$TargetHwnd,
  [Parameter(Mandatory = $true)][string]$OutputPath,
  [int]$IntervalMs = 100,
  [int]$DurationSeconds = 180
)

Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;

public static class NodusWindowProbe {
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }

  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();

  [DllImport("user32.dll")]
  public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

  [DllImport("user32.dll")]
  public static extern bool IsIconic(IntPtr hWnd);

  [DllImport("user32.dll")]
  public static extern bool IsWindowVisible(IntPtr hWnd);

  [DllImport("user32.dll")]
  public static extern bool IsWindow(IntPtr hWnd);

  [DllImport("user32.dll")]
  public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);

  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
}
"@

$target = [IntPtr]::new($TargetHwnd)
$deadline = [DateTimeOffset]::UtcNow.AddSeconds($DurationSeconds)
$sequence = 0

while ([DateTimeOffset]::UtcNow -lt $deadline) {
  $foreground = [NodusWindowProbe]::GetForegroundWindow()
  [uint32]$foregroundPid = 0
  [void][NodusWindowProbe]::GetWindowThreadProcessId($foreground, [ref]$foregroundPid)
  $title = [Text.StringBuilder]::new(512)
  [void][NodusWindowProbe]::GetWindowText($foreground, $title, $title.Capacity)
  $processName = $null
  if ($foregroundPid -gt 0) {
    try { $processName = (Get-Process -Id $foregroundPid -ErrorAction Stop).ProcessName } catch {}
  }
  $rect = [NodusWindowProbe+RECT]::new()
  $hasRect = [NodusWindowProbe]::GetWindowRect($target, [ref]$rect)
  $record = [ordered]@{
    sequence = $sequence
    timestamp = [DateTimeOffset]::UtcNow.ToString('o')
    foregroundHwnd = $foreground.ToInt64()
    foregroundPid = [int]$foregroundPid
    foregroundProcess = $processName
    foregroundTitle = $title.ToString() -replace '\p{Cc}', ' '
    targetHwnd = $TargetHwnd
    targetExists = [NodusWindowProbe]::IsWindow($target)
    targetIsForeground = $foreground -eq $target
    targetVisible = [NodusWindowProbe]::IsWindowVisible($target)
    targetMinimized = [NodusWindowProbe]::IsIconic($target)
    targetBounds = if ($hasRect) { [ordered]@{ x = $rect.Left; y = $rect.Top; width = $rect.Right - $rect.Left; height = $rect.Bottom - $rect.Top } } else { $null }
  }
  Add-Content -LiteralPath $OutputPath -Value ($record | ConvertTo-Json -Compress -Depth 4) -Encoding utf8
  $sequence++
  Start-Sleep -Milliseconds $IntervalMs
}
