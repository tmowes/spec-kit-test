# Quickstart Guide: Photo Album Organizer

**Feature**: Photo Album Organizer
**Date**: 2025-09-07
**Phase**: 1 - Design & Contracts

## Purpose
This quickstart guide provides step-by-step validation scenarios that correspond directly to user stories from the specification. Each scenario can be executed manually or automated as integration tests to verify the application meets requirements.

## Prerequisites
- Application running locally on http://localhost:3000
- Test photo files available in `/test-data/photos/` directory
- Empty SQLite database (fresh start)

## Test Scenarios

### Scenario 1: Basic Album Management
**User Story**: Create and organize photo albums

**Steps**:
1. **Open Application**
   - Navigate to http://localhost:3000
   - Verify main page loads with "No albums yet" message
   - Verify "Create Album" button is visible

2. **Create First Album**
   - Click "Create Album" button
   - Enter album name: "Summer 2024"
   - Enter description: "Beach vacation photos"
   - Click "Save"
   - Verify album appears on main page with placeholder image
   - Verify album shows "0 photos"

3. **Create Second Album**
   - Click "Create Album" button again
   - Enter album name: "Winter 2023"
   - Click "Save"
   - Verify second album appears below first album
   - Verify both albums visible on main page

**Expected Results**:
- Two albums displayed on main page
- Albums show correct names and photo counts
- Albums appear in creation order initially

**Validation Points**:
- FR-001: System MUST allow users to create photo albums with descriptive names ✓
- FR-002: System MUST group albums by date-based organization on the main page ✓

### Scenario 2: Drag-and-Drop Album Reordering
**User Story**: Reorder albums by dragging them

**Prerequisites**: Complete Scenario 1

**Steps**:
1. **Verify Initial Order**
   - Confirm "Summer 2024" appears first (position 1)
   - Confirm "Winter 2023" appears second (position 2)

2. **Drag Album to New Position**
   - Hover over "Winter 2023" album
   - Verify drag handle appears (⋮⋮ icon or similar)
   - Click and drag "Winter 2023" above "Summer 2024"
   - Drop album in new position
   - Verify visual feedback during drag (outline, opacity change)

3. **Verify Reorder Persistence**
   - Verify "Winter 2023" now appears first
   - Verify "Summer 2024" now appears second
   - Refresh page (F5)
   - Verify order maintained after refresh

**Expected Results**:
- Albums reorder visually during drag operation
- New order persists after page refresh
- Smooth drag-and-drop interaction

**Validation Points**:
- FR-003: System MUST enable drag-and-drop reordering of albums on the main page ✓
- FR-004: System MUST persist the user-defined album order across sessions ✓

### Scenario 3: Photo Import and Organization
**User Story**: Add photos to albums and view them

**Prerequisites**: Complete Scenario 1, have test photos available

**Steps**:
1. **Enter Album View**
   - Click on "Summer 2024" album
   - Verify album detail page opens
   - Verify album name displayed as page header
   - Verify "No photos in this album" message
   - Verify "Add Photos" button present

2. **Import Photos**
   - Click "Add Photos" button
   - Select multiple photo files (IMG_001.jpg, IMG_002.jpg, IMG_003.jpg)
   - Click "Upload" or drag files into upload area
   - Verify upload progress indicators
   - Wait for upload completion

3. **Verify Photo Display**
   - Verify 3 photos appear as tiles/thumbnails
   - Verify each tile shows photo preview
   - Verify tiles arranged in grid layout
   - Verify photo filenames visible (optional)
   - Click on a photo tile to verify larger preview opens

**Expected Results**:
- Photos display as tiles in grid layout
- Thumbnails load quickly and clearly
- Photo count updates in album header
- Photos are organized within the album

**Validation Points**:
- FR-006: System MUST display photos within albums using a tile/grid interface ✓
- FR-007: System MUST show photo thumbnails/previews in the tile interface ✓
- FR-008: Users MUST be able to add photos to existing albums ✓

### Scenario 4: Prevent Nested Albums
**User Story**: System prevents album nesting

**Prerequisites**: Complete Scenario 1

**Steps**:
1. **Attempt Album Nesting**
   - Enter "Summer 2024" album detail view
   - Look for "Create Album" or "New Album" option within album
   - Verify no option to create sub-albums exists
   - Try right-clicking in album area
   - Verify no "Create Album" in context menu

2. **Verify Album Creation Only at Root**
   - Return to main page (album list view)
   - Verify "Create Album" button only available at root level
   - Click "Create Album" to verify it creates root-level album
   - Cancel the creation dialog

**Expected Results**:
- No album creation options within album detail views
- Album creation only possible at main/root level
- Clear visual indication of flat album structure

**Validation Points**:
- FR-005: System MUST prevent creation of nested albums (albums within albums) ✓

### Scenario 5: Photo Management Within Albums
**User Story**: Remove photos from albums

**Prerequisites**: Complete Scenario 3 (have photos in album)

**Steps**:
1. **Select Photo for Removal**
   - Navigate to "Summer 2024" album with photos
   - Hover over first photo tile
   - Verify removal option appears (X button, trash icon, or context menu)
   - Right-click photo tile to verify context menu with "Remove" option

2. **Remove Photo**
   - Click remove option for first photo
   - Verify confirmation dialog appears: "Remove photo from album?"
   - Click "Confirm" or "Remove"
   - Verify photo disappears from album view
   - Verify photo count decreases by 1

3. **Verify Photo Not Deleted from System**
   - Navigate to "All Photos" view or search functionality
   - Verify removed photo still exists in system
   - Verify photo can be re-added to albums

**Expected Results**:
- Photos can be removed from albums easily
- Removal is confirmed before execution
- Photos removed from album but not deleted from system
- Album photo count updates correctly

**Validation Points**:
- FR-009: Users MUST be able to remove photos from albums ✓

### Scenario 6: Large Photo Collection Performance
**User Story**: Handle many photos without performance issues

**Prerequisites**: Collection of 100+ test photos

**Steps**:
1. **Import Large Photo Set**
   - Create new album "Performance Test"
   - Import 100+ photos in batch operation
   - Monitor import progress and completion time
   - Verify all photos imported successfully

2. **Test Scrolling Performance**
   - Scroll through entire photo collection
   - Verify smooth scrolling without lag
   - Verify thumbnails load progressively
   - Verify no memory leaks (photos unload when off-screen)

3. **Test Search and Filter**
   - Use search function to find specific photos
   - Verify search results load quickly (< 1 second)
   - Filter by date range if available
   - Verify filter operations are responsive

**Expected Results**:
- Smooth scrolling with 100+ photos
- Fast search and filter operations
- Progressive thumbnail loading
- Stable memory usage

**Validation Points**:
- Performance requirement: Handle 10k+ photos per album ✓
- Virtual scrolling implementation working ✓

### Scenario 7: Empty Album Handling
**User Story**: System handles empty albums gracefully

**Steps**:
1. **Create Empty Album**
   - Create album "Empty Album Test"
   - Leave album without adding photos
   - Navigate to album detail view

2. **Verify Empty State Display**
   - Verify placeholder message: "No photos in this album"
   - Verify helpful instructions: "Click 'Add Photos' to get started"
   - Verify album still appears in main album list
   - Verify album shows "0 photos" count

3. **Verify Empty Album in List**
   - Return to main album list
   - Verify empty album displays with placeholder thumbnail
   - Verify empty album can still be reordered via drag-drop
   - Verify empty album can be deleted

**Expected Results**:
- Empty albums display with helpful messaging
- Empty albums remain functional (reorder, delete)
- Clear visual distinction between empty and populated albums

**Validation Points**:
- Empty album handling as per research decisions ✓

## Integration Test Automation

### Test Data Setup
```bash
# Create test photo directory
mkdir -p test-data/photos
# Copy sample photos of different formats
cp sample-photos/* test-data/photos/
```

### Automated Test Commands
```bash
# Run all integration tests
bun run test:integration

# Run specific scenario
bun run test:integration -- --grep "Album Management"

# Run with visual browser
bun run test:integration:headed

# Run unit tests
bun test

# Run E2E tests with Playwright
bun run test:e2e

# Install dependencies (first time setup)
bun install

# Development server
bun run dev

# Production build
bun run build
```

### Performance Benchmarks
- Album creation: < 100ms
- Photo import (single): < 500ms
- Photo import (batch of 10): < 2s
- Album reorder: < 200ms
- Photo tile loading: < 100ms per visible tile
- Search query: < 1s for 10k photos

## Success Criteria

### Functional Requirements Coverage
- ✅ Album creation and naming
- ✅ Drag-and-drop album reordering
- ✅ Photo import and organization
- ✅ Tile-based photo display
- ✅ Photo removal from albums
- ✅ Prevention of nested albums
- ✅ Persistent album ordering
- ✅ Empty album handling

### User Experience Validation
- ✅ Intuitive navigation flow
- ✅ Responsive drag-and-drop interactions
- ✅ Fast photo loading and display
- ✅ Clear visual feedback for all actions
- ✅ Graceful error handling and recovery

### Technical Requirements
- ✅ Local SQLite database persistence
- ✅ Thumbnail generation and caching
- ✅ File system integration
- ✅ Performance with large photo collections
- ✅ Cross-browser compatibility (Chrome, Firefox, Safari)

## Troubleshooting

### Common Issues
1. **Photos not displaying**: Check file permissions and paths
2. **Drag-drop not working**: Verify browser supports HTML5 drag-drop
3. **Slow performance**: Check thumbnail generation and virtual scrolling
4. **Database errors**: Verify SQLite file permissions
5. **Import failures**: Check supported file formats and sizes

### Debug Tools
- Browser developer tools for frontend debugging
- SQLite browser for database inspection
- Network tab for API request monitoring
- Console logs for error tracking

This quickstart guide ensures all critical user journeys are validated and provides a foundation for automated testing.
