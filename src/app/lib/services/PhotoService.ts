/**
 * Photo Service
 *
 * CRUD operations for photos with metadata support.
 * Handles file operations, thumbnail generation, and database synchronization.
 */

import { existsSync, statSync } from 'node:fs'
import { basename, extname } from 'node:path'
import type Database from 'better-sqlite3'
import { getDatabase, type PreparedStatement, transaction } from '../database/connection'
import type { Photo, PhotoCreateData } from '../models/Photo'
import { validatePhotoCreateData, validatePhotoUpdateData } from '../models/Photo'
import { getThumbnailService, type ThumbnailService } from './ThumbnailService'

export type CreatePhotoRequest = {
  filePath: string
  filename: string
  fileSize: number
  width?: number
  height?: number
  takenAt?: Date
  cameraMake?: string
  cameraModel?: string
}

export type UpdatePhotoRequest = {
  filename?: string
  width?: number
  height?: number
  takenAt?: Date
  cameraMake?: string
  cameraModel?: string
  thumbnailPath?: string
}

export type PhotoListOptions = {
  albumId?: number
  sortBy?: 'filename' | 'created_at' | 'taken_at' | 'file_size'
  sortOrder?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

export type PhotoSearchOptions = {
  query: string
  fields?: Array<'filename' | 'camera_make' | 'camera_model'>
}

/**
 * Photo service for managing photo records
 */
export class PhotoService {
  private readonly database: Database.Database
  private readonly thumbnailService: ThumbnailService
  private readonly getByIdStmt: PreparedStatement
  private readonly getByPathStmt: PreparedStatement
  private readonly getByAlbumStmt: PreparedStatement
  private readonly insertStmt: PreparedStatement
  private readonly updateStmt: PreparedStatement
  private readonly deleteStmt: PreparedStatement
  private readonly searchStmt: PreparedStatement
  private readonly countStmt: PreparedStatement

  constructor(database?: Database.Database, thumbnailService?: ThumbnailService) {
    this.database = database || getDatabase()
    this.thumbnailService = thumbnailService || getThumbnailService()

    this.getByIdStmt = this.database.prepare(`
			SELECT * FROM photos WHERE id = ?
		`)

    this.getByPathStmt = this.database.prepare(`
			SELECT * FROM photos WHERE file_path = ?
		`)

    this.getByAlbumStmt = this.database.prepare(`
			SELECT p.*, pa.position, pa.added_at
			FROM photos p
			JOIN photo_albums pa ON p.id = pa.photo_id
			WHERE pa.album_id = ?
			ORDER BY pa.position ASC, pa.added_at ASC
		`)

    this.insertStmt = this.database.prepare(`
			INSERT INTO photos (
				file_path, filename, file_size, width, height,
				taken_at, camera_make, camera_model
			)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?)
		`)

    this.updateStmt = this.database.prepare(`
			UPDATE photos
			SET filename = ?, width = ?, height = ?, taken_at = ?,
				camera_make = ?, camera_model = ?, thumbnail_path = ?
			WHERE id = ?
		`)

    this.deleteStmt = this.database.prepare(`
			DELETE FROM photos WHERE id = ?
		`)

    this.searchStmt = this.database.prepare(`
			SELECT * FROM photos
			WHERE filename LIKE ? OR camera_make LIKE ? OR camera_model LIKE ?
			ORDER BY created_at DESC
		`)

    this.countStmt = this.database.prepare(`
			SELECT COUNT(*) as count FROM photos
		`)
  }

  /**
   * Create a new photo record
   */
  async create(request: CreatePhotoRequest): Promise<Photo> {
    // Validate input
    const photoData: PhotoCreateData = {
      file_path: request.filePath,
      filename: request.filename,
      file_size: request.fileSize,
      width: request.width,
      height: request.height,
      taken_at: request.takenAt,
      camera_make: request.cameraMake,
      camera_model: request.cameraModel,
    }

    const errors = validatePhotoCreateData(photoData)
    if (errors.length > 0) {
      throw new Error(errors[0])
    }

    // Verify file exists
    if (!existsSync(request.filePath)) {
      throw new Error(`Photo file not found: ${request.filePath}`)
    }

    // Check for duplicate file path
    const existing = this.getByPathStmt.get({ 0: request.filePath }) as Photo | undefined
    if (existing) {
      throw new Error(`Photo with path "${request.filePath}" already exists`)
    }

    // Create photo and generate thumbnail
    const photo = transaction(this.database, () => {
      const result = this.insertStmt.run({
        0: request.filePath,
        1: request.filename,
        2: request.fileSize,
        3: request.width || null,
        4: request.height || null,
        5: request.takenAt?.toISOString() || null,
        6: request.cameraMake || null,
        7: request.cameraModel || null,
      })

      const photoId = result.lastInsertRowid as number
      return this.getByIdStmt.get({ 0: photoId }) as Photo
    })

    // Generate thumbnail asynchronously after photo creation
    try {
      if (this.thumbnailService.isSupportedFormat(request.filePath)) {
        const thumbnailResult = await this.thumbnailService.generateThumbnail(request.filePath)
        
        // Update photo with thumbnail path
        const updateThumbnailStmt = this.database.prepare(`
          UPDATE photos SET thumbnail_path = ? WHERE id = ?
        `)
        updateThumbnailStmt.run(thumbnailResult.thumbnailPath, photo.id)
        
        // Update the returned photo object
        photo.thumbnail_path = thumbnailResult.thumbnailPath
      }
    } catch (error) {
      // Log thumbnail generation error but don't fail the photo creation
      console.warn(`Failed to generate thumbnail for photo ${photo.id}:`, error)
    }

    return photo
  }

  /**
   * Create photo from file path (auto-detect metadata)
   */
  async createFromFile(filePath: string): Promise<Photo> {
    if (!existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`)
    }

    const stats = statSync(filePath)
    const filename = basename(filePath)
    const extension = extname(filename).toLowerCase()

    // Validate file type
    const supportedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp']
    if (!supportedExtensions.includes(extension)) {
      throw new Error(`Unsupported file type: ${extension}`)
    }

    return await this.create({
      filePath,
      filename,
      fileSize: stats.size,
    })
  }

  /**
   * Get photo by ID
   */
  getById(id: number): Photo | null {
    const photo = this.getByIdStmt.get({ 0: id }) as Photo | undefined
    return photo || null
  }

  /**
   * Get photo by file path
   */
  getByPath(filePath: string): Photo | null {
    const photo = this.getByPathStmt.get({ 0: filePath }) as Photo | undefined
    return photo || null
  }

  /**
   * Get all photos with optional filtering and pagination
   */
  getAll(options: PhotoListOptions = {}): Photo[] {
    let query = 'SELECT * FROM photos'
    const params: Record<string, unknown> = {}

    // Add WHERE clause for album filter
    if (options.albumId) {
      query = `
				SELECT p.*, pa.position, pa.added_at
				FROM photos p
				JOIN photo_albums pa ON p.id = pa.photo_id
				WHERE pa.album_id = ?
			`
      params[0] = options.albumId
    }

    // Add ORDER BY
    const sortBy = options.sortBy || 'created_at'
    const sortOrder = options.sortOrder || 'desc'

    if (sortBy === 'filename') {
      query += ` ORDER BY filename ${sortOrder.toUpperCase()}`
    } else if (sortBy === 'taken_at') {
      query += ` ORDER BY taken_at ${sortOrder.toUpperCase()}, created_at ${sortOrder.toUpperCase()}`
    } else if (sortBy === 'file_size') {
      query += ` ORDER BY file_size ${sortOrder.toUpperCase()}`
    } else if (options.albumId) {
      query += ' ORDER BY pa.position ASC, pa.added_at ASC'
    } else {
      query += ` ORDER BY created_at ${sortOrder.toUpperCase()}`
    }

    // Add LIMIT and OFFSET
    if (options.limit) {
      query += ` LIMIT ${options.limit}`
      if (options.offset) {
        query += ` OFFSET ${options.offset}`
      }
    }

    const stmt = this.database.prepare(query)
    const photos = stmt.all(params) as Photo[]

    return photos
  }

  /**
   * Get photos by album ID
   */
  getByAlbum(albumId: number): Array<Photo & { position: number; added_at: string }> {
    const photos = this.getByAlbumStmt.all({ 0: albumId }) as Array<
      Photo & { position: number; added_at: string }
    >
    return photos
  }

  /**
   * Update a photo record
   */
  update(id: number, request: UpdatePhotoRequest): Photo | null {
    // Get existing photo
    const existing = this.getById(id)
    if (!existing) {
      return null
    }

    // Validate updates
    const updateData = {
      taken_at: request.takenAt || null,
      camera_make: request.cameraMake !== undefined ? request.cameraMake : existing.camera_make,
      camera_model:
        request.cameraModel !== undefined ? request.cameraModel : existing.camera_model,
    }

    const errors = validatePhotoUpdateData(updateData)
    if (errors.length > 0) {
      throw new Error(errors[0])
    }

    // Update photo
    return transaction(this.database, () => {
      this.updateStmt.run({
        0: request.filename || existing.filename,
        1: request.width !== undefined ? request.width : existing.width,
        2: request.height !== undefined ? request.height : existing.height,
        3: request.takenAt?.toISOString() || existing.taken_at,
        4: request.cameraMake !== undefined ? request.cameraMake : existing.camera_make,
        5: request.cameraModel !== undefined ? request.cameraModel : existing.camera_model,
        6:
          request.thumbnailPath !== undefined ? request.thumbnailPath : existing.thumbnail_path,
        7: id,
      })

      return this.getById(id)
    })
  }

  /**
   * Delete a photo record
   */
  delete(id: number): boolean {
    // Check if photo exists
    const existing = this.getById(id)
    if (!existing) {
      return false
    }

    // Delete photo (cascade will handle photo_albums)
    const result = this.deleteStmt.run({ 0: id })
    return result.changes > 0
  }

  /**
   * Search photos by filename or metadata
   */
  search(options: PhotoSearchOptions): Photo[] {
    const searchPattern = `%${options.query}%`
    const photos = this.searchStmt.all({
      0: searchPattern,
      1: searchPattern,
      2: searchPattern,
    }) as Photo[]

    return photos
  }

  /**
   * Get total photo count
   */
  getCount(): number {
    const result = this.countStmt.get({}) as { count: number }
    return result.count
  }

  /**
   * Get photos without thumbnails
   */
  getPhotosWithoutThumbnails(): Photo[] {
    const stmt = this.database.prepare(`
			SELECT * FROM photos
			WHERE thumbnail_path IS NULL
			ORDER BY created_at DESC
		`)
    const photos = stmt.all({}) as Photo[]
    return photos
  }

  /**
   * Update thumbnail path for a photo
   */
  updateThumbnailPath(id: number, thumbnailPath: string): boolean {
    const stmt = this.database.prepare(`
			UPDATE photos SET thumbnail_path = ? WHERE id = ?
		`)
    const result = stmt.run({ 0: thumbnailPath, 1: id })
    return result.changes > 0
  }

  /**
   * Generate thumbnails for all photos without thumbnails
   */
  async generateMissingThumbnails(): Promise<{ generated: number; failed: number }> {
    const photosWithoutThumbnails = this.getPhotosWithoutThumbnails()
    let generated = 0
    let failed = 0

    for (const photo of photosWithoutThumbnails) {
      try {
        if (existsSync(photo.file_path) && this.thumbnailService.isSupportedFormat(photo.file_path)) {
          const thumbnailResult = await this.thumbnailService.generateThumbnail(photo.file_path)
          this.updateThumbnailPath(photo.id, thumbnailResult.thumbnailPath)
          generated++
        }
      } catch (error) {
        failed++
        // Silently continue with other photos
      }
    }

    return { generated, failed }
  }

  /**
   * Get photos with missing files
   */
  getPhotosWithMissingFiles(): Photo[] {
    const allPhotos = this.getAll()
    return allPhotos.filter((photo) => !existsSync(photo.file_path))
  }

  /**
   * Sync photos with file system (remove missing files)
   */
  syncWithFileSystem(): { removed: number; errors: string[] } {
    const missingPhotos = this.getPhotosWithMissingFiles()
    const errors: string[] = []
    let removed = 0

    for (const photo of missingPhotos) {
      try {
        if (this.delete(photo.id)) {
          removed++
        }
      } catch (error) {
        errors.push(`Failed to remove photo ${photo.id}: ${error}`)
      }
    }

    return { removed, errors }
  }

  /**
   * Get photos by file extension
   */
  getByExtension(extension: string): Photo[] {
    const stmt = this.database.prepare(`
			SELECT * FROM photos
			WHERE filename LIKE ?
			ORDER BY created_at DESC
		`)
    const pattern = `%.${extension.toLowerCase()}`
    const photos = stmt.all({ 0: pattern }) as Photo[]
    return photos
  }

  /**
   * Get recent photos
   */
  getRecent(limit = 10): Photo[] {
    return this.getAll({ limit, sortBy: 'created_at', sortOrder: 'desc' })
  }

  /**
   * Get photos by date range
   */
  getByDateRange(startDate: Date, endDate: Date): Photo[] {
    const stmt = this.database.prepare(`
			SELECT * FROM photos
			WHERE taken_at BETWEEN ? AND ?
			ORDER BY taken_at ASC
		`)
    const photos = stmt.all({
      0: startDate.toISOString(),
      1: endDate.toISOString(),
    }) as Photo[]
    return photos
  }
}

// Export singleton instance
let photoServiceInstance: PhotoService | null = null

export function getPhotoService(database?: Database.Database): PhotoService {
  if (!photoServiceInstance || database) {
    photoServiceInstance = new PhotoService(database)
  }
  return photoServiceInstance
}
