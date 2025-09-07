#Requires -Version 7.0

<#
.SYNOPSIS
    Check that implementation plan exists and find optional design documents
.DESCRIPTION
    Validates that required files exist for task generation and lists available optional documents
.PARAMETER Json
    Output results in JSON format
.PARAMETER Help
    Show help information
.EXAMPLE
    .\check-task-prerequisites.ps1
.EXAMPLE
    .\check-task-prerequisites.ps1 -Json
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

    # Check if feature directory exists
    if (!(Test-Path $Paths.FEATURE_DIR -PathType Container)) {
        Write-Error "ERROR: Feature directory not found: $($Paths.FEATURE_DIR)"
        Write-Error "Run /specify first to create the feature structure."
        exit 1
    }

    # Check for implementation plan (required)
    if (!(Test-Path $Paths.IMPL_PLAN -PathType Leaf)) {
        Write-Error "ERROR: plan.md not found in $($Paths.FEATURE_DIR)"
        Write-Error "Run /plan first to create the plan."
        exit 1
    }

    if ($Json) {
        # Build array of available docs that actually exist
        $docs = @()
        if (Test-Path $Paths.RESEARCH -PathType Leaf) { $docs += "research.md" }
        if (Test-Path $Paths.DATA_MODEL -PathType Leaf) { $docs += "data-model.md" }
        if ((Test-Path $Paths.CONTRACTS_DIR -PathType Container) -and
            (Get-ChildItem $Paths.CONTRACTS_DIR -ErrorAction SilentlyContinue | Measure-Object).Count -gt 0) {
            $docs += "contracts/"
        }
        if (Test-Path $Paths.QUICKSTART -PathType Leaf) { $docs += "quickstart.md" }

        $result = @{
            FEATURE_DIR = $Paths.FEATURE_DIR
            AVAILABLE_DOCS = $docs
        } | ConvertTo-Json -Compress

        Write-Output $result
    }
    else {
        # List available design documents (optional)
        Write-Output "FEATURE_DIR:$($Paths.FEATURE_DIR)"
        Write-Output "AVAILABLE_DOCS:"

        # Use common check functions
        Test-FileExists $Paths.RESEARCH "research.md"
        Test-FileExists $Paths.DATA_MODEL "data-model.md"
        Test-DirHasFiles $Paths.CONTRACTS_DIR "contracts/"
        Test-FileExists $Paths.QUICKSTART "quickstart.md"
    }

    # Always succeed - task generation should work with whatever docs are available
    exit 0
}
catch {
    Write-Error $_.Exception.Message
    exit 1
}
