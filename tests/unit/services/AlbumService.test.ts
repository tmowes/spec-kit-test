/**
 * Unit tests for AlbumService
 */

import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { AlbumService, type CreateAlbumRequest, type UpdateAlbumRequest } from '../../../src/app/lib/services/AlbumService'

// Mock Database
class MockDatabase {
  data = new Map<string, any[]>()

  prepare(sql: string) {
    return {
      run: mock((params: any) => {
        if (sql.includes('INSERT')) {
          const id = Math.floor(Math.random() * 1000)
          return { lastInsertRowid: id, changes: 1 }
        }
        return { changes: 1 }
      }),
      get: mock((params: any) => {
        if (sql.includes('SELECT') && sql.includes('WHERE id')) {
          const id = params[0] || params.id
          return id === 999 ? undefined : {
            id,
            name: 'Test Album',
            description: 'Test Description',
            photo_count: 0,
            created_at: '2023-01-01T00:00:00.000Z',
            updated_at: '2023-01-01T00:00:00.000Z',
            sort_order: 100,
          }
        }
        if (sql.includes('SELECT') && sql.includes('WHERE name')) {
          return params[0] === 'Existing Album' ? { id: 1, name: 'Existing Album' } : undefined
        }
        if (sql.includes('max_order')) {
          return { max_order: 200 }
        }
        return undefined
      }),
      all: mock(() => [
        {
          id: 1,
          name: 'Album 1',
          description: 'First album',
          photo_count: 0,
          created_at: '2023-01-01T00:00:00.000Z',
          updated_at: '2023-01-01T00:00:00.000Z',
          sort_order: 100,
        },
      ]),
    }
  }
}

// Mock the database connection
mock.module('../../../src/app/lib/database/connection', () => ({
  getDatabase: () => new MockDatabase(),
  transaction: mock((db: any, fn: () => any) => fn()),
}))

describe('AlbumService Unit Tests', () => {
  let albumService: AlbumService

  beforeEach(() => {
    // Create fresh instance for each test
    albumService = new AlbumService(new MockDatabase() as any)
  })

  describe('create', () => {
    it('should create a new album successfully', () => {
      const albumData: CreateAlbumRequest = {
        name: 'Test Album',
        description: 'A test album',
      }

      const result = albumService.create(albumData)

      expect(result).toEqual(
        expect.objectContaining({
          id: expect.any(Number),
          name: expect.any(String),
          photo_count: expect.any(Number),
        })
      )
    })

    it('should validate album name', () => {
      expect(() => albumService.create({ name: '' })).toThrow()
      expect(() => albumService.create({ name: '   ' })).toThrow()
    })
  })

  describe('getById', () => {
    it('should return album by id', () => {
      const result = albumService.getById(1)

      expect(result).toEqual(
        expect.objectContaining({
          id: 1,
          name: expect.any(String),
          photo_count: expect.any(Number),
        })
      )
    })

    it('should return null for non-existent album', () => {
      const result = albumService.getById(999)
      expect(result).toBeNull()
    })
  })

  describe('getAll', () => {
    it('should return all albums', () => {
      const result = albumService.getAll()

      expect(Array.isArray(result)).toBe(true)
      expect(result.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('update', () => {
    it('should update album successfully', () => {
      const updateData: UpdateAlbumRequest = {
        name: 'Updated Album',
        description: 'Updated description',
      }

      const result = albumService.update(1, updateData)

      expect(result).toEqual(
        expect.objectContaining({
          id: 1,
        })
      )
    })

    it('should return null if album not found during update', () => {
      const updateData: UpdateAlbumRequest = { name: 'Updated Album' }

      const result = albumService.update(999, updateData)

      expect(result).toBeNull()
    })
  })

  describe('delete', () => {
    it('should delete album successfully', () => {
      const result = albumService.delete(1)
      expect(typeof result).toBe('boolean')
    })

    it('should handle non-existent album deletion', () => {
      const result = albumService.delete(999)
      expect(typeof result).toBe('boolean')
    })
  })

  describe('reorder', () => {
    it('should handle reorder operation', () => {
      expect(() => albumService.reorder([1, 2, 3])).not.toThrow()
    })

    it('should handle empty reorder array', () => {
      expect(() => albumService.reorder([])).not.toThrow()
    })
  })

  describe('validation', () => {
    it('should validate create request', () => {
      expect(() => albumService.create({ name: '' })).toThrow()
    })

    it('should handle valid data', () => {
      expect(() => albumService.create({ name: 'Valid Album' })).not.toThrow()
    })
  })
})
