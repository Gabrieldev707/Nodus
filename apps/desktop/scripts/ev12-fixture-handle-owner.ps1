param(
  [Parameter(Mandatory = $true)][string]$FixturePath,
  [string]$KnownPids = ''
)

$ErrorActionPreference = 'Stop'

$source = @'
using System;
using System.Text;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;

public static class Ev12RestartManagerProbe {
  [StructLayout(LayoutKind.Sequential)]
  public struct RM_UNIQUE_PROCESS {
    public int dwProcessId;
    public System.Runtime.InteropServices.ComTypes.FILETIME ProcessStartTime;
  }

  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public struct RM_PROCESS_INFO {
    public RM_UNIQUE_PROCESS Process;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 256)] public string strAppName;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 64)] public string strServiceShortName;
    public uint ApplicationType;
    public uint AppStatus;
    public uint TSSessionId;
    [MarshalAs(UnmanagedType.Bool)] public bool bRestartable;
  }

  [DllImport("rstrtmgr.dll", CharSet = CharSet.Unicode)]
  private static extern int RmStartSession(out uint handle, int flags, StringBuilder sessionKey);
  [DllImport("rstrtmgr.dll", CharSet = CharSet.Unicode)]
  private static extern int RmRegisterResources(uint handle, uint fileCount, string[] fileNames, uint appCount, IntPtr apps, uint serviceCount, IntPtr services);
  [DllImport("rstrtmgr.dll")]
  private static extern int RmGetList(uint handle, out uint needed, ref uint count, [Out] RM_PROCESS_INFO[] affected, ref uint rebootReasons);
  [DllImport("rstrtmgr.dll")]
  private static extern int RmEndSession(uint handle);

  public static RM_PROCESS_INFO[] Users(string[] files) {
    uint handle;
    var key = new StringBuilder(33);
    int code = RmStartSession(out handle, 0, key);
    if (code != 0) throw new InvalidOperationException("RmStartSession: " + code);
    try {
      code = RmRegisterResources(handle, (uint)files.Length, files, 0, IntPtr.Zero, 0, IntPtr.Zero);
      if (code != 0) throw new InvalidOperationException("RmRegisterResources: " + code);
      uint needed = 0, count = 0, reasons = 0;
      code = RmGetList(handle, out needed, ref count, null, ref reasons);
      if (code == 0) return new RM_PROCESS_INFO[0];
      if (code != 234) throw new InvalidOperationException("RmGetList: " + code);
      var users = new RM_PROCESS_INFO[needed];
      count = needed;
      code = RmGetList(handle, out needed, ref count, users, ref reasons);
      if (code != 0) throw new InvalidOperationException("RmGetList: " + code);
      if (count == users.Length) return users;
      var exact = new RM_PROCESS_INFO[count];
      Array.Copy(users, exact, count);
      return exact;
    } finally { RmEndSession(handle); }
  }
}
'@

$registeredFiles = @()
$users = @()
$probeError = $null
try {
  Add-Type -TypeDefinition $source -ErrorAction Stop
  $registeredFiles = @(Get-ChildItem -LiteralPath $FixturePath -File -Recurse -Force -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
  if ($registeredFiles.Count -gt 0) {
    $users = @([Ev12RestartManagerProbe]::Users([string[]]$registeredFiles))
  }
} catch {
  $probeError = $_.Exception.Message
}

$known = @($KnownPids.Split(',') | Where-Object { $_ -match '^\d+$' } | ForEach-Object { [int]$_ })
$ownerPids = @($users | ForEach-Object { $_.Process.dwProcessId })
$inventory = @()
$inventoryError = $null
try {
  $inventory = @(Get-CimInstance Win32_Process | Where-Object {
    $known -contains $_.ProcessId -or $ownerPids -contains $_.ProcessId -or
    ($_.CommandLine -and $_.CommandLine.Contains($FixturePath))
  } | ForEach-Object {
    [pscustomobject]@{ pid = $_.ProcessId; parentPid = $_.ParentProcessId; process = $_.Name; path = $_.ExecutablePath; commandLine = $_.CommandLine }
  })
} catch {
  $inventoryError = $_.Exception.Message
}

$processes = @($users | ForEach-Object {
  $pidValue = $_.Process.dwProcessId
  $info = $inventory | Where-Object { $_.pid -eq $pidValue } | Select-Object -First 1
  [pscustomobject]@{
    pid = $pidValue
    process = if ($info) { $info.process } else { $_.strAppName }
    path = if ($info -and $info.path) { $info.path } else { 'UNKNOWN' }
    parentPid = if ($info) { $info.parentPid } else { 'UNKNOWN' }
  }
})

$status = if ($probeError) { 'ERROR' } elseif ($processes.Count -gt 0) { 'PASS' } else { 'NO_OWNER' }
[pscustomobject]@{
  status = $status
  method = 'WINDOWS_RESTART_MANAGER_REGISTERED_FILES'
  registeredFiles = $registeredFiles
  processes = $processes
  inventory = $inventory
  error = $probeError
  inventoryError = $inventoryError
} | ConvertTo-Json -Depth 8 -Compress
