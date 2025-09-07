# API Contracts: Photo Album Organizer

**Feature**: Photo Album Organizer
**Date**: 2025-09-07
**Phase**: 1 - Design & Contracts

## API Overview

Base URL: `/api/v1`
Content-Type: `application/json`
Authentication: None (local application)

## Album Management Endpoints

### GET /api/v1/albums
**Purpose**: Retrieve all albums with optional photo counts
**Request**: No parameters
**Response**: 200 OK
```json
{
  "albums": [
    {
      "id": 1,
      "name": "Summer 2024",
      "description": "Vacation photos from summer",
      "created_at": "2024-06-01T10:00:00Z",
      "sort_order": 1,
      "cover_photo_id": 123,
      "photo_count": 45
    }
  ]
}
```
**Error Responses**:
- 500: Database error

### POST /api/v1/albums
**Purpose**: Create new album
**Request**:
```json
{
  "name": "Winter 2024",
  "description": "Holiday photos"
}
```
**Response**: 201 Created
```json
{
  "id": 2,
  "name": "Winter 2024",
  "description": "Holiday photos",
  "created_at": "2024-12-01T10:00:00Z",
  "sort_order": 2,
  "cover_photo_id": null,
  "photo_count": 0
}
```
**Error Responses**:
- 400: Invalid request (name required, name too long, duplicate name)
- 500: Database error

### PUT /api/v1/albums/{id}
**Purpose**: Update album details
**Request**:
```json
{
  "name": "Updated Album Name",
  "description": "New description",
  "cover_photo_id": 456
}
```
**Response**: 200 OK (same format as POST response)
**Error Responses**:
- 400: Invalid request data
- 404: Album not found
- 500: Database error

### DELETE /api/v1/albums/{id}
**Purpose**: Delete album and remove photo associations
**Request**: No body
**Response**: 204 No Content
**Error Responses**:
- 404: Album not found
- 500: Database error

### POST /api/v1/albums/reorder
**Purpose**: Update album sort order (drag-drop)
**Request**:
```json
{
  "album_orders": [
    {"id": 1, "sort_order": 3},
    {"id": 2, "sort_order": 1},
    {"id": 3, "sort_order": 2}
  ]
}
```
**Response**: 200 OK
```json
{
  "updated_count": 3
}
```
**Error Responses**:
- 400: Invalid request data
- 500: Database error

## Photo Management Endpoints

### GET /api/v1/photos
**Purpose**: Get photos with optional filtering
**Query Parameters**:
- `album_id`: Filter by album (optional)
- `limit`: Page size (default: 50, max: 200)
- `offset`: Page offset (default: 0)
- `search`: Search in filename (optional)
**Request**: No body
**Response**: 200 OK
```json
{
  "photos": [
    {
      "id": 123,
      "file_path": "/photos/IMG_001.jpg",
      "filename": "IMG_001.jpg",
      "created_at": "2024-06-01T10:00:00Z",
      "file_size": 2048576,
      "thumbnail_path": "/thumbnails/IMG_001_thumb.jpg",
      "width": 4032,
      "height": 3024,
      "taken_at": "2024-06-01T09:30:00Z",
      "camera_make": "Apple",
      "camera_model": "iPhone 15 Pro"
    }
  ],
  "total": 150,
  "limit": 50,
  "offset": 0
}
```

### GET /api/v1/albums/{id}/photos
**Purpose**: Get photos in specific album with position info
**Query Parameters**:
- `limit`: Page size (default: 50)
- `offset`: Page offset (default: 0)
**Response**: 200 OK
```json
{
  "photos": [
    {
      "id": 123,
      "file_path": "/photos/IMG_001.jpg",
      "filename": "IMG_001.jpg",
      "thumbnail_path": "/thumbnails/IMG_001_thumb.jpg",
      "width": 4032,
      "height": 3024,
      "position": 1,
      "added_at": "2024-06-01T11:00:00Z"
    }
  ],
  "album": {
    "id": 1,
    "name": "Summer 2024"
  },
  "total": 45
}
```

### POST /api/v1/photos/import
**Purpose**: Import photos from file system
**Request**:
```json
{
  "file_paths": [
    "/Users/photos/new/IMG_001.jpg",
    "/Users/photos/new/IMG_002.jpg"
  ],
  "album_id": 1
}
```
**Response**: 201 Created
```json
{
  "imported": [
    {
      "id": 124,
      "filename": "IMG_001.jpg",
      "status": "imported"
    },
    {
      "filename": "IMG_002.jpg",
      "status": "duplicate",
      "existing_id": 89
    }
  ],
  "summary": {
    "total": 2,
    "imported": 1,
    "duplicates": 1,
    "errors": 0
  }
}
```

### DELETE /api/v1/photos/{id}
**Purpose**: Delete photo and remove from all albums
**Response**: 204 No Content
**Error Responses**:
- 404: Photo not found
- 500: Database error

## Photo-Album Association Endpoints

### POST /api/v1/albums/{album_id}/photos/{photo_id}
**Purpose**: Add photo to album
**Request**: No body
**Response**: 201 Created
```json
{
  "photo_id": 123,
  "album_id": 1,
  "position": 46,
  "added_at": "2024-12-01T10:00:00Z"
}
```
**Error Responses**:
- 400: Photo already in album
- 404: Photo or album not found

### DELETE /api/v1/albums/{album_id}/photos/{photo_id}
**Purpose**: Remove photo from album
**Response**: 204 No Content
**Error Responses**:
- 404: Association not found

### POST /api/v1/albums/{album_id}/photos/reorder
**Purpose**: Reorder photos within album
**Request**:
```json
{
  "photo_orders": [
    {"photo_id": 123, "position": 2},
    {"photo_id": 124, "position": 1},
    {"photo_id": 125, "position": 3}
  ]
}
```
**Response**: 200 OK
```json
{
  "updated_count": 3
}
```

## File System Endpoints

### GET /api/v1/thumbnails/{photo_id}
**Purpose**: Serve thumbnail image
**Response**: 200 OK (image/jpeg)
**Error Responses**:
- 404: Thumbnail not found
- 500: File system error

### POST /api/v1/thumbnails/generate
**Purpose**: Generate missing thumbnails
**Request**:
```json
{
  "photo_ids": [123, 124, 125],
  "size": 300
}
```
**Response**: 202 Accepted
```json
{
  "job_id": "thumb-gen-001",
  "status": "processing",
  "total": 3
}
```

### GET /api/v1/thumbnails/generate/{job_id}
**Purpose**: Check thumbnail generation status
**Response**: 200 OK
```json
{
  "job_id": "thumb-gen-001",
  "status": "completed",
  "progress": 3,
  "total": 3,
  "errors": []
}
```

## Search & Discovery Endpoints

### GET /api/v1/search/photos
**Purpose**: Search photos by metadata
**Query Parameters**:
- `q`: Search query (filename, camera model)
- `date_from`: Start date filter (ISO 8601)
- `date_to`: End date filter (ISO 8601)
- `camera_make`: Filter by camera manufacturer
- `limit`: Results limit (default: 50)
**Response**: Same format as GET /photos

### GET /api/v1/stats
**Purpose**: Get application statistics
**Response**: 200 OK
```json
{
  "total_photos": 1250,
  "total_albums": 25,
  "storage_used": "2.5 GB",
  "oldest_photo": "2020-01-01T00:00:00Z",
  "newest_photo": "2024-12-01T15:30:00Z",
  "favorite_camera": "iPhone 15 Pro"
}
```

## Error Response Format

All error responses follow consistent format:
```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "Album name is required",
    "details": {
      "field": "name",
      "value": null
    }
  }
}
```

### Error Codes
- `INVALID_REQUEST`: Bad request data (400)
- `NOT_FOUND`: Resource not found (404)
- `DUPLICATE_ENTRY`: Unique constraint violation (400)
- `FILE_NOT_FOUND`: Photo file missing (404)
- `DATABASE_ERROR`: Internal database error (500)
- `FILE_SYSTEM_ERROR`: File operation failed (500)

## Rate Limiting

- Import operations: 1 concurrent operation per client
- Thumbnail generation: 5 concurrent operations
- Search queries: 10 per second per client
- General API calls: No limit (local application)

## Caching Headers

- GET /thumbnails/*: Cache-Control: max-age=86400
- GET /photos: Cache-Control: max-age=60
- GET /albums: Cache-Control: max-age=30
- All other endpoints: Cache-Control: no-cache
