/**
 * API Validation Schemas
 *
 * Zod schemas for validating API requests and responses
 */

import { z } from 'zod'

// Base schemas
export const IdSchema = z.number().int().positive()
export const TimestampSchema = z.string().datetime().or(z.date())
export const FilePathSchema = z.string().min(1).max(500)
export const FilenameSchema = z.string().min(1).max(255)

// Photo schemas
export const PhotoSchema = z.object({
  id: IdSchema,
  filename: FilenameSchema,
  file_path: FilePathSchema,
  file_size: z.number().int().min(0),
  mime_type: z.string().min(1).max(100),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  taken_at: TimestampSchema.optional(),
  created_at: TimestampSchema,
  updated_at: TimestampSchema,
  thumbnail_path: FilePathSchema.optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const CreatePhotoRequestSchema = z.object({
  filename: FilenameSchema,
  file_path: FilePathSchema,
  file_size: z.number().int().min(0),
  mime_type: z.string().min(1).max(100),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  taken_at: TimestampSchema.optional(),
  thumbnail_path: FilePathSchema.optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const UpdatePhotoRequestSchema = CreatePhotoRequestSchema.partial()

// Album schemas
export const AlbumSchema = z.object({
  id: IdSchema,
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  cover_photo_id: IdSchema.optional(),
  created_at: TimestampSchema,
  updated_at: TimestampSchema,
  photo_count: z.number().int().min(0).optional(),
})

export const CreateAlbumRequestSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  cover_photo_id: IdSchema.optional(),
})

export const UpdateAlbumRequestSchema = CreateAlbumRequestSchema.partial()

// PhotoAlbum schemas
export const PhotoAlbumSchema = z.object({
  photo_id: IdSchema,
  album_id: IdSchema,
  order_index: z.number().int().min(0),
  added_at: TimestampSchema,
})

export const AddPhotoToAlbumRequestSchema = z.object({
  photo_id: IdSchema,
  order_index: z.number().int().min(0).optional(),
})

export const RemovePhotoFromAlbumRequestSchema = z.object({
  photo_id: IdSchema,
})

// Reordering schemas
export const ReorderPhotosRequestSchema = z.object({
  photo_orders: z.array(z.object({
    photo_id: IdSchema,
    order_index: z.number().int().min(0),
  })).min(1),
})

export const ReorderAlbumsRequestSchema = z.object({
  album_orders: z.array(z.object({
    album_id: IdSchema,
    order_index: z.number().int().min(0),
  })).min(1),
})

// Import schemas
export const ImportPhotosRequestSchema = z.object({
  directory_path: z.string().min(1).max(500),
  recursive: z.boolean().optional(),
  move_files: z.boolean().optional(),
  create_album: z.boolean().optional(),
  album_name: z.string().min(1).max(255).optional(),
})

// File upload schemas
export const FileUploadSchema = z.object({
  file: z.instanceof(File),
  filename: FilenameSchema.optional(),
  album_id: IdSchema.optional(),
})

// Query parameter schemas
export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['created_at', 'updated_at', 'filename', 'file_size', 'taken_at']).optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
})

export const PhotosQuerySchema = PaginationQuerySchema.extend({
  album_id: z.coerce.number().int().positive().optional(),
  search: z.string().max(255).optional(),
  mime_type: z.string().max(100).optional(),
  date_from: TimestampSchema.optional(),
  date_to: TimestampSchema.optional(),
})

export const AlbumsQuerySchema = PaginationQuerySchema.extend({
  search: z.string().max(255).optional(),
})

// Path parameter schemas
export const PhotoIdParamSchema = z.object({
  photoId: z.coerce.number().int().positive(),
})

export const AlbumIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export const PhotoAlbumParamSchema = z.object({
  photoId: z.coerce.number().int().positive(),
  albumId: z.coerce.number().int().positive(),
})

// Response schemas
export const PhotoResponseSchema = PhotoSchema
export const PhotosResponseSchema = z.object({
  photos: z.array(PhotoSchema),
  pagination: z.object({
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    total: z.number().int().min(0),
    totalPages: z.number().int().min(0),
  }),
})

export const AlbumResponseSchema = AlbumSchema
export const AlbumsResponseSchema = z.object({
  albums: z.array(AlbumSchema),
  pagination: z.object({
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    total: z.number().int().min(0),
    totalPages: z.number().int().min(0),
  }),
})

export const ImportResultResponseSchema = z.object({
  imported: z.number().int().min(0),
  skipped: z.number().int().min(0),
  errors: z.number().int().min(0),
  album_id: IdSchema.optional(),
  photos: z.array(PhotoSchema).optional(),
})

// Error response schema
export const ErrorResponseSchema = z.object({
  error: z.object({
    message: z.string(),
    code: z.string(),
    statusCode: z.number().int(),
    details: z.unknown().optional(),
  }),
  success: z.literal(false),
})

// Success response schema factory
export function createSuccessResponseSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    data: dataSchema,
    success: z.literal(true),
  })
}

// Type exports
export type Photo = z.infer<typeof PhotoSchema>
export type CreatePhotoRequest = z.infer<typeof CreatePhotoRequestSchema>
export type UpdatePhotoRequest = z.infer<typeof UpdatePhotoRequestSchema>
export type Album = z.infer<typeof AlbumSchema>
export type CreateAlbumRequest = z.infer<typeof CreateAlbumRequestSchema>
export type UpdateAlbumRequest = z.infer<typeof UpdateAlbumRequestSchema>
export type PhotoAlbum = z.infer<typeof PhotoAlbumSchema>
export type AddPhotoToAlbumRequest = z.infer<typeof AddPhotoToAlbumRequestSchema>
export type RemovePhotoFromAlbumRequest = z.infer<typeof RemovePhotoFromAlbumRequestSchema>
export type ReorderPhotosRequest = z.infer<typeof ReorderPhotosRequestSchema>
export type ReorderAlbumsRequest = z.infer<typeof ReorderAlbumsRequestSchema>
export type ImportPhotosRequest = z.infer<typeof ImportPhotosRequestSchema>
export type FileUpload = z.infer<typeof FileUploadSchema>
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>
export type PhotosQuery = z.infer<typeof PhotosQuerySchema>
export type AlbumsQuery = z.infer<typeof AlbumsQuerySchema>
export type PhotoIdParam = z.infer<typeof PhotoIdParamSchema>
export type AlbumIdParam = z.infer<typeof AlbumIdParamSchema>
export type PhotoAlbumParam = z.infer<typeof PhotoAlbumParamSchema>
export type PhotosResponse = z.infer<typeof PhotosResponseSchema>
export type AlbumsResponse = z.infer<typeof AlbumsResponseSchema>
export type ImportResultResponse = z.infer<typeof ImportResultResponseSchema>
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>
