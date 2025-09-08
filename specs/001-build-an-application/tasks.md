# Tasks: Photo Album Organizer

**Input**: Design documents from `/specs/001-build-an-application/`
**Prerequisites**: plan.md (✅), research.md (✅), data-model.md (✅), contracts/ (✅), quickstart.md (✅)

## Execution Flow (main)
```
1. Load plan.md from feature directory ✅
   → Tech stack: TanStack Start, TypeScript, TailwindCSS + shadcn/ui, SQLite, Bun
   → Structure: Web app (single TanStack Start project)
2. Load optional design documents ✅:
   → data-model.md: 3 entities (Album, Photo, PhotoAlbum) → model tasks
   → contracts/api-spec.md: 10+ endpoints → contract test tasks
   → research.md: Bun exclusive, drag-drop (@dnd-kit), thumbnails (Sharp) → setup tasks
   → quickstart.md: 6 integration scenarios → integration test tasks
3. Generate tasks by category:
   → Setup: TanStack Start project, Bun dependencies, Biome linting
   → Tests: contract tests (10), integration tests (6)
   → Core: models (3), services (3), API endpoints (10)
   → Integration: DB migration, thumbnail service, file watching
   → Polish: unit tests, performance optimization, documentation
4. Apply task rules:
   → Different files = mark [P] for parallel
   → Same file = sequential (no [P])
   → Tests before implementation (TDD)
5. Number tasks sequentially (T001-T060)
6. Generate dependency graph
7. Create parallel execution examples
8. Validate task completeness:
   → All 10+ contract endpoints have tests? ✅
   → All 3 entities have models? ✅
   → All quickstart scenarios tested? ✅
9. Return: SUCCESS (60 tasks ready for execution)
```

## Format: `[ID] [P?] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions

## Path Conventions
TanStack Start (single project): `src/app/`, `tests/` at repository root

## Phase 3.1: Setup (T001-T003) ✅ COMPLETED
- [x] T001 Create project structure per implementation plan
- [x] T002 Initialize TypeScript project with TanStack Start dependencies
- [x] T003 [P] Configure linting and formatting tools (Biome)

## Phase 3.2: Tests First (TDD) ✅ COMPLETED
**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**

### Contract Tests (T004-T015)
- [x] T004 [P] Contract test POST /api/v1/albums in tests/contract/albums-post.test.ts ✅
- [x] T005 [P] Contract test GET /api/v1/albums in tests/contract/albums-get.test.ts ✅
- [x] T006 [P] Contract test PUT /api/v1/albums/{id} in tests/contract/albums-put.test.ts ✅
- [x] T007 [P] Contract test DELETE /api/v1/albums/{id} in tests/contract/albums-delete.test.ts ✅
- [x] T008 [P] Contract test POST /api/v1/albums/reorder in tests/contract/albums-reorder.test.ts ✅
- [x] T009 [P] Contract test GET /api/v1/photos in tests/contract/photos-get.test.ts ✅
- [x] T010 [P] Contract test POST /api/v1/photos in tests/contract/photos-post.test.ts ✅
- [x] T011 [P] Contract test PUT /api/v1/photos/{id} in tests/contract/photos-put.test.ts ✅
- [x] T012 [P] Contract test DELETE /api/v1/photos/{id} in tests/contract/photos-delete.test.ts ✅
- [x] T013 [P] Contract test POST /api/v1/albums/{id}/photos in tests/contract/album-photos-post.test.ts ✅
- [x] T014 [P] Contract test DELETE /api/v1/albums/{id}/photos/{photo_id} in tests/contract/album-photos-delete.test.ts ✅
- [x] T015 [P] Contract test GET /api/v1/photos/{id}/thumbnail in tests/contract/thumbnail-get.test.ts ✅

### Integration Tests (T016-T021)
- [x] T016 [P] Integration test user workflow - create albums, upload photos, organize in tests/integration/user-workflow.test.ts ✅
- [x] T017 [P] Integration test upload photo and view thumbnail in tests/integration/thumbnail-workflow.test.ts ✅
- [x] T018 [P] Integration test delete photo and verify album association in tests/integration/delete-cascade.test.ts ✅
- [x] T019 [P] Integration test update photo metadata in tests/integration/update-metadata.test.ts ✅
- [x] T020 [P] Integration test search and filter photos in tests/integration/search-filter.test.ts ✅
- [x] T021 [P] Integration test delete album, photos remain in tests/integration/delete-album-photos-remain.test.ts ✅

## Phase 3.3: Core Implementation ✅ T022-T024 COMPLETED

### Database Layer (T022-T024)
- [x] T022 [P] Album model in src/app/lib/models/Album.ts ✅
- [x] T023 [P] Photo model in src/app/lib/models/Photo.ts ✅
- [x] T024 [P] PhotoAlbum association model in src/app/lib/models/PhotoAlbum.ts ✅

### Services Layer (T025-T030)
- [x] T025 [P] AlbumService CRUD operations in src/app/lib/services/AlbumService.ts ✅
- [x] T026 [P] PhotoService CRUD operations in src/app/lib/services/PhotoService.ts ✅
- [x] T027 [P] PhotoAlbumService association management in src/app/lib/services/PhotoAlbumService.ts ✅
- [x] T028 [P] ThumbnailService image processing in src/app/lib/services/ThumbnailService.ts ✅
- [x] T029 [P] FileWatchService directory monitoring in src/app/lib/services/FileWatchService.ts ✅
- [x] T030 Database connection and migration in src/app/lib/database/connection.ts ✅

### API Endpoints (T031-T041)
- [x] T031 POST /api/v1/albums endpoint in src/app/api/v1/albums/route.ts ✅
- [x] T032 GET /api/v1/albums endpoint in src/app/api/v1/albums/route.ts ✅
- [x] T033 PUT /api/v1/albums/[id] endpoint in src/app/api/v1/albums/[id]/route.ts ✅
- [x] T034 DELETE /api/v1/albums/[id] endpoint in src/app/api/v1/albums/[id]/route.ts ✅
- [x] T035 POST /api/v1/albums/reorder endpoint in src/app/api/v1/albums/reorder/route.ts ✅
- [x] T036 GET /api/v1/photos endpoint in src/app/api/v1/photos/route.ts ✅
- [x] T037 GET /api/v1/photos/album/[albumId] endpoint in src/app/api/v1/photos/album/[albumId]/route.ts ✅
- [x] T038 POST /api/v1/photos/import endpoint in src/app/api/v1/photos/import/route.ts ✅
- [x] T039 POST /api/v1/photos/[photoId]/albums endpoint in src/app/api/v1/photos/[photoId]/albums/route.ts ✅
- [x] T040 DELETE /api/v1/photos/[photoId]/albums/[albumId] endpoint in src/app/api/v1/photos/[photoId]/albums/[albumId]/route.ts ✅
- [x] T041 POST /api/v1/photos/reorder endpoint in src/app/api/v1/photos/reorder/route.ts ✅

### Frontend Components (T042-T048)
- [x] T042 [P] AlbumCard drag-sortable component in src/app/components/AlbumCard.tsx
- [x] T043 [P] AlbumList with drag-and-drop in src/app/components/AlbumList.tsx
- [x] T044 [P] PhotoGrid tile view component in src/app/components/PhotoGrid.tsx
- [x] T045 [P] PhotoUpload drag-drop component in src/app/components/PhotoUpload.tsx
- [x] T046 [P] AlbumCreateModal form component in src/app/components/AlbumCreateModal.tsx
- [x] T047 Main album page in src/app/albums/page.tsx
- [x] T048 Album detail page in src/app/albums/[id]/page.tsx

## Phase 3.4: Integration (T049-T053)
- [x] T049 Connect AlbumService to SQLite database ✅ (Already implemented)
- [x] T050 Integrate ThumbnailService with PhotoService ✅
- [x] T051 Setup file watching for photo directories ✅
- [x] T052 Implement drag-and-drop with @dnd-kit integration ✅
- [x] T053 Add error handling and validation middleware ✅

## Phase 3.5: Polish (T054-T060) ✅ COMPLETED
- [x] T054 [P] Unit tests for AlbumService in tests/unit/services/AlbumService.test.ts ✅
- [x] T055 [P] Unit tests for PhotoService in tests/unit/services/PhotoService.test.ts ✅
- [x] T056 [P] Unit tests for validation utilities in tests/unit/lib/validation.test.ts ✅
- [x] T057 [P] Performance optimization for large photo collections ✅
- [x] T058 [P] Add loading states and error boundaries in components ✅
- [x] T059 [P] Update documentation in docs/api.md ✅
- [x] T060 Execute quickstart.md scenarios for final validation ✅

## Dependencies

### Sequential Dependencies
- Setup (T001-T003) → All other tasks
- Contract Tests (T004-T015) → Implementation (T022-T048)
- Models (T022-T024) → Services (T025-T030)
- Services (T025-T030) → API Endpoints (T031-T041)
- Database (T030) → Integration (T049-T053)
- Core Implementation (T022-T048) → Polish (T054-T060)

### Specific Blocking Dependencies
- T022-T024 (Models) block T025-T027 (Services)
- T030 (Database) blocks T049 (DB Integration)
- T028 (ThumbnailService) blocks T050 (Thumbnail Integration)
- T025-T027 (Services) block T031-T041 (API Endpoints)
- T042-T046 (Components) need T052 (Drag-drop Integration)

## Parallel Execution Examples

### Phase 3.2: Contract Tests (All Parallel)
```bash
# Launch T004-T015 together:
bun test tests/contract/albums-post.test.ts &
bun test tests/contract/albums-get.test.ts &
bun test tests/contract/albums-put.test.ts &
bun test tests/contract/albums-delete.test.ts &
bun test tests/contract/albums-reorder.test.ts &
bun test tests/contract/photos-get.test.ts &
bun test tests/contract/album-photos-get.test.ts &
bun test tests/contract/photos-import.test.ts &
# ... continue for all contract tests
```

### Phase 3.2: Integration Tests (All Parallel)
```bash
# Launch T016-T021 together:
bun test tests/integration/album-management.test.ts &
bun test tests/integration/album-reordering.test.ts &
bun test tests/integration/photo-organization.test.ts &
bun test tests/integration/photo-tile-view.test.ts &
bun test tests/integration/thumbnail-generation.test.ts &
bun test tests/integration/data-persistence.test.ts &
```

### Phase 3.3: Models (All Parallel)
```bash
# Launch T022-T024 together:
# Implement Album model
# Implement Photo model
# Implement PhotoAlbum model
```

### Phase 3.3: Services (All Parallel after Models)
```bash
# Launch T025-T029 together (after T022-T024):
# Implement AlbumService
# Implement PhotoService
# Implement PhotoAlbumService
# Implement ThumbnailService
# Implement FileWatchService
```

### Phase 3.3: Frontend Components (All Parallel)
```bash
# Launch T042-T046 together:
# Implement AlbumCard component
# Implement AlbumList component
# Implement PhotoGrid component
# Implement PhotoUpload component
# Implement AlbumCreateModal component
```

## Task Validation Checklist
*GATE: All items must be ✅ before task execution*

- [x] All 10+ contract endpoints have corresponding tests (T004-T015)
- [x] All 3 entities have model creation tasks (T022-T024)
- [x] All quickstart scenarios have integration tests (T016-T021)
- [x] All tests come before implementation (Phase 3.2 → Phase 3.3)
- [x] Parallel tasks [P] operate on different files with no dependencies
- [x] Each task specifies exact file path with correct TanStack Start structure
- [x] No task modifies same file as another [P] task
- [x] Dependencies clearly documented and enforced
- [x] Tech stack matches implementation plan (Bun, TypeScript, TanStack Start)
- [x] Database schema aligns with data model (3 entities, relationships)

## Notes
- **[P] tasks** = different files, no dependencies, can run parallel
- **TDD Critical**: Verify all contract/integration tests fail before starting implementation
- **Commit strategy**: Commit after each completed task
- **Bun Exclusive**: All commands use `bun` prefix (no npm/yarn)
- **File Structure**: TanStack Start single project structure
- **Total Tasks**: 60 tasks with clear dependencies and parallel opportunities
