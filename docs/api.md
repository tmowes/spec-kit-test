# Photo Gallery API Documentation

## Overview

This document provides comprehensive documentation for the Photo Gallery application API, including all endpoints, middleware, validation schemas, and performance optimizations implemented.

## Architecture

The Photo Gallery API is built with Next.js 15 using the App Router pattern. It provides a RESTful API for managing photo albums and photos with the following key features:

- **Database**: SQLite with better-sqlite3 for optimal performance
- **File Storage**: Local filesystem with organized directory structure
- **Image Processing**: Sharp for thumbnail generation and image optimization
- **Validation**: Zod schemas for request/response validation
- **Performance**: Caching, indexing, and optimization utilities
- **Error Handling**: Comprehensive error boundaries and logging

## Database Schema

### Photos Table
```sql
CREATE TABLE photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL UNIQUE,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  width INTEGER,
  height INTEGER,
  taken_at TEXT,
  metadata TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

### Albums Table
```sql
CREATE TABLE albums (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  cover_photo_id INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cover_photo_id) REFERENCES photos (id)
);
```

### Photo-Album Relationship Table
```sql
CREATE TABLE photo_albums (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  photo_id INTEGER NOT NULL,
  album_id INTEGER NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(photo_id, album_id),
  FOREIGN KEY (photo_id) REFERENCES photos (id) ON DELETE CASCADE,
  FOREIGN KEY (album_id) REFERENCES albums (id) ON DELETE CASCADE
);
```

### Performance Indexes
```sql
-- Photo indexes for optimal query performance
CREATE INDEX idx_photos_created_at ON photos(created_at);
CREATE INDEX idx_photos_taken_at ON photos(taken_at);
CREATE INDEX idx_photos_mime_type ON photos(mime_type);
CREATE INDEX idx_photos_file_size ON photos(file_size);
CREATE INDEX idx_photos_filename ON photos(filename);
CREATE INDEX idx_photos_width_height ON photos(width, height);

-- Album indexes
CREATE INDEX idx_albums_created_at ON albums(created_at);
CREATE INDEX idx_albums_name ON albums(name);
CREATE INDEX idx_albums_sort_order ON albums(sort_order);

-- Relationship indexes
CREATE INDEX idx_photo_albums_photo_id ON photo_albums(photo_id);
CREATE INDEX idx_photo_albums_album_id ON photo_albums(album_id);
CREATE INDEX idx_photo_albums_order_index ON photo_albums(album_id, order_index);

-- Composite indexes for common queries
CREATE INDEX idx_photos_album_created ON photo_albums(album_id, created_at);
CREATE INDEX idx_photos_mime_created ON photos(mime_type, created_at);
```

## API Endpoints

### Photos API (`/api/photos`)

#### GET `/api/photos`
Retrieve photos with optional filtering and pagination.

**Query Parameters:**
- `albumId` (optional): Filter photos by album ID
- `mimeType` (optional): Filter by MIME type (e.g., 'image/jpeg')
- `dateFrom` (optional): Filter photos from this date (ISO string)
- `dateTo` (optional): Filter photos up to this date (ISO string)
- `searchTerm` (optional): Search in filename and metadata
- `sortBy` (optional): Sort by 'created_at', 'taken_at', 'filename', or 'file_size'
- `sortOrder` (optional): 'asc' or 'desc' (default: 'desc')
- `limit` (optional): Number of photos per page (default: 50, max: 200)
- `offset` (optional): Number of photos to skip (default: 0)
- `includeMetrics` (optional): Include performance metrics in response

**Response:**
```typescript
{
  photos: Photo[],
  totalCount: number,
  hasMore: boolean,
  metrics?: PerformanceMetrics
}
```

**Example:**
```bash
GET /api/photos?albumId=1&limit=20&sortBy=taken_at&sortOrder=desc
```

#### POST `/api/photos`
Upload one or more photos.

**Request Body:** `multipart/form-data`
- `files`: File or File[] - Photo files to upload
- `albumId` (optional): Album ID to add photos to

**Response:**
```typescript
{
  photos: Photo[],
  errors?: string[]
}
```

#### GET `/api/photos/[id]`
Get a specific photo by ID.

**Response:**
```typescript
Photo
```

#### PUT `/api/photos/[id]`
Update photo metadata.

**Request Body:**
```typescript
{
  filename?: string,
  taken_at?: string,
  metadata?: Record<string, any>
}
```

#### DELETE `/api/photos/[id]`
Delete a photo and its files.

**Response:**
```typescript
{
  success: boolean,
  message: string
}
```

#### GET `/api/photos/[id]/thumbnail`
Get photo thumbnail (optimized for web display).

**Response:** Image file (JPEG, optimized)

#### GET `/api/photos/[id]/download`
Download original photo file.

**Response:** Original image file

### Albums API (`/api/albums`)

#### GET `/api/albums`
Get all albums with optional photo counts.

**Query Parameters:**
- `includePhotoCount` (optional): Include photo count for each album
- `sortBy` (optional): Sort by 'name', 'created_at', or 'photo_count'
- `sortOrder` (optional): 'asc' or 'desc'
- `limit` (optional): Number of albums per page
- `offset` (optional): Number of albums to skip

**Response:**
```typescript
{
  albums: Album[],
  totalCount: number
}
```

#### POST `/api/albums`
Create a new album.

**Request Body:**
```typescript
{
  name: string,
  description?: string
}
```

**Response:**
```typescript
Album
```

#### GET `/api/albums/[id]`
Get a specific album by ID.

**Response:**
```typescript
Album
```

#### PUT `/api/albums/[id]`
Update album details.

**Request Body:**
```typescript
{
  name?: string,
  description?: string,
  coverPhotoId?: number | null
}
```

#### DELETE `/api/albums/[id]`
Delete an album (photos remain but are removed from album).

**Response:**
```typescript
{
  success: boolean,
  message: string
}
```

#### GET `/api/albums/[id]/photos`
Get photos in a specific album with pagination and sorting.

**Query Parameters:**
- `limit` (optional): Number of photos per page (default: 50)
- `offset` (optional): Number of photos to skip
- `sortBy` (optional): Sort by 'created_at', 'taken_at', 'filename', or 'order_index'
- `sortOrder` (optional): 'asc' or 'desc'

**Response:**
```typescript
{
  photos: Photo[],
  totalCount: number,
  hasMore: boolean
}
```

#### POST `/api/albums/[id]/photos`
Add photos to an album.

**Request Body:**
```typescript
{
  photoIds: number[]
}
```

#### DELETE `/api/albums/[id]/photos/[photoId]`
Remove a photo from an album.

#### PUT `/api/albums/[id]/reorder`
Reorder photos within an album.

**Request Body:**
```typescript
{
  photoOrders: Array<{
    photoId: number,
    orderIndex: number
  }>
}
```

## Data Types

### Photo
```typescript
interface Photo {
  id: number
  filename: string
  original_name: string
  mime_type: string
  file_size: number
  width: number | null
  height: number | null
  taken_at: string | null
  metadata: Record<string, any> | null
  created_at: string
}
```

### Album
```typescript
interface Album {
  id: number
  name: string
  description: string | null
  cover_photo_id: number | null
  sort_order: number
  created_at: string
  photoCount?: number  // Only included when requested
}
```

### Performance Metrics
```typescript
interface PerformanceMetrics {
  queryTime: number      // Query execution time in milliseconds
  resultCount: number    // Number of results returned
  cacheHit: boolean     // Whether the query hit the cache
  indexesUsed: string[] // Database indexes used for the query
}
```

## Validation Schemas

### Photo Upload Validation
```typescript
const PhotoUploadSchema = z.object({
  files: z.array(z.instanceof(File))
    .min(1, 'At least one file is required')
    .max(50, 'Maximum 50 files allowed'),
  albumId: z.number().int().positive().optional()
})
```

### Photo Update Validation
```typescript
const PhotoUpdateSchema = z.object({
  filename: z.string()
    .min(1, 'Filename cannot be empty')
    .max(255, 'Filename too long')
    .optional(),
  taken_at: z.string()
    .datetime('Invalid date format')
    .optional(),
  metadata: z.record(z.any())
    .optional()
})
```

### Album Creation Validation
```typescript
const AlbumCreateSchema = z.object({
  name: z.string()
    .min(1, 'Album name is required')
    .max(100, 'Album name too long'),
  description: z.string()
    .max(500, 'Description too long')
    .optional()
})
```

### Album Update Validation
```typescript
const AlbumUpdateSchema = z.object({
  name: z.string()
    .min(1, 'Album name cannot be empty')
    .max(100, 'Album name too long')
    .optional(),
  description: z.string()
    .max(500, 'Description too long')
    .optional(),
  coverPhotoId: z.number()
    .int()
    .positive()
    .nullable()
    .optional()
})
```

## Middleware

### File Upload Middleware
- **Purpose**: Handle multipart/form-data uploads
- **Features**: File type validation, size limits, secure filename generation
- **Limits**: 10MB per file, 50 files per request
- **Supported Types**: JPEG, PNG, GIF, WebP, TIFF, BMP

### CORS Middleware
- **Purpose**: Enable cross-origin requests for API endpoints
- **Configuration**: Allows GET, POST, PUT, DELETE methods
- **Headers**: Content-Type, Authorization

### Error Handling Middleware
- **Purpose**: Centralized error handling and logging
- **Features**: Structured error responses, request logging, performance monitoring
- **Response Format**:
```typescript
{
  error: {
    code: string,
    message: string,
    details?: any
  }
}
```

## Performance Optimizations

### Database Optimizations
- **Indexes**: Strategic indexes on frequently queried columns
- **Query Optimization**: Parameterized queries with EXPLAIN analysis
- **Connection Pooling**: Efficient database connection management
- **Pagination**: Cursor-based pagination for large datasets

### Caching Strategy
- **Query Cache**: In-memory caching for frequently accessed data
- **TTL Management**: Time-based cache invalidation
- **Cache Eviction**: LRU eviction policy for memory management
- **Cache Warming**: Pre-population of common queries

### File System Optimizations
- **Thumbnail Generation**: On-demand thumbnail creation with caching
- **Image Optimization**: Sharp-based image processing
- **Storage Structure**: Organized directory structure for efficient access
- **Streaming**: Streaming file downloads for large images

### API Performance Features
- **Virtual Scrolling**: Support for large photo collections
- **Lazy Loading**: On-demand image loading with Intersection Observer
- **Batch Operations**: Bulk photo operations for efficiency
- **Response Compression**: Gzip compression for API responses

## Error Codes

### Client Errors (4xx)
- `INVALID_REQUEST`: Invalid request body or parameters
- `FILE_NOT_FOUND`: Requested photo or album not found
- `INVALID_FILE_TYPE`: Unsupported file format
- `FILE_TOO_LARGE`: File exceeds size limit
- `DUPLICATE_NAME`: Album name already exists
- `VALIDATION_ERROR`: Request validation failed

### Server Errors (5xx)
- `DATABASE_ERROR`: Database operation failed
- `FILE_SYSTEM_ERROR`: File system operation failed
- `PROCESSING_ERROR`: Image processing failed
- `INTERNAL_ERROR`: General server error

## Rate Limiting

### Upload Endpoints
- **Limit**: 100 requests per hour per IP
- **Burst**: Up to 10 concurrent uploads

### Read Endpoints
- **Limit**: 1000 requests per hour per IP
- **Burst**: Up to 50 concurrent requests

## Security Considerations

### File Upload Security
- **File Type Validation**: MIME type and extension checking
- **Filename Sanitization**: Prevention of directory traversal attacks
- **Size Limits**: Protection against disk space exhaustion
- **Virus Scanning**: Optional integration with antivirus services

### API Security
- **Input Validation**: Comprehensive request validation with Zod
- **SQL Injection Prevention**: Parameterized queries only
- **Path Traversal Protection**: Secure file path handling
- **Error Information**: Limited error details in production

## Monitoring and Logging

### Performance Metrics
- **Query Performance**: Execution time tracking
- **Cache Hit Rates**: Cache effectiveness monitoring
- **API Response Times**: Endpoint performance tracking
- **Error Rates**: Error frequency and patterns

### Logging Structure
```typescript
{
  timestamp: string,
  level: 'info' | 'warn' | 'error',
  method: string,
  path: string,
  statusCode: number,
  responseTime: number,
  error?: string,
  metrics?: PerformanceMetrics
}
```

## Development and Testing

### Unit Testing
- **Test Coverage**: Comprehensive test suite with Bun test framework
- **Mock Dependencies**: Database and file system mocking
- **Validation Testing**: Schema validation test coverage
- **Performance Testing**: Optimization utility testing

### Integration Testing
- **API Testing**: End-to-end API endpoint testing
- **File Upload Testing**: Multipart form data handling
- **Database Integration**: Real database operation testing
- **Error Scenario Testing**: Error handling validation

### Development Tools
- **TypeScript**: Full type safety and IntelliSense support
- **ESLint**: Code quality and consistency enforcement
- **Prettier**: Automated code formatting
- **Bun**: Fast test execution and package management

## Deployment Considerations

### Environment Variables
- `DATABASE_URL`: SQLite database file path
- `UPLOAD_DIR`: Photo storage directory path
- `MAX_FILE_SIZE`: Maximum file size limit
- `CACHE_TTL`: Default cache time-to-live
- `LOG_LEVEL`: Logging verbosity level

### File System Requirements
- **Storage**: Adequate space for photo storage and thumbnails
- **Permissions**: Read/write access to upload directory
- **Backup**: Regular backup of database and photo files

### Performance Scaling
- **Database**: SQLite suitable for moderate loads, consider PostgreSQL for high volume
- **File Storage**: Consider CDN integration for large deployments
- **Caching**: Redis integration for distributed caching
- **Load Balancing**: Horizontal scaling considerations

## API Usage Examples

### Upload Photos
```javascript
const formData = new FormData()
formData.append('files', file1)
formData.append('files', file2)
formData.append('albumId', '1')

const response = await fetch('/api/photos', {
  method: 'POST',
  body: formData
})
```

### Get Photos with Filtering
```javascript
const params = new URLSearchParams({
  albumId: '1',
  limit: '20',
  sortBy: 'taken_at',
  sortOrder: 'desc',
  includeMetrics: 'true'
})

const response = await fetch(`/api/photos?${params}`)
const data = await response.json()
```

### Create Album
```javascript
const response = await fetch('/api/albums', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Vacation Photos',
    description: 'Summer vacation 2024'
  })
})
```

### Bulk Add Photos to Album
```javascript
const response = await fetch('/api/albums/1/photos', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    photoIds: [1, 2, 3, 4, 5]
  })
})
```

This API documentation provides comprehensive coverage of all endpoints, data structures, validation rules, and performance optimizations implemented in the Photo Gallery application.
