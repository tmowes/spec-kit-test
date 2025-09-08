/**
 * Unit tests for validation utilities
 */

import { beforeEach, describe, expect, it } from 'bun:test'
import {
  PhotoSchema,
  AlbumSchema,
  CreatePhotoRequestSchema,
  CreateAlbumRequestSchema,
  PaginationQuerySchema,
  createSuccessResponseSchema,
} from '../../../src/app/lib/middleware/validation'

describe('Validation Utilities Unit Tests', () => {
  describe('PhotoSchema', () => {
    it('should validate valid photo data', () => {
      const validPhoto = {
        id: 1,
        filename: 'test.jpg',
        file_path: '/path/to/test.jpg',
        file_size: 1024000,
        mime_type: 'image/jpeg',
        width: 1920,
        height: 1080,
        taken_at: '2023-01-01T00:00:00.000Z',
        created_at: '2023-01-01T00:00:00.000Z',
        updated_at: '2023-01-01T00:00:00.000Z',
        thumbnail_path: '/path/to/thumbnail.jpg',
        metadata: { camera: 'Canon' },
      }

      const result = PhotoSchema.safeParse(validPhoto)
      expect(result.success).toBe(true)
    })

    it('should reject invalid photo data', () => {
      const invalidPhoto = {
        id: 'not-a-number',
        filename: '',
        file_path: '',
        file_size: -1,
        mime_type: '',
      }

      const result = PhotoSchema.safeParse(invalidPhoto)
      expect(result.success).toBe(false)
    })

    it('should allow optional fields to be undefined', () => {
      const minimalPhoto = {
        id: 1,
        filename: 'test.jpg',
        file_path: '/path/to/test.jpg',
        file_size: 1024000,
        mime_type: 'image/jpeg',
        created_at: '2023-01-01T00:00:00.000Z',
        updated_at: '2023-01-01T00:00:00.000Z',
      }

      const result = PhotoSchema.safeParse(minimalPhoto)
      expect(result.success).toBe(true)
    })
  })

  describe('AlbumSchema', () => {
    it('should validate valid album data', () => {
      const validAlbum = {
        id: 1,
        name: 'Test Album',
        description: 'A test album',
        cover_photo_id: 5,
        created_at: '2023-01-01T00:00:00.000Z',
        updated_at: '2023-01-01T00:00:00.000Z',
        photo_count: 10,
      }

      const result = AlbumSchema.safeParse(validAlbum)
      expect(result.success).toBe(true)
    })

    it('should reject invalid album data', () => {
      const invalidAlbum = {
        id: 'not-a-number',
        name: '',
        description: 'x'.repeat(1001), // Too long
      }

      const result = AlbumSchema.safeParse(invalidAlbum)
      expect(result.success).toBe(false)
    })

    it('should allow optional fields', () => {
      const minimalAlbum = {
        id: 1,
        name: 'Test Album',
        created_at: '2023-01-01T00:00:00.000Z',
        updated_at: '2023-01-01T00:00:00.000Z',
      }

      const result = AlbumSchema.safeParse(minimalAlbum)
      expect(result.success).toBe(true)
    })
  })

  describe('CreatePhotoRequestSchema', () => {
    it('should validate valid create photo request', () => {
      const validRequest = {
        filename: 'photo.jpg',
        file_path: '/path/to/photo.jpg',
        file_size: 1024000,
        mime_type: 'image/jpeg',
        width: 1920,
        height: 1080,
        taken_at: '2023-01-01T00:00:00.000Z',
        thumbnail_path: '/path/to/thumb.jpg',
        metadata: { camera: 'Canon' },
      }

      const result = CreatePhotoRequestSchema.safeParse(validRequest)
      expect(result.success).toBe(true)
    })

    it('should reject invalid create photo request', () => {
      const invalidRequest = {
        filename: '', // Empty filename
        file_path: '/path/to/photo.jpg',
        file_size: -1, // Negative size
        mime_type: 'image/jpeg',
      }

      const result = CreatePhotoRequestSchema.safeParse(invalidRequest)
      expect(result.success).toBe(false)
    })

    it('should require minimum fields', () => {
      const minimalRequest = {
        filename: 'photo.jpg',
        file_path: '/path/to/photo.jpg',
        file_size: 1024000,
        mime_type: 'image/jpeg',
      }

      const result = CreatePhotoRequestSchema.safeParse(minimalRequest)
      expect(result.success).toBe(true)
    })
  })

  describe('CreateAlbumRequestSchema', () => {
    it('should validate valid create album request', () => {
      const validRequest = {
        name: 'New Album',
        description: 'A new album for testing',
        cover_photo_id: 5,
      }

      const result = CreateAlbumRequestSchema.safeParse(validRequest)
      expect(result.success).toBe(true)
    })

    it('should reject invalid create album request', () => {
      const invalidRequest = {
        name: '', // Empty name
        description: 'x'.repeat(1001), // Too long
        cover_photo_id: -1, // Invalid ID
      }

      const result = CreateAlbumRequestSchema.safeParse(invalidRequest)
      expect(result.success).toBe(false)
    })

    it('should require only name field', () => {
      const minimalRequest = {
        name: 'Simple Album',
      }

      const result = CreateAlbumRequestSchema.safeParse(minimalRequest)
      expect(result.success).toBe(true)
    })
  })

  describe('PaginationQuerySchema', () => {
    it('should validate valid pagination query', () => {
      const validQuery = {
        page: '2',
        limit: '20',
        sort: 'created_at',
        order: 'desc',
      }

      const result = PaginationQuerySchema.safeParse(validQuery)
      expect(result.success).toBe(true)

      if (result.success) {
        expect(result.data.page).toBe(2) // Should be coerced to number
        expect(result.data.limit).toBe(20)
      }
    })

    it('should apply default values', () => {
      const emptyQuery = {}

      const result = PaginationQuerySchema.safeParse(emptyQuery)
      expect(result.success).toBe(true)

      if (result.success) {
        expect(result.data.page).toBe(1) // Default
        expect(result.data.limit).toBe(20) // Default
        expect(result.data.order).toBe('desc') // Default
      }
    })

    it('should reject invalid values', () => {
      const invalidQuery = {
        page: '0', // Must be >= 1
        limit: '101', // Must be <= 100
        sort: 'invalid_field',
        order: 'invalid_order',
      }

      const result = PaginationQuerySchema.safeParse(invalidQuery)
      expect(result.success).toBe(false)
    })

    it('should coerce string numbers', () => {
      const stringQuery = {
        page: '5',
        limit: '50',
      }

      const result = PaginationQuerySchema.safeParse(stringQuery)
      expect(result.success).toBe(true)

      if (result.success) {
        expect(typeof result.data.page).toBe('number')
        expect(typeof result.data.limit).toBe('number')
        expect(result.data.page).toBe(5)
        expect(result.data.limit).toBe(50)
      }
    })
  })

  describe('createSuccessResponseSchema', () => {
    it('should create valid success response schema', () => {
      const dataSchema = PhotoSchema
      const successSchema = createSuccessResponseSchema(dataSchema)

      const validResponse = {
        data: {
          id: 1,
          filename: 'test.jpg',
          file_path: '/path/to/test.jpg',
          file_size: 1024000,
          mime_type: 'image/jpeg',
          created_at: '2023-01-01T00:00:00.000Z',
          updated_at: '2023-01-01T00:00:00.000Z',
        },
        success: true,
      }

      const result = successSchema.safeParse(validResponse)
      expect(result.success).toBe(true)
    })

    it('should reject response with success: false', () => {
      const dataSchema = PhotoSchema
      const successSchema = createSuccessResponseSchema(dataSchema)

      const invalidResponse = {
        data: {
          id: 1,
          filename: 'test.jpg',
          file_path: '/path/to/test.jpg',
          file_size: 1024000,
          mime_type: 'image/jpeg',
          created_at: '2023-01-01T00:00:00.000Z',
          updated_at: '2023-01-01T00:00:00.000Z',
        },
        success: false, // Should be true for success response
      }

      const result = successSchema.safeParse(invalidResponse)
      expect(result.success).toBe(false)
    })
  })

  describe('edge cases', () => {
    it('should handle null values correctly', () => {
      const photoWithNulls = {
        id: 1,
        filename: 'test.jpg',
        file_path: '/path/to/test.jpg',
        file_size: 1024000,
        mime_type: 'image/jpeg',
        width: null, // Should be rejected
        created_at: '2023-01-01T00:00:00.000Z',
        updated_at: '2023-01-01T00:00:00.000Z',
      }

      const result = PhotoSchema.safeParse(photoWithNulls)
      // Width should be positive number or undefined, not null
      expect(result.success).toBe(false)
    })

    it('should validate date formats', () => {
      const photoWithInvalidDate = {
        id: 1,
        filename: 'test.jpg',
        file_path: '/path/to/test.jpg',
        file_size: 1024000,
        mime_type: 'image/jpeg',
        created_at: 'invalid-date',
        updated_at: '2023-01-01T00:00:00.000Z',
      }

      const result = PhotoSchema.safeParse(photoWithInvalidDate)
      expect(result.success).toBe(false)
    })

    it('should validate file path lengths', () => {
      const photoWithLongPath = {
        id: 1,
        filename: 'test.jpg',
        file_path: 'x'.repeat(501), // Too long
        file_size: 1024000,
        mime_type: 'image/jpeg',
        created_at: '2023-01-01T00:00:00.000Z',
        updated_at: '2023-01-01T00:00:00.000Z',
      }

      const result = PhotoSchema.safeParse(photoWithLongPath)
      expect(result.success).toBe(false)
    })
  })
})
