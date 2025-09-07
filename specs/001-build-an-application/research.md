# Research: Photo Album Organizer

**Feature**: Photo Album Organizer
**Date**: 2025-09-07
**Phase**: 0 - Research & Technology Validation

## Technology Stack Decisions

### 1. Frontend Framework: TanStack Start
**Decision**: TanStack Start (React-based full-stack framework)
**Rationale**:
- Provides integrated frontend/backend in single codebase
- Built-in file-based routing and API routes
- TypeScript-first with excellent type safety
- SSR/SSG capabilities for better performance
- Active development and good ecosystem
**Alternatives considered**:
- Next.js (more complex setup, heavier)
- Vite + Express (manual integration required)
- Remix (less mature ecosystem)

### 2. UI Framework: TailwindCSS + shadcn/ui
**Decision**: TailwindCSS for styling with shadcn/ui component library
**Rationale**:
- TailwindCSS: Utility-first, highly customizable, great performance
- shadcn/ui: Modern React components, accessible, TypeScript-first
- Perfect combination for rapid development with professional look
- Excellent drag-and-drop support with framer-motion integration
**Alternatives considered**:
- Material-UI (heavier, opinionated design)
- Chakra UI (less customizable)
- Ant Design (not as modern)

### 3. Database: SQLite with better-sqlite3
**Decision**: SQLite database with better-sqlite3 Node.js driver
**Rationale**:
- Local storage requirement (no cloud uploads)
- Zero-config, embedded database
- Excellent performance for read-heavy workloads
- ACID compliance for data integrity
- better-sqlite3 provides synchronous API and better performance
**Alternatives considered**:
- File-based JSON (no ACID, poor performance at scale)
- IndexedDB (browser-only, complex API)
- PostgreSQL (overkill for local app)

### 4. Package Manager: Bun (EXCLUSIVE)
**Decision**: Bun for package management, runtime, and tooling (ONLY package manager allowed)
**Rationale**:
- Extremely fast package installation and resolution (10-100x faster than npm)
- Built-in TypeScript support with zero configuration
- Compatible with Node.js ecosystem while providing better performance
- Fast bundler and test runner included (replaces Webpack/Vite + Jest)
- Modern tooling approach with single binary
- Built-in package management, runtime, bundler, and test runner
- Excellent compatibility with TanStack Start and React ecosystem
**Alternatives considered**:
- npm (slower, legacy, explicitly forbidden)
- pnpm (good alternative but Bun offers more, explicitly forbidden)
- yarn (less active development, explicitly forbidden)
**Implementation requirements**:
- ALL package operations must use `bun install`, `bun add`, `bun remove`
- ALL script execution must use `bun run` instead of npm run
- ALL test execution must use `bun test`
- Node.js runtime replaced with Bun runtime for better performance
- No package-lock.json or yarn.lock - only bun.lockb allowed

### 5. Code Formatting: Biome
**Decision**: Biome for linting and formatting
**Rationale**:
- Extremely fast (written in Rust)
- Single tool for both linting and formatting
- TypeScript/React support out of the box
- Minimal configuration required
- Growing ecosystem and active development
**Alternatives considered**:
- ESLint + Prettier (slower, more configuration)
- Rome (predecessor to Biome, less active)

## Drag-and-Drop Implementation

### Library Research: @dnd-kit
**Decision**: @dnd-kit for drag-and-drop functionality
**Rationale**:
- Built specifically for React
- Excellent accessibility support
- Touch device support
- Customizable and performant
- TypeScript-first design
**Implementation approach**:
- `DndContext` for global drag-drop state
- `SortableContext` for album reordering
- `useSortable` hook for individual albums
- Persist order changes to SQLite immediately

## Photo Handling Strategy

### Thumbnail Generation
**Decision**: Sharp library for server-side thumbnail generation
**Rationale**:
- High performance image processing
- Supports all major image formats
- Can generate multiple sizes efficiently
- Works well with Node.js backend
**Implementation approach**:
- Generate thumbnails on photo import
- Cache thumbnails in dedicated folder
- Lazy load thumbnails in UI

### File System Integration
**Decision**: File watching with chokidar
**Rationale**:
- Monitor photo directories for changes
- Automatically detect new photos
- Cross-platform support
**Implementation approach**:
- Watch configured photo directories
- Auto-import new photos to "Unsorted" album
- Background process for file system scanning

## Performance Optimization

### Virtual Scrolling
**Decision**: @tanstack/react-virtual for large photo collections
**Rationale**:
- Handle thousands of photos without performance degradation
- Memory efficient rendering
- Smooth scrolling experience
**Implementation approach**:
- Virtualize photo grids in album view
- Dynamic item sizing for different photo aspect ratios

### Database Optimization
**Decision**: SQLite with proper indexing strategy
**Rationale**:
- Index on album_id, photo_path, and created_at
- Use compound indexes for sorting queries
- Prepared statements for better performance
**Schema design**:
- albums: id, name, created_at, sort_order
- photos: id, file_path, filename, created_at, file_size
- photo_albums: photo_id, album_id, added_at

## Testing Strategy

### Unit Testing: Vitest
**Decision**: Vitest for unit testing
**Rationale**:
- Built-in TypeScript support
- Compatible with Jest API
- Faster than Jest
- Great Vite integration
**Coverage targets**:
- Database operations: 100%
- Business logic: 95%
- UI components: 80%

### E2E Testing: Playwright
**Decision**: Playwright for end-to-end testing
**Rationale**:
- Cross-browser support
- Excellent debugging tools
- Built-in screenshot and video recording
- Good CI/CD integration
**Test scenarios**:
- Album creation and reordering
- Photo import and organization
- Drag-and-drop functionality
- Large dataset performance

## Architecture Patterns

### State Management: TanStack Query + Zustand
**Decision**: TanStack Query for server state, Zustand for client state
**Rationale**:
- TanStack Query: Excellent caching, background updates, optimistic updates
- Zustand: Simple, performant, TypeScript-friendly
- Clear separation between server and client state
**Implementation approach**:
- Query keys for albums, photos, and metadata
- Optimistic updates for drag-and-drop
- Zustand for UI state (selected photos, drag state)

### Error Handling Strategy
**Decision**: React Error Boundaries + structured logging
**Rationale**:
- Graceful error recovery in UI
- Detailed error context for debugging
- User-friendly error messages
**Implementation approach**:
- Error boundaries around major components
- Centralized error logging service
- Toast notifications for user feedback

## Security Considerations

### File Access Security
**Decision**: Sandboxed file access with path validation
**Rationale**:
- Prevent directory traversal attacks
- Validate file extensions and MIME types
- Read-only access to photo files
**Implementation approach**:
- Whitelist allowed file extensions
- Path validation before file operations
- Use sharp to validate image files

## Deployment Strategy

### Development Environment
**Decision**: Local development with hot reload
**Rationale**:
- TanStack Start provides excellent dev experience
- SQLite works well for development
- Bun's fast bundling for quick iterations

### Production Packaging
**Decision**: Electron wrapper for desktop distribution
**Rationale**:
- Cross-platform desktop application
- Access to file system APIs
- Familiar installation process for users
**Future consideration**:
- Consider Tauri for smaller bundle size
- PWA version for web-based usage

## Resolution of Specification Uncertainties

### Empty Albums Handling
**Decision**: Show empty albums with placeholder message
**Rationale**: Users should see their organizational structure even when empty

### Photo Format Support
**Decision**: Support JPEG, PNG, WebP, HEIC, and TIFF
**Rationale**: Cover all common photo formats from cameras and phones

### Photo Upload Method
**Decision**: Multiple methods - file browser, drag-drop, folder scanning
**Rationale**: Flexible import options for different user preferences

### Multi-Album Photos
**Decision**: Photos can belong to multiple albums (many-to-many relationship)
**Rationale**: More flexible organization without duplicating files

### Album Sorting
**Decision**: Default sort by creation date, user can reorder via drag-drop
**Rationale**: Logical default with full user control

### Large Photo Collections
**Decision**: Virtual scrolling + pagination for 10k+ photos per album
**Rationale**: Maintain performance at scale

### Multi-User Support
**Decision**: Single-user application initially
**Rationale**: Simpler implementation, can add multi-user later if needed

## Next Steps

All NEEDS CLARIFICATION items from the specification have been resolved through research. Ready to proceed to Phase 1: Design & Contracts.
