/**
 * POST /api/v1/photos/reorder
 *
 * Photo reordering endpoint.
 * Updates the position of photos within a specific album.
 */

import { json } from '@tanstack/start'
import { getDatabase } from '../../../../lib/database/connection'
import { getPhotoAlbumService } from '../../../../lib/services/PhotoAlbumService'

export async function POST({ request }: { request: Request }) {
  try {
    const body = await request.json()

    // Validate request body
    if (!body || typeof body !== 'object') {
      return json({ error: 'Invalid request body' }, { status: 400 })
    }

    const { albumId, photoIds } = body

    // Validate album ID
    if (!Number.isInteger(albumId) || albumId <= 0) {
      return json({ error: 'albumId must be a positive integer' }, { status: 400 })
    }

    // Validate photo IDs array
    if (!Array.isArray(photoIds)) {
      return json({ error: 'photoIds must be an array' }, { status: 400 })
    }

    if (photoIds.length === 0) {
      return json({ error: 'photoIds array cannot be empty' }, { status: 400 })
    }

    // Validate each photo ID
    for (const photoId of photoIds) {
      if (!Number.isInteger(photoId) || photoId <= 0) {
        return json({ error: 'All photo IDs must be positive integers' }, { status: 400 })
      }
    }

    // Check for duplicate photo IDs
    const uniqueIds = new Set(photoIds)
    if (uniqueIds.size !== photoIds.length) {
      return json({ error: 'Duplicate photo IDs are not allowed' }, { status: 400 })
    }

    // Reorder photos in album
    const photoAlbumService = getPhotoAlbumService(getDatabase())

    try {
      photoAlbumService.reorderPhotosInAlbum({ albumId, photoIds })

      return json(
        {
          message: 'Photos reordered successfully',
          albumId,
          photoIds,
        },
        { status: 200 },
      )
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('not found') || error.message.includes('does not exist')) {
          return json({ error: 'Album not found or some photos not in album' }, { status: 404 })
        }

        return json({ error: error.message }, { status: 400 })
      }

      throw error
    }
  } catch (error) {
    return json({ error: 'Internal server error' }, { status: 500 })
  }
}
