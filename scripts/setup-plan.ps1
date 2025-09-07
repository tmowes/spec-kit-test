#Requires -Version 7.0

<#
.SYNOPSIS
    Setup implementation plan structure for current branch
.DESCRIPTION
    Returns paths needed for implementation plan generation
.PARAMETER Json
    Output results in JSON format
.PARAMETER Help
    Show help information
.EXAMPLE
    .\setup-plan.ps1
.EXAMPLE
    .\setup-plan.ps1 -Json
#>

[CmdletBinding()]
param(
    [Parameter()]
    [switch]$Json,

    [Parameter()]
    [switch]$Help
)

$ErrorActionPreference = "Stop"

if ($Help) {
    Get-Help $MyInvocation.MyCommand.Definition -Full
    exit 0
}

try {
    # Import common functions
    $ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
    . (Join-Path $ScriptDir "common.ps1")

    # Get all paths
    $Paths = Get-FeaturePaths

    # Check if on feature branch
    if (!(Test-FeatureBranch $Paths.CURRENT_BRANCH)) {
        exit 1
    }

    # Create specs directory if it doesn't exist
    if (!(Test-Path $Paths.FEATURE_DIR -PathType Container)) {
        New-Item -ItemType Directory -Path $Paths.FEATURE_DIR -Force | Out-Null
    }

    # Copy plan template if it exists
    $Template = Join-Path $Paths.REPO_ROOT "templates" "plan-template.md"
    if (Test-Path $Template -PathType Leaf) {
        Copy-Item $Template $Paths.IMPL_PLAN -Force
    }

    if ($Json) {
        $result = @{
            FEATURE_SPEC = $Paths.FEATURE_SPEC
            IMPL_PLAN = $Paths.IMPL_PLAN
            SPECS_DIR = $Paths.FEATURE_DIR
            BRANCH = $Paths.CURRENT_BRANCH
        } | ConvertTo-Json -Compress

        Write-Output $result
    }
    else {
        # Output all paths for LLM use
        Write-Output "FEATURE_SPEC: $($Paths.FEATURE_SPEC)"
        Write-Output "IMPL_PLAN: $($Paths.IMPL_PLAN)"
        Write-Output "SPECS_DIR: $($Paths.FEATURE_DIR)"
        Write-Output "BRANCH: $($Paths.CURRENT_BRANCH)"
    }
}
catch {
    Write-Error $_.Exception.Message
    exit 1
}
