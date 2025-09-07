#Requires -Version 7.0

<#
.SYNOPSIS
    Common functions and variables for all PowerShell scripts
.DESCRIPTION
    Contains shared functions used across the spec-kit-test script suite
#>

# Get repository root
function Get-RepoRoot {
    try {
        $root = git rev-parse --show-toplevel
        if ($LASTEXITCODE -ne 0) {
            throw "Not in a git repository"
        }
        return $root
    }
    catch {
        throw "Failed to get repository root: $_"
    }
}

# Get current branch
function Get-CurrentBranch {
    try {
        $branch = git rev-parse --abbrev-ref HEAD
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to get current branch"
        }
        return $branch
    }
    catch {
        throw "Failed to get current branch: $_"
    }
}

# Check if current branch is a feature branch
function Test-FeatureBranch {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Branch
    )

    if ($Branch -notmatch '^[0-9]{3}-') {
        Write-Error "ERROR: Not on a feature branch. Current branch: $Branch"
        Write-Error "Feature branches should be named like: 001-feature-name"
        return $false
    }
    return $true
}

# Get feature directory path
function Get-FeatureDir {
    param(
        [Parameter(Mandatory = $true)]
        [string]$RepoRoot,

        [Parameter(Mandatory = $true)]
        [string]$Branch
    )

    return Join-Path $RepoRoot "specs" $Branch
}

# Get all standard paths for a feature
function Get-FeaturePaths {
    try {
        $RepoRoot = Get-RepoRoot
        $CurrentBranch = Get-CurrentBranch
        $FeatureDir = Get-FeatureDir $RepoRoot $CurrentBranch

        return @{
            REPO_ROOT = $RepoRoot
            CURRENT_BRANCH = $CurrentBranch
            FEATURE_DIR = $FeatureDir
            FEATURE_SPEC = Join-Path $FeatureDir "spec.md"
            IMPL_PLAN = Join-Path $FeatureDir "plan.md"
            TASKS = Join-Path $FeatureDir "tasks.md"
            RESEARCH = Join-Path $FeatureDir "research.md"
            DATA_MODEL = Join-Path $FeatureDir "data-model.md"
            QUICKSTART = Join-Path $FeatureDir "quickstart.md"
            CONTRACTS_DIR = Join-Path $FeatureDir "contracts"
        }
    }
    catch {
        throw "Failed to get feature paths: $_"
    }
}

# Check if a file exists and report
function Test-FileExists {
    param(
        [Parameter(Mandatory = $true)]
        [string]$FilePath,

        [Parameter(Mandatory = $true)]
        [string]$Description
    )

    if (Test-Path $FilePath -PathType Leaf) {
        Write-Output "  ✓ $Description"
        return $true
    }
    else {
        Write-Output "  ✗ $Description"
        return $false
    }
}

# Check if a directory exists and has files
function Test-DirHasFiles {
    param(
        [Parameter(Mandatory = $true)]
        [string]$DirPath,

        [Parameter(Mandatory = $true)]
        [string]$Description
    )

    if ((Test-Path $DirPath -PathType Container) -and
        (Get-ChildItem $DirPath -ErrorAction SilentlyContinue | Measure-Object).Count -gt 0) {
        Write-Output "  ✓ $Description"
        return $true
    }
    else {
        Write-Output "  ✗ $Description"
        return $false
    }
}
