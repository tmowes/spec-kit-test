# spec-kit-test Development Guidelines

Auto-generated from all feature plans. Last updated: 2025-09-07

## Active Technologies
- TypeScript 5.x with Node.js 18+ (via Bun runtime) + TanStack Start, TailwindCSS, shadcn/ui, SQLite (better-sqlite3), Biome (001-build-an-application)
- Bun package manager (EXCLUSIVE - no npm/yarn/pnpm allowed)

## Project Structure
```
app/                    # TanStack Start application
├── routes/            # File-based routing and API routes
├── components/        # React components
├── libs/              # Utility libraries and database
└── styles/           # TailwindCSS styles
tests/                # Test files (Vitest + Playwright)
data/                 # SQLite database and photos
```

## Commands
```bash
# Package management (REQUIRED - use Bun exclusively)
bun install           # Install dependencies
bun add <package>     # Add package
bun remove <package>  # Remove package

# Development
bun run dev          # Start development server
bun run build        # Production build
bun run start        # Start production server

# Testing
bun test             # Run unit tests with Vitest
bun run test:integration  # Run integration tests
bun run test:e2e     # Run E2E tests with Playwright

# Linting and formatting
bun run lint         # Run Biome linter
bun run format       # Run Biome formatter
```

## Code Style
TypeScript 5.x: Follow standard conventions, strict mode enabled
React: Functional components with hooks, TypeScript-first
TailwindCSS: Utility-first styling, component composition with shadcn/ui
SQLite: Direct queries with better-sqlite3, prepared statements for performance

## Package Manager Requirements
- MUST use Bun for all package operations
- FORBIDDEN: npm, yarn, pnpm commands or lock files
- Lock file: bun.lockb only
- Runtime: Bun instead of Node.js for better performance

## Recent Changes
- 001-build-an-application: Added TypeScript + TanStack Start + Bun-exclusive tooling for photo album organizer

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
