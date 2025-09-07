/**
 * Album Service
 *
 * CRUD operations for albums with reordering support.
 * Implements business logic for album management.
 */

import type Database from 'better-sqlite3'
import { getDatabase, type PreparedStatement, transaction } from '../database/connection'
import type { Album, AlbumWithPhotoCount } from '../models/Album'
import { AlbumConstants, validateAlbumDescription, validateAlbumName } from '../models/Album'

export type CreateAlbumRequest = {
  name: string
  description?: string
}

export type UpdateAlbumRequest = {
  name?: string
  description?: string
  coverPhotoId?: number | null
}

export type AlbumListOptions = {
  includePhotoCount?: boolean
  sortBy?: 'name' | 'created_at' | 'sort_order'
  sortOrder?: 'asc' | 'desc'
}

/**
 * Album service for managing photo albums
 */
export class AlbumService {
  private readonly database: Database.Database
  private readonly getByIdStmt: PreparedStatement
  private readonly getByNameStmt: PreparedStatement
  private readonly insertStmt: PreparedStatement
  private readonly updateStmt: PreparedStatement
  private readonly deleteStmt: PreparedStatement
  private readonly updateSortOrderStmt: PreparedStatement
  private readonly getMaxSortOrderStmt: PreparedStatement

  constructor(database?: Database.Database) {
    this.database = database || getDatabase()
    this.getByIdStmt = this.database.prepare(`
			SELECT
				a.*,
				COUNT(pa.photo_id) as photo_count
			FROM albums a
			LEFT JOIN photo_albums pa ON a.id = pa.album_id
			WHERE a.id = ?
			GROUP BY a.id
		`)

    this.getByNameStmt = this.database.prepare(`
			SELECT * FROM albums WHERE name = ?
		`)

    this.insertStmt = this.database.prepare(`
			INSERT INTO albums (name, description, sort_order)
			VALUES (?, ?, ?)
		`)

    this.updateStmt = this.database.prepare(`
			UPDATE albums
			SET name = ?, description = ?, cover_photo_id = ?
			WHERE id = ?
		`)

    this.deleteStmt = this.database.prepare(`
			DELETE FROM albums WHERE id = ?
		`)

    this.updateSortOrderStmt = this.database.prepare(`
			UPDATE albums SET sort_order = ? WHERE id = ?
		`)

    this.getMaxSortOrderStmt = this.database.prepare(`
			SELECT COALESCE(MAX(sort_order), 0) as max_order FROM albums
		`)
  }

  /**
   * Create a new album
   */
  create(request: CreateAlbumRequest): AlbumWithPhotoCount {
    // Validate input
    const nameErrors = validateAlbumName(request.name)
    if (nameErrors.length > 0) {
      throw new Error(nameErrors[0])
    }

    const descriptionErrors = validateAlbumDescription(request.description)
    if (descriptionErrors.length > 0) {
      throw new Error(descriptionErrors[0])
    }

    const trimmedName = request.name.trim()

    // Check for duplicate name
    const existing = this.getByNameStmt.get({ 0: trimmedName }) as Album | undefined
    if (existing) {
      throw new Error(`Album with name "${trimmedName}" already exists`)
    }

    // Get next sort order
    const maxOrderResult = this.getMaxSortOrderStmt.get({}) as { max_order: number }
    const nextSortOrder = maxOrderResult.max_order + 100

    // Create album
    return transaction(this.database, () => {
      const result = this.insertStmt.run({
        0: trimmedName,
        1: request.description?.trim() || null,
        2: nextSortOrder,
      })

      const albumId = result.lastInsertRowid as number
      const album = this.getByIdStmt.get({ 0: albumId }) as AlbumWithPhotoCount

      return album
    })
  }

  /**
   * Get album by ID
   */
  getById(id: number): AlbumWithPhotoCount | null {
    const album = this.getByIdStmt.get({ 0: id }) as AlbumWithPhotoCount | undefined
    return album || null
  }

  /**
   * Get all albums
   */
  getAll(options: AlbumListOptions = {}): AlbumWithPhotoCount[] {
    let query = `
			SELECT
				a.*,
				COUNT(pa.photo_id) as photo_count
			FROM albums a
			LEFT JOIN photo_albums pa ON a.id = pa.album_id
			GROUP BY a.id
		`

    // Add ordering
    const sortBy = options.sortBy || 'sort_order'
    const sortOrder = options.sortOrder || 'asc'

    if (sortBy === 'name') {
      query += ` ORDER BY a.name ${sortOrder.toUpperCase()}`
    } else if (sortBy === 'created_at') {
      query += ` ORDER BY a.created_at ${sortOrder.toUpperCase()}`
    } else {
      query += ` ORDER BY a.sort_order ${sortOrder.toUpperCase()}, a.created_at ASC`
    }

    const stmt = this.database.prepare(query)
    const albums = stmt.all({}) as AlbumWithPhotoCount[]

    return albums
  }

  /**
   * Update an existing album
   */
  update(id: number, request: UpdateAlbumRequest): AlbumWithPhotoCount | null {
    // Get existing album
    const existing = this.getById(id)
    if (!existing) {
      return null
    }

    // Validate updates
    let newName = existing.name
    let newDescription = existing.description
    let newCoverPhotoId = existing.cover_photo_id

    if (request.name !== undefined) {
      const nameErrors = validateAlbumName(request.name)
      if (nameErrors.length > 0) {
        throw new Error(nameErrors[0])
      }

      const trimmedName = request.name.trim()

      // Check for duplicate name (if name is changing)
      if (trimmedName !== existing.name) {
        const duplicate = this.getByNameStmt.get({ 0: trimmedName }) as Album | undefined
        if (duplicate) {
          throw new Error(`Album with name "${trimmedName}" already exists`)
        }
      }

      newName = trimmedName
    }

    if (request.description !== undefined) {
      const descriptionErrors = validateAlbumDescription(request.description)
      if (descriptionErrors.length > 0) {
        throw new Error(descriptionErrors[0])
      }
      newDescription = request.description?.trim() || null
    }

    if (request.coverPhotoId !== undefined) {
      newCoverPhotoId = request.coverPhotoId
    }

    // Update album
    return transaction(this.database, () => {
      this.updateStmt.run({
        0: newName,
        1: newDescription,
        2: newCoverPhotoId,
        3: id,
      })
      return this.getById(id)
    })
  }

  /**
   * Delete an album
   */
  delete(id: number): boolean {
    // Cannot delete the default "Unsorted" album
    if (id === AlbumConstants.DEFAULT_ALBUM_ID) {
      throw new Error('Cannot delete the default Unsorted album')
    }

    // Check if album exists
    const existing = this.getById(id)
    if (!existing) {
      return false
    }

    // Delete album (cascade will handle photo_albums)
    const result = this.deleteStmt.run({ 0: id })
    return result.changes > 0
  }

  /**
   * Reorder albums by updating sort_order values
   */
  reorder(albumIds: number[]): void {
    if (albumIds.length === 0) {
      return
    }

    // Validate all album IDs exist
    for (const id of albumIds) {
      const album = this.getById(id)
      if (!album) {
        throw new Error('One or more album IDs do not exist')
      }
    }

    // Update sort orders in transaction
    transaction(this.database, () => {
      for (let index = 0; index < albumIds.length; index++) {
        const albumId = albumIds[index]
        const sortOrder = (index + 1) * 100 // 100, 200, 300, etc.
        this.updateSortOrderStmt.run({ 0: sortOrder, 1: albumId })
      }
    })
  }

  /**
   * Get album by name
   */
  getByName(name: string): AlbumWithPhotoCount | null {
    const album = this.getByNameStmt.get({ 0: name.trim() }) as Album | undefined

    if (!album) {
      return null
    }

    // Get photo count
    const albumWithCount = this.getByIdStmt.get({ 0: album.id }) as AlbumWithPhotoCount
    return albumWithCount
  }

  /**
   * Get albums with photo count
   */
  getAlbumsWithCounts(): AlbumWithPhotoCount[] {
    return this.getAll({ includePhotoCount: true })
  }

  /**
   * Check if album name is available
   */
  isNameAvailable(name: string, excludeId?: number): boolean {
    const trimmedName = name.trim()
    const existing = this.getByNameStmt.get({ 0: trimmedName }) as Album | undefined

    if (!existing) {
      return true
    }

    // If excluding an ID, check if the found album is the excluded one
    return excludeId !== undefined && existing.id === excludeId
  }
}

// Export singleton instance
let albumServiceInstance: AlbumService | null = null

export function getAlbumService(database?: Database.Database): AlbumService {
  if (!albumServiceInstance || database) {
    albumServiceInstance = new AlbumService(database)
  }
  return albumServiceInstance
}
