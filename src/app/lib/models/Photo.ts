/**
 * Photo Model
 *
 * Represents individual photo files with metadata.
 * Provides validation and utilities for photo data.
 */

export type Photo = {
  id: number
  file_path: string
  filename: string
  created_at: string // ISO timestamp
  file_size: number
  thumbnail_path?: string | null
  width?: number | null
  height?: number | null
  taken_at?: string | null // ISO timestamp
  camera_make?: string | null
  camera_model?: string | null
}

export type PhotoCreateData = {
  file_path: string
  filename: string
  file_size: number
  width?: number
  height?: number
  taken_at?: Date | string
  camera_make?: string
  camera_model?: string
}

export type PhotoUpdateData = {
  taken_at?: Date | string | null
  camera_make?: string | null
  camera_model?: string | null
}

export type PhotoMetadata = {
  width: number
  height: number
  taken_at?: Date
  camera_make?: string
  camera_model?: string
}

/**
 * Photo validation rules
 */
export function validatePhotoFilePath(filePath: string): string[] {
  const errors: string[] = []

  if (!filePath || filePath.trim().length === 0) {
    errors.push('File path is required')
  }

  if (filePath.length > 1000) {
    errors.push('File path must be 1000 characters or less')
  }

  return errors
}

export function validatePhotoFilename(filename: string): string[] {
  const errors: string[] = []

  if (!filename || filename.trim().length === 0) {
    errors.push('Filename is required')
  }

  if (filename.length > 255) {
    errors.push('Filename must be 255 characters or less')
  }

  const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.tiff']
  const hasValidExtension = validExtensions.some((ext) => filename.toLowerCase().endsWith(ext))

  if (!hasValidExtension) {
    errors.push(`Filename must have a valid image extension: ${validExtensions.join(', ')}`)
  }

  return errors
}

export function validatePhotoFileSize(fileSize: number): string[] {
  const errors: string[] = []

  if (fileSize <= 0) {
    errors.push('File size must be a positive number')
  }

  if (!Number.isInteger(fileSize)) {
    errors.push('File size must be an integer (bytes)')
  }

  // 100MB max file size
  if (fileSize > 100 * 1024 * 1024) {
    errors.push('File size must be 100MB or less')
  }

  return errors
}

export function validatePhotoDimensions(width?: number, height?: number): string[] {
  const errors: string[] = []

  if (width !== undefined) {
    if (width <= 0) {
      errors.push('Width must be a positive number')
    }

    if (!Number.isInteger(width)) {
      errors.push('Width must be an integer (pixels)')
    }

    if (width > 50_000) {
      errors.push('Width must be 50,000 pixels or less')
    }
  }

  if (height !== undefined) {
    if (height <= 0) {
      errors.push('Height must be a positive number')
    }

    if (!Number.isInteger(height)) {
      errors.push('Height must be an integer (pixels)')
    }

    if (height > 50_000) {
      errors.push('Height must be 50,000 pixels or less')
    }
  }

  return errors
}

export function validatePhotoTakenAt(takenAt?: Date | string): string[] {
  const errors: string[] = []

  if (takenAt) {
    const date = typeof takenAt === 'string' ? new Date(takenAt) : takenAt

    if (Number.isNaN(date.getTime())) {
      errors.push('Taken at must be a valid date')
    }

    // Cannot be in the future
    if (date > new Date()) {
      errors.push('Taken at cannot be in the future')
    }

    // Reasonable minimum date (photography invention ~1820s)
    const minimumDate = new Date('1820-01-01')
    if (date < minimumDate) {
      errors.push('Taken at cannot be before 1820')
    }
  }

  return errors
}

export function validatePhotoCameraInfo(make?: string, model?: string): string[] {
  const errors: string[] = []

  if (make && make.length > 100) {
    errors.push('Camera make must be 100 characters or less')
  }

  if (model && model.length > 100) {
    errors.push('Camera model must be 100 characters or less')
  }

  return errors
}

export function validatePhotoCreateData(data: PhotoCreateData): string[] {
  const errors: string[] = []

  errors.push(...validatePhotoFilePath(data.file_path))
  errors.push(...validatePhotoFilename(data.filename))
  errors.push(...validatePhotoFileSize(data.file_size))
  errors.push(...validatePhotoDimensions(data.width, data.height))
  errors.push(...validatePhotoTakenAt(data.taken_at))
  errors.push(...validatePhotoCameraInfo(data.camera_make, data.camera_model))

  return errors
}

export function validatePhotoUpdateData(data: PhotoUpdateData): string[] {
  const errors: string[] = []

  if (data.taken_at !== undefined && data.taken_at !== null) {
    errors.push(...validatePhotoTakenAt(data.taken_at))
  }

  errors.push(
    ...validatePhotoCameraInfo(data.camera_make || undefined, data.camera_model || undefined),
  )

  return errors
}

/**
 * Photo business rules and constants
 */
export const PhotoConstants = {
  MAX_FILE_SIZE: 100 * 1024 * 1024, // 100MB
  MAX_DIMENSION: 50_000, // 50,000 pixels
  MAX_FILENAME_LENGTH: 255,
  MAX_FILEPATH_LENGTH: 1000,
  MAX_CAMERA_INFO_LENGTH: 100,
  SUPPORTED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.tiff'],
  THUMBNAIL_SIZES: [150, 300, 600] as const,
  DEFAULT_THUMBNAIL_SIZE: 300,
} as const

/**
 * Photo state transitions
 */
export const PhotoState = {
  IMPORTED: 'imported',
  PROCESSED: 'processed',
  ORGANIZED: 'organized',
  DELETED: 'deleted',
} as const

export type PhotoStateType = (typeof PhotoState)[keyof typeof PhotoState]

/**
 * Photo utilities
 */

/**
 * Extract file extension from filename
 */
export function getPhotoExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.')
  if (lastDot === -1) {
    return ''
  }
  return filename.substring(lastDot).toLowerCase()
}

/**
 * Check if file extension is supported
 */
export function isSupportedPhotoExtension(extension: string): boolean {
  return (PhotoConstants.SUPPORTED_EXTENSIONS as readonly string[]).includes(
    extension.toLowerCase(),
  )
}

/**
 * Generate thumbnail filename from original filename
 */
export function generateThumbnailFilename(filename: string, size: number): string {
  const ext = getPhotoExtension(filename)
  const nameWithoutExt = filename.substring(0, filename.lastIndexOf('.'))
  return `${nameWithoutExt}_thumb_${size}${ext}`
}

/**
 * Calculate photo aspect ratio
 */
export function calculateAspectRatio(photo: Photo): number | null {
  if (photo.width == null || photo.height == null) {
    return null
  }
  return photo.width / photo.height
}

/**
 * Check if photo is landscape orientation
 */
export function isLandscape(photo: Photo): boolean {
  const ratio = calculateAspectRatio(photo)
  return ratio !== null && ratio > 1
}

/**
 * Check if photo is portrait orientation
 */
export function isPortrait(photo: Photo): boolean {
  const ratio = calculateAspectRatio(photo)
  return ratio !== null && ratio < 1
}

/**
 * Check if photo is square
 */
export function isSquare(photo: Photo): boolean {
  const ratio = calculateAspectRatio(photo)
  return ratio !== null && Math.abs(ratio - 1) < 0.01 // Allow small floating point differences
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }

  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`
}

/**
 * Format photo dimensions for display
 */
export function formatDimensions(photo: Photo): string | null {
  if (photo.width == null || photo.height == null) {
    return null
  }
  return `${photo.width} × ${photo.height}`
}

/**
 * Generate photo display name
 */
export function createPhotoDisplayName(photo: Photo): string {
  const dimensions = formatDimensions(photo)
  const size = formatFileSize(photo.file_size)

  if (dimensions) {
    return `${photo.filename} (${dimensions}, ${size})`
  }
  return `${photo.filename} (${size})`
}

/**
 * Extract photo name without extension
 */
export function getPhotoNameWithoutExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.')
  if (lastDot === -1) {
    return filename
  }
  return filename.substring(0, lastDot)
}

/**
 * Type guards
 */
export function isPhoto(obj: unknown): obj is Photo {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'id' in obj &&
    'file_path' in obj &&
    'filename' in obj &&
    'created_at' in obj &&
    'file_size' in obj &&
    typeof (obj as Photo).id === 'number' &&
    typeof (obj as Photo).file_path === 'string' &&
    typeof (obj as Photo).filename === 'string' &&
    typeof (obj as Photo).created_at === 'string' &&
    typeof (obj as Photo).file_size === 'number'
  )
}
