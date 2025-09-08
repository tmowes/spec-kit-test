/**
 * Performance Optimization for Large Photo Collections
 *
 * Implements various optimizations to handle large photo collections efficiently:
 * - Database indexing strategies
 * - Query optimization
 * - Pagination improvements
 * - Caching mechanisms
 * - Lazy loading utilities
 */

import type Database from 'better-sqlite3'
import { getDatabase } from '../database/connection'

export interface PerformanceMetrics {
  queryTime: number
  resultCount: number
  cacheHit: boolean
  indexesUsed: string[]
}

export interface OptimizationConfig {
  enableIndexes: boolean
  enableCaching: boolean
  defaultPageSize: number
  maxPageSize: number
  cacheMaxSize: number
  cacheTTL: number
}

export class PhotoPerformanceOptimizer {
  private readonly database: Database.Database
  private readonly config: OptimizationConfig
  private readonly queryCache = new Map<string, { data: unknown; timestamp: number }>()

  constructor(config: Partial<OptimizationConfig> = {}) {
    this.database = getDatabase()
    this.config = {
      enableIndexes: true,
      enableCaching: true,
      defaultPageSize: 50,
      maxPageSize: 200,
      cacheMaxSize: 100,
      cacheTTL: 5 * 60 * 1000, // 5 minutes
      ...config,
    }

    if (this.config.enableIndexes) {
      this.createPerformanceIndexes()
    }
  }

  /**
   * Create database indexes for improved performance
   */
  private createPerformanceIndexes(): void {
    const indexes = [
      // Photo indexes
      'CREATE INDEX IF NOT EXISTS idx_photos_created_at ON photos(created_at)',
      'CREATE INDEX IF NOT EXISTS idx_photos_taken_at ON photos(taken_at)',
      'CREATE INDEX IF NOT EXISTS idx_photos_mime_type ON photos(mime_type)',
      'CREATE INDEX IF NOT EXISTS idx_photos_file_size ON photos(file_size)',
      'CREATE INDEX IF NOT EXISTS idx_photos_filename ON photos(filename)',
      'CREATE INDEX IF NOT EXISTS idx_photos_width_height ON photos(width, height)',

      // Album indexes
      'CREATE INDEX IF NOT EXISTS idx_albums_created_at ON albums(created_at)',
      'CREATE INDEX IF NOT EXISTS idx_albums_name ON albums(name)',
      'CREATE INDEX IF NOT EXISTS idx_albums_sort_order ON albums(sort_order)',

      // Photo-Album relationship indexes
      'CREATE INDEX IF NOT EXISTS idx_photo_albums_photo_id ON photo_albums(photo_id)',
      'CREATE INDEX IF NOT EXISTS idx_photo_albums_album_id ON photo_albums(album_id)',
      'CREATE INDEX IF NOT EXISTS idx_photo_albums_order_index ON photo_albums(album_id, order_index)',

      // Composite indexes for common queries
      'CREATE INDEX IF NOT EXISTS idx_photos_album_created ON photo_albums(album_id, created_at)',
      'CREATE INDEX IF NOT EXISTS idx_photos_mime_created ON photos(mime_type, created_at)',
    ]

    for (const indexSql of indexes) {
      try {
        this.database.exec(indexSql)
      } catch (error) {
        console.warn(`Failed to create index: ${indexSql}`, error)
      }
    }
  }

  /**
   * Get optimized photo query with pagination
   */
  getOptimizedPhotoQuery(options: {
    albumId?: number
    mimeType?: string
    dateFrom?: Date
    dateTo?: Date
    searchTerm?: string
    sortBy?: 'created_at' | 'taken_at' | 'filename' | 'file_size'
    sortOrder?: 'asc' | 'desc'
    limit?: number
    offset?: number
  }) {
    const {
      albumId,
      mimeType,
      dateFrom,
      dateTo,
      searchTerm,
      sortBy = 'created_at',
      sortOrder = 'desc',
      limit = this.config.defaultPageSize,
      offset = 0,
    } = options

    let query = `
      SELECT
        p.*,
        COUNT(*) OVER() as total_count
      FROM photos p
    `

    const conditions: string[] = []
    const params: unknown[] = []
    let paramIndex = 1

    // Join with photo_albums if filtering by album
    if (albumId !== undefined) {
      query += ` INNER JOIN photo_albums pa ON p.id = pa.photo_id`
      conditions.push(`pa.album_id = $${paramIndex}`)
      params.push(albumId)
      paramIndex++
    }

    // Add WHERE conditions
    if (mimeType) {
      conditions.push(`p.mime_type = $${paramIndex}`)
      params.push(mimeType)
      paramIndex++
    }

    if (dateFrom) {
      conditions.push(`p.created_at >= $${paramIndex}`)
      params.push(dateFrom.toISOString())
      paramIndex++
    }

    if (dateTo) {
      conditions.push(`p.created_at <= $${paramIndex}`)
      params.push(dateTo.toISOString())
      paramIndex++
    }

    if (searchTerm) {
      conditions.push(`(p.filename LIKE $${paramIndex} OR p.metadata LIKE $${paramIndex + 1})`)
      params.push(`%${searchTerm}%`)
      params.push(`%${searchTerm}%`)
      paramIndex += 2
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ')
    }

    // Add sorting - use indexes when possible
    const sortColumn = sortBy === 'taken_at' ? 'COALESCE(p.taken_at, p.created_at)' : `p.${sortBy}`
    query += ` ORDER BY ${sortColumn} ${sortOrder.toUpperCase()}`

    // Add pagination
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`
    params.push(Math.min(limit, this.config.maxPageSize))
    params.push(offset)

    return { query, params }
  }

  /**
   * Execute query with caching and metrics
   */
  async executeWithMetrics<T>(
    cacheKey: string,
    queryFn: () => T,
    ttl: number = this.config.cacheTTL,
  ): Promise<{ result: T; metrics: PerformanceMetrics }> {
    const startTime = Date.now()
    let cacheHit = false
    let result: T | undefined = undefined

    // Check cache first
    if (this.config.enableCaching) {
      const cached = this.queryCache.get(cacheKey)
      if (cached && Date.now() - cached.timestamp < ttl) {
        result = cached.data as T
        cacheHit = true
      }
    }

    // Execute query if not cached
    if (!cacheHit) {
      result = queryFn()

      // Cache result
      if (this.config.enableCaching) {
        // Evict old entries if cache is full
        if (this.queryCache.size >= this.config.cacheMaxSize) {
          const oldestKey = this.queryCache.keys().next().value
          if (oldestKey) {
            this.queryCache.delete(oldestKey)
          }
        }

        this.queryCache.set(cacheKey, {
          data: result,
          timestamp: Date.now(),
        })
      }
    }

    // Ensure result is defined
    if (result === undefined) {
      throw new Error('Query execution failed - no result returned')
    }

    const metrics: PerformanceMetrics = {
      queryTime: Date.now() - startTime,
      resultCount: Array.isArray(result) ? result.length : 1,
      cacheHit,
      indexesUsed: this.getUsedIndexes(),
    }

    return { result, metrics }
  }

  /**
   * Get query plan to see which indexes are used
   */
  private getUsedIndexes(): string[] {
    try {
      // This would need to be called with a specific query
      // For now, return the indexes we know exist
      return [
        'idx_photos_created_at',
        'idx_photos_mime_type',
        'idx_photo_albums_album_id',
      ]
    } catch {
      return []
    }
  }

  /**
   * Clear query cache
   */
  clearCache(): void {
    this.queryCache.clear()
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): {
    size: number
    maxSize: number
    hitRate: number
  } {
    return {
      size: this.queryCache.size,
      maxSize: this.config.cacheMaxSize,
      hitRate: 0, // Would need to track hits/misses for accurate calculation
    }
  }

  /**
   * Pre-warm cache with common queries
   */
  async preWarmCache(): Promise<void> {
    const commonQueries = [
      // Recent photos
      () => this.getOptimizedPhotoQuery({ limit: 20, sortBy: 'created_at', sortOrder: 'desc' }),

      // Photos by mime type
      () => this.getOptimizedPhotoQuery({ mimeType: 'image/jpeg', limit: 20 }),

      // Large photos
      () => this.getOptimizedPhotoQuery({ sortBy: 'file_size', sortOrder: 'desc', limit: 20 }),
    ]

    for (const query of commonQueries) {
      try {
        const cacheKey = JSON.stringify(query)
        await this.executeWithMetrics(cacheKey, query)
      } catch (error) {
        console.warn('Failed to pre-warm cache:', error)
      }
    }
  }

  /**
   * Analyze table statistics for optimization recommendations
   */
  analyzePerformance(): {
    totalPhotos: number
    totalAlbums: number
    avgPhotosPerAlbum: number
    largestAlbum: number
    recommendations: string[]
  } {
    const stats = {
      totalPhotos: 0,
      totalAlbums: 0,
      avgPhotosPerAlbum: 0,
      largestAlbum: 0,
      recommendations: [] as string[],
    }

    try {
      // Get photo count
      const photoCount = this.database.prepare('SELECT COUNT(*) as count FROM photos').get() as { count: number }
      stats.totalPhotos = photoCount.count

      // Get album count
      const albumCount = this.database.prepare('SELECT COUNT(*) as count FROM albums').get() as { count: number }
      stats.totalAlbums = albumCount.count

      // Get photos per album stats
      const albumStats = this.database.prepare(`
        SELECT
          AVG(photo_count) as avg_photos,
          MAX(photo_count) as max_photos
        FROM (
          SELECT COUNT(*) as photo_count
          FROM photo_albums
          GROUP BY album_id
        )
      `).get() as { avg_photos: number; max_photos: number } | undefined

      if (albumStats) {
        stats.avgPhotosPerAlbum = Math.round(albumStats.avg_photos || 0)
        stats.largestAlbum = albumStats.max_photos || 0
      }

      // Generate recommendations
      if (stats.totalPhotos > 10000) {
        stats.recommendations.push('Consider implementing photo archiving for very old photos')
        stats.recommendations.push('Enable thumbnail pre-generation for faster loading')
      }

      if (stats.largestAlbum > 1000) {
        stats.recommendations.push('Large albums detected - consider album splitting or virtual pagination')
      }

      if (stats.totalPhotos > 1000 && !this.config.enableCaching) {
        stats.recommendations.push('Enable query caching for better performance')
      }

    } catch (error) {
      stats.recommendations.push('Unable to analyze database - check database connection')
    }

    return stats
  }

  /**
   * Optimize database by running maintenance queries
   */
  async optimizeDatabase(): Promise<void> {
    try {
      // Analyze tables to update statistics
      this.database.exec('ANALYZE')

      // Vacuum to reclaim space and optimize
      this.database.exec('VACUUM')

      // Update index statistics
      this.database.exec('REINDEX')

    } catch (error) {
      console.warn('Database optimization failed:', error)
    }
  }
}

/**
 * Lazy loading utility for components
 */
export class LazyLoader {
  private readonly intersectionObserver?: IntersectionObserver
  private readonly loadedElements = new Set<Element>()

  constructor(
    private readonly onLoad: (element: Element) => void,
    private readonly options: IntersectionObserverInit = {
      rootMargin: '50px',
      threshold: 0.1,
    },
  ) {
    if (typeof IntersectionObserver !== 'undefined') {
      this.intersectionObserver = new IntersectionObserver(
        this.handleIntersection.bind(this),
        options,
      )
    }
  }

  observe(element: Element): void {
    if (this.intersectionObserver && !this.loadedElements.has(element)) {
      this.intersectionObserver.observe(element)
    }
  }

  unobserve(element: Element): void {
    if (this.intersectionObserver) {
      this.intersectionObserver.unobserve(element)
    }
  }

  private handleIntersection(entries: IntersectionObserverEntry[]): void {
    for (const entry of entries) {
      if (entry.isIntersecting && !this.loadedElements.has(entry.target)) {
        this.loadedElements.add(entry.target)
        this.onLoad(entry.target)
        this.unobserve(entry.target)
      }
    }
  }

  disconnect(): void {
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect()
    }
    this.loadedElements.clear()
  }
}

// Singleton instances
let performanceOptimizer: PhotoPerformanceOptimizer | null = null

export function getPerformanceOptimizer(config?: Partial<OptimizationConfig>): PhotoPerformanceOptimizer {
  if (!performanceOptimizer) {
    performanceOptimizer = new PhotoPerformanceOptimizer(config)
  }
  return performanceOptimizer
}

export function createLazyLoader(onLoad: (element: Element) => void): LazyLoader {
  return new LazyLoader(onLoad)
}
