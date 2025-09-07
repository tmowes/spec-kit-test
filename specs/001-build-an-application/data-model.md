# Data Model: Photo Album Organizer

**Feature**: Photo Album Organizer
**Date**: 2025-09-07
**Phase**: 1 - Design & Contracts

## Entity Relationship Overview

```
Albums (1) ←→ (M) PhotoAlbums (M) ←→ (1) Photos
     ↓                                    ↓
  - id                               - id
  - name                             - file_path
  - created_at                       - filename
  - sort_order                       - created_at
                                     - file_size
                                     - thumbnail_path
```

## Entity Definitions

### Album Entity
**Purpose**: Represents a photo album/collection organized by user

**Fields**:
- `id` (INTEGER PRIMARY KEY): Unique album identifier
- `name` (TEXT NOT NULL): Album display name (e.g., "Summer 2024")
- `created_at` (DATETIME NOT NULL): Album creation timestamp
- `sort_order` (INTEGER NOT NULL): User-defined position for drag-drop ordering
- `description` (TEXT): Optional album description
- `cover_photo_id` (INTEGER): Foreign key to Photos table for album cover

**Validation Rules**:
- Album name must be 1-100 characters
- Album name must be unique
- sort_order must be positive integer
- created_at defaults to current timestamp

**State Transitions**:
- Created → Active (normal state)
- Active → Archived (future feature)
- Any state → Deleted (soft delete)

### Photo Entity
**Purpose**: Represents individual photo files with metadata

**Fields**:
- `id` (INTEGER PRIMARY KEY): Unique photo identifier
- `file_path` (TEXT NOT NULL UNIQUE): Full file system path to photo
- `filename` (TEXT NOT NULL): Original filename with extension
- `created_at` (DATETIME NOT NULL): Photo import timestamp
- `file_size` (INTEGER NOT NULL): File size in bytes
- `thumbnail_path` (TEXT): Path to generated thumbnail
- `width` (INTEGER): Image width in pixels
- `height` (INTEGER): Image height in pixels
- `taken_at` (DATETIME): Photo capture timestamp from EXIF (if available)
- `camera_make` (TEXT): Camera manufacturer from EXIF
- `camera_model` (TEXT): Camera model from EXIF

**Validation Rules**:
- file_path must exist and be readable
- filename must have valid image extension (.jpg, .jpeg, .png, .webp, .heic, .tiff)
- file_size must be positive
- width/height must be positive integers
- taken_at cannot be in the future

**State Transitions**:
- Imported → Processed (thumbnail generated)
- Processed → Organized (added to albums)
- Any state → Deleted (file removed or corrupted)

### PhotoAlbum Association Entity
**Purpose**: Many-to-many relationship between Photos and Albums

**Fields**:
- `id` (INTEGER PRIMARY KEY): Unique association identifier
- `photo_id` (INTEGER NOT NULL): Foreign key to Photos table
- `album_id` (INTEGER NOT NULL): Foreign key to Albums table
- `added_at` (DATETIME NOT NULL): When photo was added to album
- `position` (INTEGER): Position of photo within album (for custom ordering)

**Validation Rules**:
- photo_id and album_id must exist in respective tables
- Unique constraint on (photo_id, album_id) - no duplicates
- position must be positive integer
- added_at defaults to current timestamp

**Relationships**:
- FOREIGN KEY photo_id REFERENCES photos(id) ON DELETE CASCADE
- FOREIGN KEY album_id REFERENCES albums(id) ON DELETE CASCADE

## Database Schema (SQLite)

```sql
-- Albums table
CREATE TABLE albums (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sort_order INTEGER NOT NULL,
    cover_photo_id INTEGER,
    FOREIGN KEY (cover_photo_id) REFERENCES photos(id)
);

-- Photos table
CREATE TABLE photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_path TEXT NOT NULL UNIQUE,
    filename TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    file_size INTEGER NOT NULL,
    thumbnail_path TEXT,
    width INTEGER,
    height INTEGER,
    taken_at DATETIME,
    camera_make TEXT,
    camera_model TEXT
);

-- Photo-Album association table
CREATE TABLE photo_albums (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    photo_id INTEGER NOT NULL,
    album_id INTEGER NOT NULL,
    added_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    position INTEGER NOT NULL DEFAULT 0,
    UNIQUE(photo_id, album_id),
    FOREIGN KEY (photo_id) REFERENCES photos(id) ON DELETE CASCADE,
    FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX idx_albums_sort_order ON albums(sort_order);
CREATE INDEX idx_albums_created_at ON albums(created_at);
CREATE INDEX idx_photos_filename ON photos(filename);
CREATE INDEX idx_photos_taken_at ON photos(taken_at);
CREATE INDEX idx_photo_albums_album_id ON photo_albums(album_id);
CREATE INDEX idx_photo_albums_photo_id ON photo_albums(photo_id);
CREATE INDEX idx_photo_albums_position ON photo_albums(album_id, position);
```

## Business Rules

### Album Management
1. **Album Creation**: Default sort_order = MAX(sort_order) + 1
2. **Album Reordering**: Update sort_order values when drag-dropped
3. **Album Deletion**: Soft delete by default, cascade delete photo associations
4. **Cover Photo**: Automatically set to first photo added if none specified

### Photo Management
1. **Photo Import**: Generate thumbnail during import process
2. **Duplicate Detection**: Check file_path uniqueness before import
3. **Metadata Extraction**: Parse EXIF data asynchronously after import
4. **File Validation**: Verify file exists and is readable before storing metadata

### Association Management
1. **Photo Addition**: Assign position = MAX(position) + 1 within album
2. **Photo Removal**: Remove association, update positions of remaining photos
3. **Photo Reordering**: Update position values when reordered within album
4. **Orphan Cleanup**: Photos not in any album go to "Unsorted" default album

## Query Patterns

### Common Queries
```sql
-- Get all albums ordered by user preference
SELECT * FROM albums ORDER BY sort_order ASC;

-- Get all photos in an album with metadata
SELECT p.*, pa.position
FROM photos p
JOIN photo_albums pa ON p.id = pa.photo_id
WHERE pa.album_id = ?
ORDER BY pa.position ASC;

-- Get album with photo count
SELECT a.*, COUNT(pa.photo_id) as photo_count
FROM albums a
LEFT JOIN photo_albums pa ON a.id = pa.album_id
GROUP BY a.id
ORDER BY a.sort_order ASC;

-- Search photos by filename or date
SELECT * FROM photos
WHERE filename LIKE ? OR taken_at BETWEEN ? AND ?
ORDER BY taken_at DESC;
```

### Performance Considerations
- Use prepared statements for all queries
- Batch insert operations for bulk photo imports
- Lazy load photo metadata (EXIF data)
- Index on commonly filtered/sorted columns
- Consider pagination for large result sets

## Data Validation Layer

### Album Validation
```typescript
interface AlbumCreateData {
  name: string;
  description?: string;
}

interface AlbumUpdateData {
  name?: string;
  description?: string;
  sort_order?: number;
  cover_photo_id?: number;
}
```

### Photo Validation
```typescript
interface PhotoCreateData {
  file_path: string;
  filename: string;
  file_size: number;
  width?: number;
  height?: number;
  taken_at?: Date;
}

interface PhotoMetadata {
  camera_make?: string;
  camera_model?: string;
  width: number;
  height: number;
  taken_at?: Date;
}
```

### Association Validation
```typescript
interface PhotoAlbumCreateData {
  photo_id: number;
  album_id: number;
  position?: number;
}
```

## Migration Strategy

### Version 0.1.0 - Initial Schema
- Create tables with foreign key constraints
- Add performance indexes
- Insert default "Unsorted" album (id: 1)

### Future Migrations
- Add album tags/categories
- Add photo ratings/favorites
- Add sharing/export features
- Add backup/sync capabilities

## Backup & Recovery

### Backup Strategy
- SQLite database file backup
- Photo file integrity verification
- Thumbnail regeneration capability
- Export to standard formats (JSON, CSV)

### Recovery Procedures
- Database corruption recovery
- Missing file handling
- Thumbnail regeneration
- Data consistency checks
