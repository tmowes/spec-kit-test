#Requires -Version 7.0

<#
.SYNOPSIS
    Incrementally update agent context files based on new feature plan
.DESCRIPTION
    Supports: CLAUDE.md, GEMINI.md, and .github/copilot-instructions.md
    O(1) operation - only reads current context file and new plan.md
.PARAMETER AgentType
    Specific agent to update: claude, gemini, copilot, or leave empty for all
.PARAMETER Help
    Show help information
.EXAMPLE
    .\update-agent-context.ps1
.EXAMPLE
    .\update-agent-context.ps1 claude
.EXAMPLE
    .\update-agent-context.ps1 gemini
#>

[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [ValidateSet("claude", "gemini", "copilot", "", $null)]
    [string]$AgentType = "",

    [Parameter()]
    [switch]$Help
)

$ErrorActionPreference = "Stop"

if ($Help) {
    Get-Help $MyInvocation.MyCommand.Definition -Full
    exit 0
}

try {
    $RepoRoot = git rev-parse --show-toplevel
    if ($LASTEXITCODE -ne 0) {
        throw "Not in a git repository"
    }

    $CurrentBranch = git rev-parse --abbrev-ref HEAD
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to get current branch"
    }

    $FeatureDir = Join-Path $RepoRoot "specs" $CurrentBranch
    $NewPlan = Join-Path $FeatureDir "plan.md"

    # Determine which agent context files to update
    $ClaudeFile = Join-Path $RepoRoot "CLAUDE.md"
    $GeminiFile = Join-Path $RepoRoot "GEMINI.md"
    $CopilotFile = Join-Path $RepoRoot ".github" "copilot-instructions.md"

    if (!(Test-Path $NewPlan -PathType Leaf)) {
        Write-Error "ERROR: No plan.md found at $NewPlan"
        exit 1
    }

    Write-Output "=== Updating agent context files for feature $CurrentBranch ==="

    # Extract tech from new plan
    $PlanContent = Get-Content $NewPlan -Raw
    $NewLang = ""
    $NewFramework = ""
    $NewTesting = ""
    $NewDB = ""
    $NewProjectType = ""

    if ($PlanContent -match '\*\*Language/Version\*\*:\s*([^\r\n]+)') {
        $NewLang = $matches[1].Trim()
        if ($NewLang -eq "NEEDS CLARIFICATION") { $NewLang = "" }
    }

    if ($PlanContent -match '\*\*Primary Dependencies\*\*:\s*([^\r\n]+)') {
        $NewFramework = $matches[1].Trim()
        if ($NewFramework -eq "NEEDS CLARIFICATION") { $NewFramework = "" }
    }

    if ($PlanContent -match '\*\*Testing\*\*:\s*([^\r\n]+)') {
        $NewTesting = $matches[1].Trim()
        if ($NewTesting -eq "NEEDS CLARIFICATION") { $NewTesting = "" }
    }

    if ($PlanContent -match '\*\*Storage\*\*:\s*([^\r\n]+)') {
        $NewDB = $matches[1].Trim()
        if ($NewDB -eq "N/A" -or $NewDB -eq "NEEDS CLARIFICATION") { $NewDB = "" }
    }

    if ($PlanContent -match '\*\*Project Type\*\*:\s*([^\r\n]+)') {
        $NewProjectType = $matches[1].Trim()
    }

    # Function to update a single agent context file
    function Update-AgentFile {
        param(
            [string]$TargetFile,
            [string]$AgentName
        )

        Write-Output "Updating $AgentName context file: $TargetFile"

        $TempFile = [System.IO.Path]::GetTempFileName()

        # If file doesn't exist, create from template
        if (!(Test-Path $TargetFile -PathType Leaf)) {
            Write-Output "Creating new $AgentName context file..."

            # Check if this is the SDD repo itself
            $Template = Join-Path $RepoRoot "templates" "agent-file-template.md"
            if (Test-Path $Template -PathType Leaf) {
                Copy-Item $Template $TempFile
            }
            else {
                Write-Error "ERROR: Template not found at $Template"
                return
            }

            # Replace placeholders
            $content = Get-Content $TempFile -Raw
            $projectName = Split-Path $RepoRoot -Leaf
            $currentDate = Get-Date -Format "yyyy-MM-dd"

            $content = $content -replace '\[PROJECT NAME\]', $projectName
            $content = $content -replace '\[DATE\]', $currentDate
            $content = $content -replace '\[EXTRACTED FROM ALL PLAN\.MD FILES\]', "- $NewLang + $NewFramework ($CurrentBranch)"

            # Add project structure based on type
            if ($NewProjectType -like "*web*") {
                $content = $content -replace '\[ACTUAL STRUCTURE FROM PLANS\]', "backend/`nfrontend/`ntests/"
            }
            else {
                $content = $content -replace '\[ACTUAL STRUCTURE FROM PLANS\]', "src/`ntests/"
            }

            # Add minimal commands
            $commands = ""
            if ($NewLang -like "*Python*") {
                $commands = "cd src && pytest && ruff check ."
            }
            elseif ($NewLang -like "*Rust*") {
                $commands = "cargo test && cargo clippy"
            }
            elseif ($NewLang -like "*JavaScript*" -or $NewLang -like "*TypeScript*") {
                $commands = "bun test && bun run lint"
            }
            else {
                $commands = "# Add commands for $NewLang"
            }
            $content = $content -replace '\[ONLY COMMANDS FOR ACTIVE TECHNOLOGIES\]', $commands

            # Add code style
            $content = $content -replace '\[LANGUAGE-SPECIFIC, ONLY FOR LANGUAGES IN USE\]', "$NewLang`: Follow standard conventions"

            # Add recent changes
            $content = $content -replace '\[LAST 3 FEATURES AND WHAT THEY ADDED\]', "- $CurrentBranch`: Added $NewLang + $NewFramework"

            Set-Content $TempFile $content -NoNewline
        }
        else {
            Write-Output "Updating existing $AgentName context file..."

            $existingContent = Get-Content $TargetFile -Raw

            # Extract manual additions if they exist
            $manualStart = $existingContent.IndexOf("<!-- MANUAL ADDITIONS START -->")
            $manualEnd = $existingContent.IndexOf("<!-- MANUAL ADDITIONS END -->")
            $manualAdditions = ""

            if ($manualStart -ge 0 -and $manualEnd -gt $manualStart) {
                $manualAdditions = $existingContent.Substring($manualStart, $manualEnd - $manualStart + "<!-- MANUAL ADDITIONS END -->".Length)
            }

            # Update existing content
            $updatedContent = $existingContent

            # Check if new tech already exists and add if not
            if ($existingContent -match '## Active Technologies\r?\n(.*?)\r?\n\r?\n') {
                $existingTech = $matches[1]

                $newAdditions = @()
                if ($NewLang -and $existingTech -notlike "*$NewLang*") {
                    $newAdditions += "- $NewLang + $NewFramework ($CurrentBranch)"
                }
                if ($NewDB -and $NewDB -ne "N/A" -and $existingTech -notlike "*$NewDB*") {
                    $newAdditions += "- $NewDB ($CurrentBranch)"
                }

                if ($newAdditions.Count -gt 0) {
                    $updatedTech = $existingTech + "`n" + ($newAdditions -join "`n")
                    $updatedContent = $updatedContent -replace '(## Active Technologies\r?\n).*?(\r?\n\r?\n)', "`$1$updatedTech`$2"
                }
            }

            # Update project structure if needed
            if ($NewProjectType -eq "web" -and $updatedContent -notlike "*frontend/*") {
                if ($updatedContent -match '## Project Structure\r?\n```\r?\n(.*?)\r?\n```') {
                    $updatedStruct = $matches[1] + "`nfrontend/src/      # Web UI"
                    $updatedContent = $updatedContent -replace '(## Project Structure\r?\n```\r?\n).*?(\r?\n```)', "`$1$updatedStruct`$2"
                }
            }

            # Add new commands if language is new
            if ($NewLang -and $updatedContent -notlike "*# $NewLang*") {
                $newCommands = ""
                if ($NewLang -like "*Python*") {
                    $newCommands = "`ncd src && pytest && ruff check ."
                }
                elseif ($NewLang -like "*Rust*") {
                    $newCommands = "`ncargo test && cargo clippy"
                }
                elseif ($NewLang -like "*JavaScript*" -or $NewLang -like "*TypeScript*") {
                    $newCommands = "`nbun test && bun run lint"
                }

                if ($newCommands -and $updatedContent -match '## Commands\r?\n```bash\r?\n(.*?)\r?\n```') {
                    $existingCommands = $matches[1]
                    $updatedCommands = $existingCommands + $newCommands
                    $updatedContent = $updatedContent -replace '(## Commands\r?\n```bash\r?\n).*?(\r?\n```)', "`$1$updatedCommands`$2"
                }
                elseif ($newCommands -and $updatedContent -match '## Commands\r?\n(.*?)\r?\n\r?\n') {
                    $existingCommands = $matches[1]
                    $updatedCommands = $existingCommands + $newCommands
                    $updatedContent = $updatedContent -replace '(## Commands\r?\n).*?(\r?\n\r?\n)', "`$1$updatedCommands`$2"
                }
            }

            # Update recent changes (keep only last 3)
            if ($updatedContent -match '## Recent Changes\r?\n(.*?)(\r?\n\r?\n|$)') {
                $existingChanges = $matches[1].Trim() -split '\r?\n'
                $newChanges = @("- $CurrentBranch`: Added $NewLang + $NewFramework") + $existingChanges | Select-Object -First 3
                $updatedContent = $updatedContent -replace '(## Recent Changes\r?\n).*?(\r?\n\r?\n|$)', ("`$1" + ($newChanges -join "`n") + "`$2")
            }

            # Update date
            $currentDate = Get-Date -Format "yyyy-MM-dd"
            $updatedContent = $updatedContent -replace 'Last updated: \d{4}-\d{2}-\d{2}', "Last updated: $currentDate"

            # Write to temp file
            Set-Content $TempFile $updatedContent -NoNewline

            # Restore manual additions if they exist
            if ($manualAdditions) {
                # Remove old manual section from temp file
                $tempContent = Get-Content $TempFile -Raw
                $tempContent = $tempContent -replace '<!-- MANUAL ADDITIONS START -->.*?<!-- MANUAL ADDITIONS END -->', '', 'Singleline'
                $tempContent += "`n" + $manualAdditions
                Set-Content $TempFile $tempContent -NoNewline
            }
        }

        # Move temp file to final location
        Move-Item $TempFile $TargetFile -Force
        Write-Output "✅ $AgentName context file updated successfully"
    }

    # Update files based on argument or detect existing files
    switch ($AgentType) {
        "claude" {
            Update-AgentFile $ClaudeFile "Claude Code"
        }
        "gemini" {
            Update-AgentFile $GeminiFile "Gemini CLI"
        }
        "copilot" {
            Update-AgentFile $CopilotFile "GitHub Copilot"
        }
        "" {
            # Update all existing files
            if (Test-Path $ClaudeFile -PathType Leaf) { Update-AgentFile $ClaudeFile "Claude Code" }
            if (Test-Path $GeminiFile -PathType Leaf) { Update-AgentFile $GeminiFile "Gemini CLI" }
            if (Test-Path $CopilotFile -PathType Leaf) { Update-AgentFile $CopilotFile "GitHub Copilot" }

            # If no files exist, create based on current directory or ask user
            if (!(Test-Path $ClaudeFile -PathType Leaf) -and
                !(Test-Path $GeminiFile -PathType Leaf) -and
                !(Test-Path $CopilotFile -PathType Leaf)) {
                Write-Output "No agent context files found. Creating Claude Code context file by default."
                Update-AgentFile $ClaudeFile "Claude Code"
            }
        }
        default {
            Write-Error "ERROR: Unknown agent type '$AgentType'. Use: claude, gemini, copilot, or leave empty for all."
            exit 1
        }
    }

    Write-Output ""
    Write-Output "Summary of changes:"
    if ($NewLang) {
        Write-Output "- Added language: $NewLang"
    }
    if ($NewFramework) {
        Write-Output "- Added framework: $NewFramework"
    }
    if ($NewDB -and $NewDB -ne "N/A") {
        Write-Output "- Added database: $NewDB"
    }

    Write-Output ""
    Write-Output "Usage: $($MyInvocation.MyCommand.Name) [claude|gemini|copilot]"
    Write-Output "  - No argument: Update all existing agent context files"
    Write-Output "  - claude: Update only CLAUDE.md"
    Write-Output "  - gemini: Update only GEMINI.md"
    Write-Output "  - copilot: Update only .github/copilot-instructions.md"
}
catch {
    Write-Error $_.Exception.Message
    exit 1
}
