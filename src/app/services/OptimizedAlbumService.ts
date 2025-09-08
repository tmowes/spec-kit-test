/**
 * Performance-optimized Album Service
 * Uses composition with the base AlbumService for performance optimizations
 */

import type Database from 'better-sqlite3'
import { AlbumService } from '../lib/services/AlbumService'
import { getDatabase } from '../lib/database/connection'
import { getPerformanceOptimizer, type PerformanceMetrics } from '../lib/performance/optimization'
import type { Album } from '../lib/models/Album'
import type { Photo } from '../lib/models/Photo'

export interface AlbumWithMetrics {
  album: Album
  metrics: PerformanceMetrics
}

export interface AlbumListWithMetrics {
  albums: Album[]
  metrics: PerformanceMetrics
  totalCount: number
}

export class OptimizedAlbumService {
  private readonly albumService: AlbumService
  private readonly database: Database.Database
  private readonly optimizer = getPerformanceOptimizer()

  constructor() {
    this.database = getDatabase()
    this.albumService = new AlbumService()
  }

  /**
   * Delegate basic CRUD operations to base service
   */
  async createAlbum(data: { name: string; description?: string }) {
    return this.albumService.create(data)
  }

  async getAlbum(id: number) {
    return this.albumService.getById(id)
  }

  async updateAlbum(id: number, data: { name?: string; description?: string }) {
    return this.albumService.update(id, data)
  }

  async deleteAlbum(id: number) {
    return this.albumService.delete(id)
  }

  async getAllAlbums() {
    return this.albumService.getAll()
  }

  /**
   * Get albums with performance metrics
   */
  async getAlbumsWithMetrics(options: {
    limit?: number
    offset?: number
    sortBy?: 'name' | 'created_at' | 'photo_count'
    sortOrder?: 'asc' | 'desc'
  } = {}): Promise<AlbumListWithMetrics> {
    const {
      limit = 50,
      offset = 0,
      sortBy = 'created_at',
      sortOrder = 'desc',
    } = options

    const cacheKey = `albums:${JSON.stringify(options)}`

    const { result, metrics } = await this.optimizer.executeWithMetrics(
      cacheKey,
      () => {
        let query = `
          SELECT
            a.*,
            COUNT(pa.photo_id) as photo_count,
            COUNT(*) OVER() as total_count
          FROM albums a
          LEFT JOIN photo_albums pa ON a.id = pa.album_id
          GROUP BY a.id
        `

        const params: unknown[] = []
        let paramIndex = 1

        // Add sorting
        const sortColumn = sortBy === 'photo_count' ? 'COUNT(pa.photo_id)' : `a.${sortBy}`
        query += ` ORDER BY ${sortColumn} ${sortOrder.toUpperCase()}`

        // Add pagination
        query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`
        params.push(limit)
        params.push(offset)

        const stmt = this.database.prepare(query)
        const rows = stmt.all(...params) as Array<Album & { photo_count: number; total_count: number }>

        const albums = rows.map(row => {
          const { photo_count, total_count, ...album } = row
          return {
            ...album,
            photoCount: photo_count,
          }
        })

        return {
          albums,
          totalCount: rows.length > 0 ? rows[0].total_count : 0,
        }
      },
    )

    return {
      albums: result.albums,
      totalCount: result.totalCount,
      metrics,
    }
  }

  /**
   * Get album photos with performance optimizations
   */
  async getAlbumPhotosOptimized(
    albumId: number,
    options: {
      limit?: number
      offset?: number
      sortBy?: 'created_at' | 'taken_at' | 'filename' | 'order_index'
      sortOrder?: 'asc' | 'desc'
    } = {},
  ): Promise<{ photos: Photo[]; totalCount: number; metrics: PerformanceMetrics }> {
    const {
      limit = 50,
      offset = 0,
      sortBy = 'order_index',
      sortOrder = 'asc',
    } = options

    const cacheKey = `album_photos:${albumId}:${JSON.stringify(options)}`

    const { result, metrics } = await this.optimizer.executeWithMetrics(
      cacheKey,
      () => {
        const query = `
          SELECT
            p.*,
            pa.order_index,
            COUNT(*) OVER() as total_count
          FROM photos p
          INNER JOIN photo_albums pa ON p.id = pa.photo_id
          WHERE pa.album_id = $1
          ORDER BY ${sortBy === 'order_index' ? 'pa.order_index' : `p.${sortBy}`} ${sortOrder.toUpperCase()}
          LIMIT $2 OFFSET $3
        `

        const stmt = this.database.prepare(query)
        const rows = stmt.all(albumId, limit, offset) as Array<Photo & { order_index: number; total_count: number }>

        const photos = rows.map(row => {
          const { order_index, total_count, ...photo } = row
          return photo
        })

        return {
          photos,
          totalCount: rows.length > 0 ? rows[0].total_count : 0,
        }
      },
    )

    return {
      photos: result.photos,
      totalCount: result.totalCount,
      metrics,
    }
  }

  /**
   * Get album statistics for performance analysis
   */
  async getAlbumStatistics(albumId: number): Promise<{
    photoCount: number
    totalFileSize: number
    avgFileSize: number
    oldestPhoto: string | null
    newestPhoto: string | null
    mimeTypeDistribution: Record<string, number>
    metrics: PerformanceMetrics
  }> {
    const cacheKey = `album_stats:${albumId}`

    const { result, metrics } = await this.optimizer.executeWithMetrics(
      cacheKey,
      () => {
        // Get basic stats
        const basicStatsQuery = `
          SELECT
            COUNT(*) as photo_count,
            SUM(p.file_size) as total_file_size,
            AVG(p.file_size) as avg_file_size,
            MIN(p.created_at) as oldest_photo,
            MAX(p.created_at) as newest_photo
          FROM photos p
          INNER JOIN photo_albums pa ON p.id = pa.photo_id
          WHERE pa.album_id = $1
        `

        const basicStats = this.database.prepare(basicStatsQuery).get(albumId) as {
          photo_count: number
          total_file_size: number
          avg_file_size: number
          oldest_photo: string | null
          newest_photo: string | null
        }

        // Get mime type distribution
        const mimeTypeQuery = `
          SELECT
            p.mime_type,
            COUNT(*) as count
          FROM photos p
          INNER JOIN photo_albums pa ON p.id = pa.photo_id
          WHERE pa.album_id = $1
          GROUP BY p.mime_type
          ORDER BY count DESC
        `

        const mimeTypes = this.database.prepare(mimeTypeQuery).all(albumId) as Array<{
          mime_type: string
          count: number
        }>

        const mimeTypeDistribution: Record<string, number> = {}
        for (const { mime_type, count } of mimeTypes) {
          mimeTypeDistribution[mime_type] = count
        }

        return {
          photoCount: basicStats.photo_count,
          totalFileSize: basicStats.total_file_size || 0,
          avgFileSize: Math.round(basicStats.avg_file_size || 0),
          oldestPhoto: basicStats.oldest_photo,
          newestPhoto: basicStats.newest_photo,
          mimeTypeDistribution,
        }
      },
      10 * 60 * 1000, // Cache for 10 minutes
    )

    return {
      ...result,
      metrics,
    }
  }

  /**
   * Bulk operations with performance optimization
   */
  async bulkAddPhotosToAlbum(
    albumId: number,
    photoIds: number[],
  ): Promise<{ success: boolean; addedCount: number; metrics: PerformanceMetrics }> {
    const cacheKey = `bulk_add:${albumId}:${photoIds.length}`

    const { result, metrics } = await this.optimizer.executeWithMetrics(
      cacheKey,
      () => {
        // Use transaction for bulk insert
        const transaction = this.database.transaction(() => {
          // Get current max order_index
          const maxOrderQuery = `
            SELECT COALESCE(MAX(order_index), 0) as max_order
            FROM photo_albums
            WHERE album_id = $1
          `
          const { max_order } = this.database.prepare(maxOrderQuery).get(albumId) as { max_order: number }

          // Prepare bulk insert statement
          const insertStmt = this.database.prepare(`
            INSERT OR IGNORE INTO photo_albums (album_id, photo_id, order_index)
            VALUES ($1, $2, $3)
          `)

          let addedCount = 0
          for (let i = 0; i < photoIds.length; i++) {
            const result = insertStmt.run(albumId, photoIds[i], max_order + i + 1)
            if (result.changes > 0) {
              addedCount++
            }
          }

          return addedCount
        })

        const addedCount = transaction()

        // Clear related caches
        this.optimizer.clearCache()

        return {
          success: true,
          addedCount,
        }
      },
    )

    return {
      ...result,
      metrics,
    }
  }

  /**
   * Get performance recommendations for this album
   */
  async getAlbumPerformanceRecommendations(albumId: number): Promise<{
    recommendations: string[]
    metrics: PerformanceMetrics
  }> {
    const stats = await this.getAlbumStatistics(albumId)
    const recommendations: string[] = []

    if (stats.photoCount > 1000) {
      recommendations.push('Album is large (>1000 photos) - consider using virtual scrolling in UI')
      recommendations.push('Enable lazy loading for photo thumbnails')
    }

    if (stats.totalFileSize > 1024 * 1024 * 1024) { // > 1GB
      recommendations.push('Album contains large files - consider thumbnail pre-generation')
      recommendations.push('Implement progressive loading for high-resolution images')
    }

    if (stats.photoCount > 100 && Object.keys(stats.mimeTypeDistribution).length > 3) {
      recommendations.push('Mixed media types detected - consider separate views for different file types')
    }

    if (stats.photoCount > 500) {
      recommendations.push('Consider implementing album sub-collections for better organization')
    }

    return {
      recommendations,
      metrics: stats.metrics,
    }
  }
}
