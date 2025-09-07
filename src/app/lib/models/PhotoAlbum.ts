/**
 * PhotoAlbum Association Model
 *
 * Represents many-to-many relationship between Photos and Albums.
 * Provides validation and utilities for photo-album associations.
 */

export type PhotoAlbum = {
  id: number
  photo_id: number
  album_id: number
  added_at: string // ISO timestamp
  position: number
}

export type PhotoAlbumCreateData = {
  photo_id: number
  album_id: number
  position?: number
}

export type PhotoAlbumUpdateData = {
  position?: number
}

export type PhotoAlbumWithDetails = PhotoAlbum & {
  photo_filename?: string
  album_name?: string
}

/**
 * PhotoAlbum validation rules
 */
export function validatePhotoAlbumPhotoId(photoId: number): string[] {
  const errors: string[] = []

  if (!Number.isInteger(photoId)) {
    errors.push('Photo ID must be an integer')
  }

  if (photoId <= 0) {
    errors.push('Photo ID must be a positive integer')
  }

  return errors
}

export function validatePhotoAlbumAlbumId(albumId: number): string[] {
  const errors: string[] = []

  if (!Number.isInteger(albumId)) {
    errors.push('Album ID must be an integer')
  }

  if (albumId <= 0) {
    errors.push('Album ID must be a positive integer')
  }

  return errors
}

export function validatePhotoAlbumPosition(position: number): string[] {
  const errors: string[] = []

  if (!Number.isInteger(position)) {
    errors.push('Position must be an integer')
  }

  if (position < 0) {
    errors.push('Position must be zero or positive')
  }

  return errors
}

export function validatePhotoAlbumCreateData(data: PhotoAlbumCreateData): string[] {
  const errors: string[] = []

  errors.push(...validatePhotoAlbumPhotoId(data.photo_id))
  errors.push(...validatePhotoAlbumAlbumId(data.album_id))

  if (data.position !== undefined) {
    errors.push(...validatePhotoAlbumPosition(data.position))
  }

  return errors
}

export function validatePhotoAlbumUpdateData(data: PhotoAlbumUpdateData): string[] {
  const errors: string[] = []

  if (data.position !== undefined) {
    errors.push(...validatePhotoAlbumPosition(data.position))
  }

  return errors
}

/**
 * PhotoAlbum business rules and constants
 */
export const PhotoAlbumConstants = {
  DEFAULT_POSITION_INCREMENT: 1000,
  MAX_PHOTOS_PER_ALBUM: 10_000,
  MAX_ALBUMS_PER_PHOTO: 100,
} as const

/**
 * PhotoAlbum utilities
 */

/**
 * Calculate next position value within an album
 */
export function calculateNextPosition(existingPositions: number[]): number {
  if (existingPositions.length === 0) {
    return PhotoAlbumConstants.DEFAULT_POSITION_INCREMENT
  }

  const maxPosition = Math.max(...existingPositions)
  return maxPosition + PhotoAlbumConstants.DEFAULT_POSITION_INCREMENT
}

/**
 * Reorder positions to be sequential starting from given value
 */
export function normalizePositions(
  associations: PhotoAlbum[],
  startPosition = PhotoAlbumConstants.DEFAULT_POSITION_INCREMENT,
): PhotoAlbum[] {
  return associations
    .sort((a, b) => a.position - b.position)
    .map((association, index) => ({
      ...association,
      position: startPosition + index * PhotoAlbumConstants.DEFAULT_POSITION_INCREMENT,
    }))
}

/**
 * Create position updates for reordering
 */
export function createReorderUpdates(
  photoIds: number[],
  albumId: number,
  startPosition = PhotoAlbumConstants.DEFAULT_POSITION_INCREMENT,
): Array<{ photo_id: number; album_id: number; position: number }> {
  return photoIds.map((photoId, index) => ({
    photo_id: photoId,
    album_id: albumId,
    position: startPosition + index * PhotoAlbumConstants.DEFAULT_POSITION_INCREMENT,
  }))
}

/**
 * Check if two associations represent the same photo-album relationship
 */
export function isSameAssociation(a: PhotoAlbum, b: PhotoAlbum): boolean {
  return a.photo_id === b.photo_id && a.album_id === b.album_id
}

/**
 * Find association by photo and album IDs
 */
export function findAssociation(
  associations: PhotoAlbum[],
  photoId: number,
  albumId: number,
): PhotoAlbum | undefined {
  return associations.find((assoc) => assoc.photo_id === photoId && assoc.album_id === albumId)
}

/**
 * Group associations by album ID
 */
export function groupByAlbum(associations: PhotoAlbum[]): Record<number, PhotoAlbum[]> {
  return associations.reduce(
    (groups, association) => {
      const albumId = association.album_id
      if (!groups[albumId]) {
        groups[albumId] = []
      }
      groups[albumId].push(association)
      return groups
    },
    {} as Record<number, PhotoAlbum[]>,
  )
}

/**
 * Group associations by photo ID
 */
export function groupByPhoto(associations: PhotoAlbum[]): Record<number, PhotoAlbum[]> {
  return associations.reduce(
    (groups, association) => {
      const photoId = association.photo_id
      if (!groups[photoId]) {
        groups[photoId] = []
      }
      groups[photoId].push(association)
      return groups
    },
    {} as Record<number, PhotoAlbum[]>,
  )
}

/**
 * Sort associations by position within album
 */
export function sortByPosition(associations: PhotoAlbum[]): PhotoAlbum[] {
  return [...associations].sort((a, b) => a.position - b.position)
}

/**
 * Sort associations by added date (most recent first)
 */
export function sortByAddedDate(associations: PhotoAlbum[]): PhotoAlbum[] {
  return [...associations].sort(
    (a, b) => new Date(b.added_at).getTime() - new Date(a.added_at).getTime(),
  )
}

/**
 * Get photo IDs in order for an album
 */
export function getOrderedPhotoIds(associations: PhotoAlbum[]): number[] {
  return sortByPosition(associations).map((assoc) => assoc.photo_id)
}

/**
 * Get album IDs for a photo (sorted by position)
 */
export function getPhotoAlbumIds(associations: PhotoAlbum[]): number[] {
  return sortByPosition(associations).map((assoc) => assoc.album_id)
}

/**
 * Check if position needs to be updated for proper ordering
 */
export function needsPositionUpdate(associations: PhotoAlbum[]): boolean {
  const sortedAssociations = sortByPosition(associations)

  for (let i = 1; i < sortedAssociations.length; i++) {
    if (sortedAssociations[i].position <= sortedAssociations[i - 1].position) {
      return true
    }
  }

  return false
}

/**
 * Create batch update for position normalization
 */
export function createPositionNormalizationUpdates(
  associations: PhotoAlbum[],
): Array<{ id: number; position: number }> {
  const normalized = normalizePositions(associations)

  return normalized.map((assoc, index) => ({
    id: assoc.id,
    position:
      PhotoAlbumConstants.DEFAULT_POSITION_INCREMENT +
      index * PhotoAlbumConstants.DEFAULT_POSITION_INCREMENT,
  }))
}

/**
 * Validate photo-album association limits
 */
export function validateAssociationLimits(
  photoId: number,
  albumId: number,
  existingAssociations: PhotoAlbum[],
): string[] {
  const errors: string[] = []

  // Check photos per album limit
  const photosInAlbum = existingAssociations.filter(
    (assoc) => assoc.album_id === albumId,
  ).length

  if (photosInAlbum >= PhotoAlbumConstants.MAX_PHOTOS_PER_ALBUM) {
    errors.push(
      `Album cannot contain more than ${PhotoAlbumConstants.MAX_PHOTOS_PER_ALBUM} photos`,
    )
  }

  // Check albums per photo limit
  const albumsForPhoto = existingAssociations.filter(
    (assoc) => assoc.photo_id === photoId,
  ).length

  if (albumsForPhoto >= PhotoAlbumConstants.MAX_ALBUMS_PER_PHOTO) {
    errors.push(
      `Photo cannot be in more than ${PhotoAlbumConstants.MAX_ALBUMS_PER_PHOTO} albums`,
    )
  }

  return errors
}

/**
 * Type guards
 */
export function isPhotoAlbum(obj: unknown): obj is PhotoAlbum {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'id' in obj &&
    'photo_id' in obj &&
    'album_id' in obj &&
    'added_at' in obj &&
    'position' in obj &&
    typeof (obj as PhotoAlbum).id === 'number' &&
    typeof (obj as PhotoAlbum).photo_id === 'number' &&
    typeof (obj as PhotoAlbum).album_id === 'number' &&
    typeof (obj as PhotoAlbum).added_at === 'string' &&
    typeof (obj as PhotoAlbum).position === 'number'
  )
}

export function isPhotoAlbumWithDetails(obj: unknown): obj is PhotoAlbumWithDetails {
  return isPhotoAlbum(obj) && ('photo_filename' in obj || 'album_name' in obj)
}
