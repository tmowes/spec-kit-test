#Requires -Version 7.0

<#
.SYNOPSIS
    Create a new feature with branch, directory structure, and template
.DESCRIPTION
    Creates a new feature branch and initializes the specification directory structure
.PARAMETER FeatureDescription
    Description of the feature to create
.PARAMETER Json
    Output results in JSON format
.PARAMETER Help
    Show help information
.EXAMPLE
    .\create-new-feature.ps1 "Build a photo organizer application"
.EXAMPLE
    .\create-new-feature.ps1 -Json "Build a photo organizer application"
#>

[CmdletBinding()]
param(
    [Parameter(Mandatory = $true, Position = 0, ValueFromRemainingArguments = $true)]
    [string[]]$FeatureDescription,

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

# Join feature description if it's an array
$FeatureDescriptionText = $FeatureDescription -join " "

if ([string]::IsNullOrWhiteSpace($FeatureDescriptionText)) {
    Write-Error "Usage: $($MyInvocation.MyCommand.Name) [-Json] <feature_description>"
    exit 1
}

try {
    # Get repository root
    $RepoRoot = git rev-parse --show-toplevel
    if ($LASTEXITCODE -ne 0) {
        throw "Not in a git repository"
    }

    $SpecsDir = Join-Path $RepoRoot "specs"

    # Create specs directory if it doesn't exist
    if (!(Test-Path $SpecsDir)) {
        New-Item -ItemType Directory -Path $SpecsDir -Force | Out-Null
    }

    # Find the highest numbered feature directory
    $Highest = 0
    if (Test-Path $SpecsDir) {
        Get-ChildItem -Path $SpecsDir -Directory | ForEach-Object {
            if ($_.Name -match '^(\d+)') {
                $Number = [int]$matches[1]
                if ($Number -gt $Highest) {
                    $Highest = $Number
                }
            }
        }
    }

    # Generate next feature number with zero padding
    $Next = $Highest + 1
    $FeatureNum = $Next.ToString("000")

    # Create branch name from description
    $BranchName = $FeatureDescriptionText.ToLower() -replace '[^a-z0-9]', '-' -replace '-+', '-' -replace '^-', '' -replace '-$', ''

    # Extract 2-3 meaningful words
    $Words = ($BranchName -split '-' | Where-Object { $_ -ne '' } | Select-Object -First 3) -join '-'

    # Final branch name
    $BranchName = "$FeatureNum-$Words"

    # Create and switch to new branch
    git checkout -b $BranchName
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to create branch $BranchName"
    }

    # Create feature directory
    $FeatureDir = Join-Path $SpecsDir $BranchName
    if (!(Test-Path $FeatureDir)) {
        New-Item -ItemType Directory -Path $FeatureDir -Force | Out-Null
    }

    # Copy template if it exists
    $Template = Join-Path $RepoRoot "templates" "spec-template.md"
    $SpecFile = Join-Path $FeatureDir "spec.md"

    if (Test-Path $Template) {
        Copy-Item $Template $SpecFile
    }
    else {
        Write-Warning "Template not found at $Template"
        New-Item -ItemType File -Path $SpecFile -Force | Out-Null
    }

    if ($Json) {
        $result = @{
            BRANCH_NAME = $BranchName
            SPEC_FILE = $SpecFile
            FEATURE_NUM = $FeatureNum
        } | ConvertTo-Json -Compress
        Write-Output $result
    }
    else {
        # Output results for the LLM to use (legacy key: value format)
        Write-Output "BRANCH_NAME: $BranchName"
        Write-Output "SPEC_FILE: $SpecFile"
        Write-Output "FEATURE_NUM: $FeatureNum"
    }
}
catch {
    Write-Error $_.Exception.Message
    exit 1
}
