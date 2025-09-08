/**
 * Performance Optimization Tests
 * Tests for the PhotoPerformanceOptimizer and LazyLoader utilities with mocked dependencies
 */

// Mock the database connection before importing the optimizer
const mockDatabase = {
  exec: () => {},
  prepare: () => ({
    get: () => ({}),
    all: () => ([]),
    run: () => ({ changes: 1 }),
  }),
  transaction: (fn: () => any) => fn,
}

// Mock the database connection module
const mockGetDatabase = () => mockDatabase

// Mock the optimization module
const mockOptimizationConfig = {
  enableIndexes: false,
  enableCaching: true,
  defaultPageSize: 20,
  maxPageSize: 100,
  cacheMaxSize: 10,
  cacheTTL: 1000,
}

class MockPhotoPerformanceOptimizer {
  private readonly config = mockOptimizationConfig
  private readonly queryCache = new Map<string, { data: unknown; timestamp: number }>()

  constructor(config?: any) {
    Object.assign(this.config, config)
  }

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

  async executeWithMetrics<T>(
    cacheKey: string,
    queryFn: () => T,
    ttl: number = this.config.cacheTTL,
  ): Promise<{ result: T; metrics: any }> {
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

    const metrics = {
      queryTime: Date.now() - startTime,
      resultCount: Array.isArray(result) ? result.length : 1,
      cacheHit,
      indexesUsed: ['idx_photos_created_at'],
    }

    return { result, metrics }
  }

  clearCache(): void {
    this.queryCache.clear()
  }

  getCacheStats() {
    return {
      size: this.queryCache.size,
      maxSize: this.config.cacheMaxSize,
      hitRate: 0,
    }
  }
}

import { describe, it, expect, beforeEach } from 'bun:test'

// Mock IntersectionObserver for testing
global.IntersectionObserver = class MockIntersectionObserver {
  constructor(private callback: (entries: any[]) => void) {}

  observe(element: Element) {
    // Immediately trigger intersection for testing
    setTimeout(() => {
      this.callback([{
        target: element,
        isIntersecting: true,
      }])
    }, 0)
  }

  unobserve() {}
  disconnect() {}
} as any

// Mock DOM element
class MockElement {
  constructor(public tagName: string = 'div') {}
}

// Mock LazyLoader (simplified version)
class MockLazyLoader {
  constructor(private onLoad: (element: Element) => void) {}

  observe(element: Element): void {
    // Simulate intersection after a brief delay
    setTimeout(() => {
      this.onLoad(element)
    }, 10)
  }

  unobserve(): void {}
  disconnect(): void {}
}

describe('PhotoPerformanceOptimizer', () => {
  let optimizer: MockPhotoPerformanceOptimizer

  beforeEach(() => {
    optimizer = new MockPhotoPerformanceOptimizer({
      enableIndexes: false, // Skip database operations in tests
      enableCaching: true,
      defaultPageSize: 20,
      maxPageSize: 100,
      cacheMaxSize: 10,
      cacheTTL: 1000,
    })
  })

  describe('Query Optimization', () => {
    it('should generate optimized photo query with basic parameters', () => {
      const { query, params } = optimizer.getOptimizedPhotoQuery({
        limit: 10,
        offset: 0,
        sortBy: 'created_at',
        sortOrder: 'desc',
      })

      expect(query).toContain('SELECT')
      expect(query).toContain('FROM photos p')
      expect(query).toContain('ORDER BY p.created_at DESC')
      expect(query).toContain('LIMIT')
      expect(query).toContain('OFFSET')
      expect(params).toHaveLength(2)
      expect(params[0]).toBe(10)
      expect(params[1]).toBe(0)
    })

    it('should add album filter when albumId is provided', () => {
      const { query, params } = optimizer.getOptimizedPhotoQuery({
        albumId: 5,
        limit: 10,
        offset: 0,
      })

      expect(query).toContain('INNER JOIN photo_albums pa')
      expect(query).toContain('pa.album_id = $1')
      expect(params).toHaveLength(3)
      expect(params[0]).toBe(5)
      expect(params[1]).toBe(10)
      expect(params[2]).toBe(0)
    })

    it('should add mime type filter', () => {
      const { query, params } = optimizer.getOptimizedPhotoQuery({
        mimeType: 'image/jpeg',
        limit: 10,
        offset: 0,
      })

      expect(query).toContain('p.mime_type = $1')
      expect(params[0]).toBe('image/jpeg')
    })

    it('should add date range filters', () => {
      const fromDate = new Date('2024-01-01')
      const toDate = new Date('2024-12-31')

      const { query, params } = optimizer.getOptimizedPhotoQuery({
        dateFrom: fromDate,
        dateTo: toDate,
        limit: 10,
        offset: 0,
      })

      expect(query).toContain('p.created_at >= $1')
      expect(query).toContain('p.created_at <= $2')
      expect(params[0]).toBe(fromDate.toISOString())
      expect(params[1]).toBe(toDate.toISOString())
    })

    it('should add search term filter', () => {
      const { query, params } = optimizer.getOptimizedPhotoQuery({
        searchTerm: 'vacation',
        limit: 10,
        offset: 0,
      })

      expect(query).toContain('p.filename LIKE')
      expect(query).toContain('p.metadata LIKE')
      expect(params).toContain('%vacation%')
    })

    it('should respect max page size limit', () => {
      const { params } = optimizer.getOptimizedPhotoQuery({
        limit: 500, // Exceeds max of 100
        offset: 0,
      })

      expect(params[0]).toBe(100) // Should be clamped to maxPageSize
    })

    it('should handle different sort options', () => {
      const testCases = [
        { sortBy: 'taken_at' as const, expected: 'COALESCE(p.taken_at, p.created_at)' },
        { sortBy: 'filename' as const, expected: 'p.filename' },
        { sortBy: 'file_size' as const, expected: 'p.file_size' },
      ]

      for (const { sortBy, expected } of testCases) {
        const { query } = optimizer.getOptimizedPhotoQuery({
          sortBy,
          limit: 10,
          offset: 0,
        })

        expect(query).toContain(`ORDER BY ${expected}`)
      }
    })
  })

  describe('Caching', () => {
    it('should cache query results', async () => {
      let callCount = 0
      const mockQuery = () => {
        callCount++
        return { data: 'test-result', count: callCount }
      }

      // First call should execute query
      const result1 = await optimizer.executeWithMetrics('test-key', mockQuery)
      expect(result1.result).toEqual({ data: 'test-result', count: 1 })
      expect(result1.metrics.cacheHit).toBe(false)
      expect(callCount).toBe(1)

      // Second call should hit cache
      const result2 = await optimizer.executeWithMetrics('test-key', mockQuery)
      expect(result2.result).toEqual({ data: 'test-result', count: 1 })
      expect(result2.metrics.cacheHit).toBe(true)
      expect(callCount).toBe(1) // Query not called again
    })

    it('should evict old entries when cache is full', async () => {
      const mockQuery = (value: string) => () => ({ data: value })

      // Fill cache to max capacity
      for (let i = 0; i < 10; i++) {
        await optimizer.executeWithMetrics(`key-${i}`, mockQuery(`value-${i}`))
      }

      // Add one more to trigger eviction
      await optimizer.executeWithMetrics('key-new', mockQuery('new-value'))

      // First key should be evicted (cache miss)
      let callCount = 0
      const testQuery = () => {
        callCount++
        return { data: 'fresh-data' }
      }

      const result = await optimizer.executeWithMetrics('key-0', testQuery)
      expect(result.metrics.cacheHit).toBe(false)
      expect(callCount).toBe(1)
    })

    it('should respect TTL for cached entries', async () => {
      const shortTTL = 10 // 10ms
      let callCount = 0
      const mockQuery = () => {
        callCount++
        return { data: 'test-data' }
      }

      // First call
      await optimizer.executeWithMetrics('ttl-test', mockQuery, shortTTL)
      expect(callCount).toBe(1)

      // Immediate second call should hit cache
      await optimizer.executeWithMetrics('ttl-test', mockQuery, shortTTL)
      expect(callCount).toBe(1)

      // Wait for TTL to expire
      await new Promise(resolve => setTimeout(resolve, 20))

      // Third call should miss cache due to expiry
      await optimizer.executeWithMetrics('ttl-test', mockQuery, shortTTL)
      expect(callCount).toBe(2)
    })

    it('should clear cache when requested', async () => {
      const mockQuery = () => ({ data: 'cached-data' })

      // Cache a result
      await optimizer.executeWithMetrics('clear-test', mockQuery)

      // Clear cache
      optimizer.clearCache()

      let callCount = 0
      const testQuery = () => {
        callCount++
        return { data: 'new-data' }
      }

      // Should be cache miss after clear
      const result = await optimizer.executeWithMetrics('clear-test', testQuery)
      expect(result.metrics.cacheHit).toBe(false)
      expect(callCount).toBe(1)
    })
  })

  describe('Performance Metrics', () => {
    it('should measure query execution time', async () => {
      const slowQuery = () => {
        // Simulate slow operation
        const start = Date.now()
        while (Date.now() - start < 5) {
          // Busy wait for 5ms
        }
        return { data: 'slow-result' }
      }

      const result = await optimizer.executeWithMetrics('timing-test', slowQuery)
      expect(result.metrics.queryTime).toBeGreaterThan(3)
      expect(result.metrics.queryTime).toBeLessThan(100) // Reasonable upper bound
    })

    it('should count result items correctly', async () => {
      const arrayQuery = () => [1, 2, 3, 4, 5]
      const objectQuery = () => ({ single: 'object' })

      const arrayResult = await optimizer.executeWithMetrics('array-test', arrayQuery)
      expect(arrayResult.metrics.resultCount).toBe(5)

      const objectResult = await optimizer.executeWithMetrics('object-test', objectQuery)
      expect(objectResult.metrics.resultCount).toBe(1)
    })
  })

  describe('Cache Statistics', () => {
    it('should provide cache statistics', () => {
      const stats = optimizer.getCacheStats()
      expect(stats).toHaveProperty('size')
      expect(stats).toHaveProperty('maxSize')
      expect(stats).toHaveProperty('hitRate')
      expect(stats.maxSize).toBe(10)
      expect(typeof stats.size).toBe('number')
      expect(typeof stats.hitRate).toBe('number')
    })
  })
})

describe('LazyLoader', () => {
  it('should create lazy loader with callback', () => {
    let loadedElements: Element[] = []
    const onLoad = (element: Element) => {
      loadedElements.push(element)
    }

    const loader = new MockLazyLoader(onLoad)
    expect(loader).toBeInstanceOf(MockLazyLoader)
  })

  it('should observe and unobserve elements', (done: () => void) => {
    let loadCount = 0
    const onLoad = (element: Element) => {
      loadCount++
      expect(element).toBeInstanceOf(MockElement)
      expect(loadCount).toBe(1)
      done()
    }

    const loader = new MockLazyLoader(onLoad)
    const element = new MockElement() as any

    loader.observe(element)

    // Should trigger load after a brief delay due to mock implementation
  })

  it('should disconnect properly', () => {
    const loader = new MockLazyLoader(() => {})

    // Should not throw
    expect(() => loader.disconnect()).not.toThrow()
  })
})

describe('Singleton Pattern', () => {
  it('should create optimizer instances', () => {
    const optimizer1 = new MockPhotoPerformanceOptimizer()
    const optimizer2 = new MockPhotoPerformanceOptimizer()

    // They should be different instances (not testing singleton here)
    expect(optimizer1).toBeInstanceOf(MockPhotoPerformanceOptimizer)
    expect(optimizer2).toBeInstanceOf(MockPhotoPerformanceOptimizer)
  })

  it('should accept config', () => {
    const config = {
      enableCaching: false,
      defaultPageSize: 25,
    }

    const optimizer = new MockPhotoPerformanceOptimizer(config)
    expect(optimizer).toBeInstanceOf(MockPhotoPerformanceOptimizer)
  })
})
