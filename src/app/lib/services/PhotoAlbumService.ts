/**
 * PhotoAlbum Service
 *
 * Manages many-to-many relationships between photos and albums.
 * Handles adding/removing photos from albums and reordering.
 */

import type Database from 'better-sqlite3'
import { getDatabase, type PreparedStatement, transaction } from '../database/connection'
import type { PhotoAlbum } from '../models/PhotoAlbum'
import {
  validatePhotoAlbumCreateData,
  validatePhotoAlbumUpdateData,
} from '../models/PhotoAlbum'

export type AddPhotoToAlbumRequest = {
  photoId: number
  albumId: number
  position?: number
}

export type UpdatePhotoAlbumRequest = {
  position?: number
}

export type ReorderPhotosRequest = {
  albumId: number
  photoIds: number[]
}

/**
 * PhotoAlbum service for managing photo-album associations
 */
export class PhotoAlbumService {
  private readonly database: Database.Database
  private readonly getByIdStmt: PreparedStatement
  private readonly getByPhotoAndAlbumStmt: PreparedStatement
  private readonly getByPhotoStmt: PreparedStatement
  private readonly getByAlbumStmt: PreparedStatement
  private readonly insertStmt: PreparedStatement
  private readonly deleteStmt: PreparedStatement
  private readonly deleteByPhotoStmt: PreparedStatement
  private readonly deleteByAlbumStmt: PreparedStatement
  private readonly getMaxPositionStmt: PreparedStatement
  private readonly updatePositionStmt: PreparedStatement
  private readonly getAlbumPhotoCountStmt: PreparedStatement

  constructor(database?: Database.Database) {
    this.database = database || getDatabase()

    this.getByIdStmt = this.database.prepare(`
			SELECT * FROM photo_albums WHERE id = ?
		`)

    this.getByPhotoAndAlbumStmt = this.database.prepare(`
			SELECT * FROM photo_albums
			WHERE photo_id = ? AND album_id = ?
		`)

    this.getByPhotoStmt = this.database.prepare(`
			SELECT pa.*, a.name as album_name
			FROM photo_albums pa
			JOIN albums a ON pa.album_id = a.id
			WHERE pa.photo_id = ?
			ORDER BY a.name ASC
		`)

    this.getByAlbumStmt = this.database.prepare(`
			SELECT pa.*, p.filename, p.file_path, p.thumbnail_path
			FROM photo_albums pa
			JOIN photos p ON pa.photo_id = p.id
			WHERE pa.album_id = ?
			ORDER BY pa.position ASC, pa.added_at ASC
		`)

    this.insertStmt = this.database.prepare(`
			INSERT INTO photo_albums (photo_id, album_id, position)
			VALUES (?, ?, ?)
		`)

    this.deleteStmt = this.database.prepare(`
			DELETE FROM photo_albums WHERE id = ?
		`)

    this.deleteByPhotoStmt = this.database.prepare(`
			DELETE FROM photo_albums WHERE photo_id = ?
		`)

    this.deleteByAlbumStmt = this.database.prepare(`
			DELETE FROM photo_albums WHERE album_id = ?
		`)

    this.getMaxPositionStmt = this.database.prepare(`
			SELECT COALESCE(MAX(position), 0) as max_position
			FROM photo_albums
			WHERE album_id = ?
		`)

    this.updatePositionStmt = this.database.prepare(`
			UPDATE photo_albums SET position = ? WHERE photo_id = ? AND album_id = ?
		`)

    this.getAlbumPhotoCountStmt = this.database.prepare(`
			SELECT COUNT(*) as count FROM photo_albums WHERE album_id = ?
		`)
  }

  /**
   * Add a photo to an album
   */
  addPhotoToAlbum(request: AddPhotoToAlbumRequest): PhotoAlbum {
    // Validate input
    const createData = {
      photo_id: request.photoId,
      album_id: request.albumId,
      position: request.position || 0,
    }

    const errors = validatePhotoAlbumCreateData(createData)
    if (errors.length > 0) {
      throw new Error(errors[0])
    }

    // Check if photo is already in album
    const existing = this.getByPhotoAndAlbumStmt.get({
      0: request.photoId,
      1: request.albumId,
    }) as PhotoAlbum | undefined

    if (existing) {
      throw new Error(`Photo ${request.photoId} is already in album ${request.albumId}`)
    }

    // Get next position if not specified
    let position = request.position
    if (position === undefined || position <= 0) {
      const maxResult = this.getMaxPositionStmt.get({ 0: request.albumId }) as {
        max_position: number
      }
      position = maxResult.max_position + 1
    }

    // Add photo to album
    return transaction(this.database, () => {
      const result = this.insertStmt.run({
        0: request.photoId,
        1: request.albumId,
        2: position,
      })

      const associationId = result.lastInsertRowid as number
      const photoAlbum = this.getByIdStmt.get({ 0: associationId }) as PhotoAlbum

      return photoAlbum
    })
  }

  /**
   * Remove a photo from an album
   */
  removePhotoFromAlbum(photoId: number, albumId: number): boolean {
    const association = this.getByPhotoAndAlbumStmt.get({
      0: photoId,
      1: albumId,
    }) as PhotoAlbum | undefined

    if (!association) {
      return false
    }

    const result = this.deleteStmt.run({ 0: association.id })
    return result.changes > 0
  }

  /**
   * Remove a photo from all albums
   */
  removePhotoFromAllAlbums(photoId: number): number {
    const result = this.deleteByPhotoStmt.run({ 0: photoId })
    return result.changes
  }

  /**
   * Remove all photos from an album
   */
  removeAllPhotosFromAlbum(albumId: number): number {
    const result = this.deleteByAlbumStmt.run({ 0: albumId })
    return result.changes
  }

  /**
   * Get all albums for a photo
   */
  getAlbumsForPhoto(photoId: number): Array<PhotoAlbum & { album_name: string }> {
    const albums = this.getByPhotoStmt.all({ 0: photoId }) as Array<
      PhotoAlbum & { album_name: string }
    >
    return albums
  }

  /**
   * Get all photos in an album
   */
  getPhotosInAlbum(albumId: number): Array<
    PhotoAlbum & {
      filename: string
      file_path: string
      thumbnail_path: string | null
    }
  > {
    const photos = this.getByAlbumStmt.all({ 0: albumId }) as Array<
      PhotoAlbum & {
        filename: string
        file_path: string
        thumbnail_path: string | null
      }
    >
    return photos
  }

  /**
   * Check if photo is in album
   */
  isPhotoInAlbum(photoId: number, albumId: number): boolean {
    const association = this.getByPhotoAndAlbumStmt.get({
      0: photoId,
      1: albumId,
    }) as PhotoAlbum | undefined

    return association !== undefined
  }

  /**
   * Update photo position in album
   */
  updatePhotoPosition(photoId: number, albumId: number, position: number): PhotoAlbum | null {
    // Validate position
    const updateData = { position }
    const errors = validatePhotoAlbumUpdateData(updateData)
    if (errors.length > 0) {
      throw new Error(errors[0])
    }

    // Check if association exists
    const existing = this.getByPhotoAndAlbumStmt.get({
      0: photoId,
      1: albumId,
    }) as PhotoAlbum | undefined

    if (!existing) {
      return null
    }

    // Update position
    return transaction(this.database, () => {
      this.updatePositionStmt.run({
        0: position,
        1: photoId,
        2: albumId,
      })

      return this.getByPhotoAndAlbumStmt.get({
        0: photoId,
        1: albumId,
      }) as PhotoAlbum
    })
  }

  /**
   * Reorder photos in an album
   */
  reorderPhotosInAlbum(request: ReorderPhotosRequest): void {
    if (request.photoIds.length === 0) {
      return
    }

    // Validate all photos are in the album
    for (const photoId of request.photoIds) {
      const association = this.getByPhotoAndAlbumStmt.get({
        0: photoId,
        1: request.albumId,
      }) as PhotoAlbum | undefined

      if (!association) {
        throw new Error(`Photo ${photoId} is not in album ${request.albumId}`)
      }
    }

    // Update positions in transaction
    transaction(this.database, () => {
      for (let index = 0; index < request.photoIds.length; index++) {
        const photoId = request.photoIds[index]
        const position = index + 1 // 1-based positions
        this.updatePositionStmt.run({
          0: position,
          1: photoId,
          2: request.albumId,
        })
      }
    })
  }

  /**
   * Get photo count for an album
   */
  getPhotoCountForAlbum(albumId: number): number {
    const result = this.getAlbumPhotoCountStmt.get({ 0: albumId }) as { count: number }
    return result.count
  }

  /**
   * Move photo from one album to another
   */
  movePhotoToAlbum(photoId: number, fromAlbumId: number, toAlbumId: number): PhotoAlbum {
    return transaction(this.database, () => {
      // Remove from source album
      const removed = this.removePhotoFromAlbum(photoId, fromAlbumId)
      if (!removed) {
        throw new Error(`Photo ${photoId} is not in album ${fromAlbumId}`)
      }

      // Add to target album
      return this.addPhotoToAlbum({
        photoId,
        albumId: toAlbumId,
      })
    })
  }

  /**
   * Copy photo to another album (keep in original album)
   */
  copyPhotoToAlbum(photoId: number, fromAlbumId: number, toAlbumId: number): PhotoAlbum {
    // Verify photo is in source album
    if (!this.isPhotoInAlbum(photoId, fromAlbumId)) {
      throw new Error(`Photo ${photoId} is not in album ${fromAlbumId}`)
    }

    // Add to target album
    return this.addPhotoToAlbum({
      photoId,
      albumId: toAlbumId,
    })
  }

  /**
   * Get photos not in any album
   */
  getPhotosNotInAnyAlbum(): Array<{ id: number; filename: string; file_path: string }> {
    const stmt = this.database.prepare(`
			SELECT p.id, p.filename, p.file_path
			FROM photos p
			LEFT JOIN photo_albums pa ON p.id = pa.photo_id
			WHERE pa.photo_id IS NULL
			ORDER BY p.created_at DESC
		`)
    const photos = stmt.all({}) as Array<{ id: number; filename: string; file_path: string }>
    return photos
  }

  /**
   * Add multiple photos to album
   */
  addMultiplePhotosToAlbum(photoIds: number[], albumId: number): PhotoAlbum[] {
    const results: PhotoAlbum[] = []

    transaction(this.database, () => {
      for (const photoId of photoIds) {
        try {
          const result = this.addPhotoToAlbum({ photoId, albumId })
          results.push(result)
        } catch (error) {
          // Skip photos already in album
          const errorMessage = error instanceof Error ? error.message : String(error)
          if (!errorMessage.includes('already in album')) {
            throw error
          }
        }
      }
    })

    return results
  }

  /**
   * Remove multiple photos from album
   */
  removeMultiplePhotosFromAlbum(photoIds: number[], albumId: number): number {
    let removed = 0

    transaction(this.database, () => {
      for (const photoId of photoIds) {
        if (this.removePhotoFromAlbum(photoId, albumId)) {
          removed++
        }
      }
    })

    return removed
  }

  /**
   * Get albums that contain specific photos
   */
  getAlbumsContainingPhotos(photoIds: number[]): Array<{
    album_id: number
    album_name: string
    photo_count: number
  }> {
    if (photoIds.length === 0) {
      return []
    }

    const placeholders = photoIds.map(() => '?').join(',')
    const stmt = this.database.prepare(`
			SELECT
				a.id as album_id,
				a.name as album_name,
				COUNT(pa.photo_id) as photo_count
			FROM albums a
			JOIN photo_albums pa ON a.id = pa.album_id
			WHERE pa.photo_id IN (${placeholders})
			GROUP BY a.id, a.name
			ORDER BY photo_count DESC, a.name ASC
		`)

    const params = photoIds.reduce(
      (acc, photoId, index) => {
        acc[index] = photoId
        return acc
      },
      {} as Record<string, unknown>,
    )

    const albums = stmt.all(params) as Array<{
      album_id: number
      album_name: string
      photo_count: number
    }>

    return albums
  }
}

// Export singleton instance
let photoAlbumServiceInstance: PhotoAlbumService | null = null

export function getPhotoAlbumService(database?: Database.Database): PhotoAlbumService {
  if (!photoAlbumServiceInstance || database) {
    photoAlbumServiceInstance = new PhotoAlbumService(database)
  }
  return photoAlbumServiceInstance
}
