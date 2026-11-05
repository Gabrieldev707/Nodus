[CmdletBinding(DefaultParameterSetName='Review')]
param(
    [Parameter(Mandatory=$true)][string]$ConfigurationPath,
    [Parameter(Mandatory=$true,ParameterSetName='Review')][Guid]$ProjectId,
    [Parameter(Mandatory=$true,ParameterSetName='Review')][string]$Goal,
    [Parameter(Mandatory=$true,ParameterSetName='List')][switch]$ListProjects,
    [ValidateSet('READ','ORGANIZE','DELEGATE')][string]$Mode = 'READ',
    [ValidateSet('REPORT','VALUE')][string]$AnswerFormat = 'REPORT',
    [ValidateRange(0.001,0.25)][decimal]$BudgetUsd = 0.05,
    [ValidateRange(1,12)][int]$MaxTurns = 8,
    [switch]$Run
)
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$runtime = Join-Path $projectRoot 'apps/desktop/mcp/node.exe'
$plugin = Join-Path $projectRoot 'apps/desktop/mcp/supervisor.mjs'
if (-not (Test-Path -LiteralPath $runtime) -or -not (Test-Path -LiteralPath $plugin)) { throw 'Execute scripts/prepare-mcp.ps1 primeiro.' }
$configuration = (Resolve-Path -LiteralPath $ConfigurationPath).Path
if ($ListProjects) {
    & $runtime $plugin --config $configuration --list-projects
    if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel listar os projetos autorizados.' }
    return
}
$arguments = @($plugin, '--config', $configuration, '--project', $ProjectId.ToString(), '--goal', $Goal, '--mode', $Mode, '--format', $AnswerFormat, '--budget', $BudgetUsd.ToString([Globalization.CultureInfo]::InvariantCulture), '--turns', $MaxTurns.ToString(), '--env-file', (Join-Path $projectRoot '.env.local'), '--reports', (Join-Path $projectRoot '.data/supervisor'))
if ($Run) { $arguments += '--run' }
Write-Host ('Supervisor do Nodus | Modo: ' + $Mode + ' | Orcamento maximo por rodada: US$ ' + $BudgetUsd.ToString([Globalization.CultureInfo]::InvariantCulture))
if (-not $Run) { Write-Host 'Somente conferencia da conexao. Use -Run para autorizar a rodada com este objetivo.' }
& $runtime @arguments
if ($LASTEXITCODE -ne 0) { throw 'O supervisor parou. Confira o codigo e o registro local; ele nao repete escritas automaticamente.' }
