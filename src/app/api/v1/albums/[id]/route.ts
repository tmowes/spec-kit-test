/**
 * PUT /api/v1/albums/[id]
 * DELETE /api/v1/albums/[id]
 *
 * Individual album endpoints for update and deletion.
 * Handles album modification with validation and error handling.
 */

import { json } from '@tanstack/start'
import { getDatabase } from '../../../../lib/database/connection'
import { getAlbumService } from '../../../../lib/services/AlbumService'

export async function PUT({ request, params }: { request: Request; params: { id: string } }) {
  try {
    const albumId = Number.parseInt(params.id, 10)

    if (Number.isNaN(albumId) || albumId <= 0) {
      return json({ error: 'Invalid album ID' }, { status: 400 })
    }

    const body = await request.json()

    // Update album
    const albumService = getAlbumService(getDatabase())
    const album = albumService.update(albumId, {
      name: body.name,
      description: body.description,
      coverPhotoId: body.coverPhotoId,
    })

    if (!album) {
      return json({ error: 'Album not found' }, { status: 404 })
    }

    return json(album, { status: 200 })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'

    // Handle specific errors
    if (errorMessage.includes('already exists')) {
      return json({ error: errorMessage }, { status: 409 })
    }

    if (errorMessage.includes('cannot exceed') || errorMessage.includes('cannot be empty')) {
      return json({ error: errorMessage }, { status: 400 })
    }

    return json({ error: 'Internal server error' }, { status: 500 })
  }
}

export function DELETE({ params }: { params: { id: string } }) {
  try {
    const albumId = Number.parseInt(params.id, 10)

    if (Number.isNaN(albumId) || albumId <= 0) {
      return json({ error: 'Invalid album ID' }, { status: 400 })
    }

    // Delete album
    const albumService = getAlbumService(getDatabase())
    const deleted = albumService.delete(albumId)

    if (!deleted) {
      return json({ error: 'Album not found' }, { status: 404 })
    }

    return json({ success: true }, { status: 200 })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'

    // Handle specific errors
    if (errorMessage.includes('Cannot delete the default')) {
      return json({ error: errorMessage }, { status: 403 })
    }

    return json({ error: 'Internal server error' }, { status: 500 })
  }
}
