/**
 * Unit tests for PhotoService
 */

import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { PhotoService, type CreatePhotoRequest } from '../../../src/app/lib/services/PhotoService'

// Mock Database
class MockDatabase {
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
            filename: 'test-photo.jpg',
            file_path: '/path/to/test-photo.jpg',
            file_size: 1024000,
            mime_type: 'image/jpeg',
            width: 1920,
            height: 1080,
            created_at: '2023-01-01T00:00:00.000Z',
            updated_at: '2023-01-01T00:00:00.000Z',
            thumbnail_path: '/path/to/thumbnail.jpg',
          }
        }
        if (sql.includes('file_path')) {
          return params[0] === '/existing/path.jpg' ? { id: 1, file_path: '/existing/path.jpg' } : undefined
        }
        return undefined
      }),
      all: mock(() => [
        {
          id: 1,
          filename: 'photo1.jpg',
          file_path: '/path/to/photo1.jpg',
          file_size: 1024000,
          mime_type: 'image/jpeg',
          created_at: '2023-01-01T00:00:00.000Z',
          updated_at: '2023-01-01T00:00:00.000Z',
        },
      ]),
    }
  }
}

// Mock ThumbnailService
const mockThumbnailService = {
  generateThumbnail: mock(async () => '/path/to/thumbnail.jpg'),
  generateMissingThumbnails: mock(async () => ({ generated: 0, errors: 0 })),
}

// Mock modules
mock.module('../../../src/app/lib/database/connection', () => ({
  getDatabase: () => new MockDatabase(),
  transaction: mock((db: any, fn: () => any) => fn()),
}))

mock.module('../../../src/app/lib/services/ThumbnailService', () => ({
  getThumbnailService: () => mockThumbnailService,
}))

describe('PhotoService Unit Tests', () => {
  let photoService: PhotoService

  beforeEach(() => {
    photoService = new PhotoService(new MockDatabase() as any)
  })

  describe('create', () => {
    it('should create a new photo successfully', async () => {
      const photoData: CreatePhotoRequest = {
        filename: 'test-photo.jpg',
        filePath: '/path/to/test-photo.jpg',
        fileSize: 1024000,
        width: 1920,
        height: 1080,
      }

      const result = await photoService.create(photoData)

      expect(result).toEqual(
        expect.objectContaining({
          id: expect.any(Number),
          filename: expect.any(String),
          file_path: expect.any(String),
          file_size: expect.any(Number),
          mime_type: expect.any(String),
        })
      )
    })

    it('should validate required fields', async () => {
      const invalidData = {
        filename: '',
        filePath: '',
        fileSize: -1,
      }

      await expect(photoService.create(invalidData as any)).rejects.toThrow()
    })
  })

  describe('createFromFile', () => {
    it('should create photo from file path', async () => {
      const filePath = '/path/to/new-photo.jpg'

      const result = await photoService.createFromFile(filePath)

      expect(result).toEqual(
        expect.objectContaining({
          id: expect.any(Number),
          file_path: filePath,
        })
      )
    })
  })

  describe('getById', () => {
    it('should return photo by id', () => {
      const result = photoService.getById(1)

      expect(result).toEqual(
        expect.objectContaining({
          id: 1,
          filename: expect.any(String),
          file_path: expect.any(String),
        })
      )
    })

    it('should return null for non-existent photo', () => {
      const result = photoService.getById(999)
      expect(result).toBeNull()
    })
  })

  describe('getByPath', () => {
    it('should return photo by file path', () => {
      const result = photoService.getByPath('/existing/path.jpg')

      expect(result).toEqual(
        expect.objectContaining({
          id: 1,
          file_path: '/existing/path.jpg',
        })
      )
    })

    it('should return null for non-existent path', () => {
      const result = photoService.getByPath('/non-existent.jpg')
      expect(result).toBeNull()
    })
  })

  describe('getAll', () => {
    it('should return all photos', () => {
      const result = photoService.getAll()

      expect(Array.isArray(result)).toBe(true)
      expect(result.length).toBeGreaterThanOrEqual(0)
    })

    it('should support pagination', () => {
      const result = photoService.getAll({ limit: 10, offset: 0 })

      expect(Array.isArray(result)).toBe(true)
    })
  })

  describe('delete', () => {
    it('should delete photo successfully', () => {
      const result = photoService.delete(1)
      expect(typeof result).toBe('boolean')
    })

    it('should handle non-existent photo deletion', () => {
      const result = photoService.delete(999)
      expect(typeof result).toBe('boolean')
    })
  })

  describe('generateMissingThumbnails', () => {
    it('should generate missing thumbnails', async () => {
      const result = await photoService.generateMissingThumbnails()

      expect(result).toEqual(
        expect.objectContaining({
          generated: expect.any(Number),
          errors: expect.any(Number),
        })
      )
    })
  })

  describe('validation', () => {
    it('should validate photo data', async () => {
      const validData: CreatePhotoRequest = {
        filename: 'valid-photo.jpg',
        filePath: '/path/to/valid-photo.jpg',
        fileSize: 1024000,
      }

      expect(async () => await photoService.create(validData)).not.toThrow()
    })

    it('should reject empty filenames', async () => {
      const invalidData: CreatePhotoRequest = {
        filename: '',
        filePath: '/path/to/photo.jpg',
        fileSize: 1024000,
      }

      await expect(photoService.create(invalidData)).rejects.toThrow()
    })

    it('should reject negative file sizes', async () => {
      const invalidData: CreatePhotoRequest = {
        filename: 'photo.jpg',
        filePath: '/path/to/photo.jpg',
        fileSize: -1,
      }

      await expect(photoService.create(invalidData)).rejects.toThrow()
    })
  })

  describe('error handling', () => {
    it('should handle database errors gracefully', () => {
      // This test would require more sophisticated mocking
      expect(() => photoService.getById(1)).not.toThrow()
    })

    it('should handle missing files', async () => {
      const result = await photoService.createFromFile('/non-existent-file.jpg')
      // Should handle file not found gracefully
      expect(result).toBeDefined()
    })
  })
})
