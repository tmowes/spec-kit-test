/**
 * GET /api/v1/photos
 *
 * Photos listing endpoint.
 * Handles photo retrieval with filtering, sorting, and pagination.
 */

import { json } from '@tanstack/start'
import { getDatabase } from '../../../lib/database/connection'
import { getPhotoService } from '../../../lib/services/PhotoService'

export function GET({ request }: { request: Request }) {
  try {
    const url = new URL(request.url)
    const albumId = url.searchParams.get('albumId')
    const sortBy = url.searchParams.get('sortBy') as
      | 'filename'
      | 'created_at'
      | 'taken_at'
      | 'file_size'
      | null
    const sortOrder = url.searchParams.get('sortOrder') as 'asc' | 'desc' | null
    const limit = url.searchParams.get('limit')
    const offset = url.searchParams.get('offset')

    // Parse numeric parameters
    const parsedAlbumId = albumId ? Number.parseInt(albumId, 10) : undefined
    const parsedLimit = limit ? Number.parseInt(limit, 10) : undefined
    const parsedOffset = offset ? Number.parseInt(offset, 10) : undefined

    // Validate numeric parameters
    if (albumId && parsedAlbumId && (Number.isNaN(parsedAlbumId) || parsedAlbumId <= 0)) {
      return json({ error: 'Invalid album ID' }, { status: 400 })
    }

    if (limit && parsedLimit && (Number.isNaN(parsedLimit) || parsedLimit <= 0)) {
      return json({ error: 'Invalid limit parameter' }, { status: 400 })
    }

    if (
      offset &&
      parsedOffset !== undefined &&
      (Number.isNaN(parsedOffset) || parsedOffset < 0)
    ) {
      return json({ error: 'Invalid offset parameter' }, { status: 400 })
    }

    // Get photos
    const photoService = getPhotoService(getDatabase())
    const photos = photoService.getAll({
      albumId: parsedAlbumId,
      sortBy: sortBy || 'created_at',
      sortOrder: sortOrder || 'desc',
      limit: parsedLimit,
      offset: parsedOffset,
    })

    return json(photos, { status: 200 })
  } catch (error) {
    return json({ error: 'Internal server error' }, { status: 500 })
  }
}
