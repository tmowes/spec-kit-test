/**
 * GET /api/v1/photos/album/[albumId]
 *
 * Photos by album endpoint.
 * Retrieves all photos in a specific album with sorting options.
 */

import { json } from '@tanstack/start'
import { getDatabase } from '../../../../../lib/database/connection'
import { getPhotoService } from '../../../../../lib/services/PhotoService'

export function GET({ params, request }: { params: { albumId: string }; request: Request }) {
  try {
    const albumId = Number.parseInt(params.albumId, 10)

    // Validate album ID
    if (Number.isNaN(albumId) || albumId <= 0) {
      return json({ error: 'Invalid album ID' }, { status: 400 })
    }

    const url = new URL(request.url)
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
    const parsedLimit = limit ? Number.parseInt(limit, 10) : undefined
    const parsedOffset = offset ? Number.parseInt(offset, 10) : undefined

    // Validate numeric parameters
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

    // Get photos in album
    const photoService = getPhotoService(getDatabase())
    const photos = photoService.getAll({
      albumId,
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
