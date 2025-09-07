/**
 * Album Model
 *
 * Represents a photo album/collection organized by user.
 * Provides CRUD operations and validation for album data.
 */

export type Album = {
  id: number
  name: string
  description?: string | null
  created_at: string // ISO timestamp
  sort_order: number
  cover_photo_id?: number | null
}

export type AlbumCreateData = {
  name: string
  description?: string
  sort_order?: number
  cover_photo_id?: number
}

export type AlbumUpdateData = {
  name?: string
  description?: string
  sort_order?: number
  cover_photo_id?: number
}

export type AlbumWithPhotoCount = Album & {
  photo_count: number
}

/**
 * Album validation rules
 */
export function validateAlbumName(name: string): string[] {
  const errors: string[] = []

  if (!name || name.trim().length === 0) {
    errors.push('Album name is required')
  }

  if (name.length > 100) {
    errors.push('Album name must be 100 characters or less')
  }

  if (name.trim().length < 1) {
    errors.push('Album name must contain at least 1 non-whitespace character')
  }

  return errors
}

export function validateAlbumDescription(description: string | undefined): string[] {
  const errors: string[] = []

  if (description && description.length > 500) {
    errors.push('Album description must be 500 characters or less')
  }

  return errors
}

export function validateAlbumSortOrder(sortOrder: number): string[] {
  const errors: string[] = []

  if (sortOrder < 0) {
    errors.push('Sort order must be a positive integer')
  }

  if (!Number.isInteger(sortOrder)) {
    errors.push('Sort order must be an integer')
  }

  return errors
}

export function validateAlbumCreateData(data: AlbumCreateData): string[] {
  const errors: string[] = []

  errors.push(...validateAlbumName(data.name))

  if (data.description) {
    errors.push(...validateAlbumDescription(data.description))
  }

  if (data.sort_order !== undefined) {
    errors.push(...validateAlbumSortOrder(data.sort_order))
  }

  if (data.cover_photo_id !== undefined && data.cover_photo_id <= 0) {
    errors.push('Cover photo ID must be a positive integer')
  }

  return errors
}

export function validateAlbumUpdateData(data: AlbumUpdateData): string[] {
  const errors: string[] = []

  if (data.name !== undefined) {
    errors.push(...validateAlbumName(data.name))
  }

  if (data.description !== undefined) {
    errors.push(...validateAlbumDescription(data.description))
  }

  if (data.sort_order !== undefined) {
    errors.push(...validateAlbumSortOrder(data.sort_order))
  }

  if (
    data.cover_photo_id !== undefined &&
    data.cover_photo_id !== null &&
    data.cover_photo_id <= 0
  ) {
    errors.push('Cover photo ID must be a positive integer')
  }

  return errors
}

/**
 * Album business rules and constants
 */
export const AlbumConstants = {
  DEFAULT_ALBUM_ID: 1,
  DEFAULT_ALBUM_NAME: 'Unsorted',
  MAX_NAME_LENGTH: 100,
  MAX_DESCRIPTION_LENGTH: 500,
  DEFAULT_SORT_ORDER_INCREMENT: 1000,
} as const

/**
 * Album state transitions
 */
export const AlbumState = {
  ACTIVE: 'active',
  ARCHIVED: 'archived',
  DELETED: 'deleted',
} as const

export type AlbumStateType = (typeof AlbumState)[keyof typeof AlbumState]

/**
 * Album utilities
 */

/**
 * Calculate next sort order value
 */
export function calculateNextSortOrder(existingSortOrders: number[]): number {
  if (existingSortOrders.length === 0) {
    return AlbumConstants.DEFAULT_SORT_ORDER_INCREMENT
  }

  const maxSortOrder = Math.max(...existingSortOrders)
  return maxSortOrder + AlbumConstants.DEFAULT_SORT_ORDER_INCREMENT
}

/**
 * Normalize album name for uniqueness checks
 */
export function normalizeAlbumName(name: string): string {
  return name.trim().toLowerCase()
}

/**
 * Check if album is the default "Unsorted" album
 */
export function isDefaultAlbum(album: Album): boolean {
  return album.id === AlbumConstants.DEFAULT_ALBUM_ID
}

/**
 * Create album display name with photo count
 */
export function createAlbumDisplayName(album: AlbumWithPhotoCount): string {
  const count = album.photo_count === 1 ? '1 photo' : `${album.photo_count} photos`
  return `${album.name} (${count})`
}

/**
 * Generate album slug for URLs
 */
export function generateAlbumSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove non-alphanumeric except spaces and hyphens
    .replace(/[\s_-]+/g, '-') // Replace spaces and underscores with hyphens
    .replace(/^-+|-+$/g, '') // Remove leading/trailing hyphens
}

/**
 * Type guards
 */
export function isAlbum(obj: unknown): obj is Album {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'id' in obj &&
    'name' in obj &&
    'created_at' in obj &&
    'sort_order' in obj &&
    typeof (obj as Album).id === 'number' &&
    typeof (obj as Album).name === 'string' &&
    typeof (obj as Album).created_at === 'string' &&
    typeof (obj as Album).sort_order === 'number'
  )
}

export function isAlbumWithPhotoCount(obj: unknown): obj is AlbumWithPhotoCount {
  return (
    isAlbum(obj) &&
    'photo_count' in obj &&
    typeof (obj as AlbumWithPhotoCount).photo_count === 'number'
  )
}
