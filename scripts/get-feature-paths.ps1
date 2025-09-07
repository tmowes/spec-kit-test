#Requires -Version 7.0

<#
.SYNOPSIS
    Get paths for current feature branch without creating anything
.DESCRIPTION
    Used by commands that need to find existing feature files
.PARAMETER Help
    Show help information
.EXAMPLE
    .\get-feature-paths.ps1
#>

[CmdletBinding()]
param(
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

    # Output paths (don't create anything)
    Write-Output "REPO_ROOT: $($Paths.REPO_ROOT)"
    Write-Output "BRANCH: $($Paths.CURRENT_BRANCH)"
    Write-Output "FEATURE_DIR: $($Paths.FEATURE_DIR)"
    Write-Output "FEATURE_SPEC: $($Paths.FEATURE_SPEC)"
    Write-Output "IMPL_PLAN: $($Paths.IMPL_PLAN)"
    Write-Output "TASKS: $($Paths.TASKS)"
}
catch {
    Write-Error $_.Exception.Message
    exit 1
}
