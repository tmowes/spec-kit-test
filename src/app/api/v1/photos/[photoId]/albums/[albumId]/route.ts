/**
 * DELETE /api/v1/photos/[photoId]/albums/[albumId]
 *
 * Remove photo from album endpoint.
 * Removes a specific photo from a specific album.
 */

import { json } from '@tanstack/start'
import { getDatabase } from '../../../../../../lib/database/connection'
import { getPhotoAlbumService } from '../../../../../../lib/services/PhotoAlbumService'

export function DELETE({ params }: { params: { photoId: string; albumId: string } }) {
  try {
    const photoId = Number.parseInt(params.photoId, 10)
    const albumId = Number.parseInt(params.albumId, 10)

    // Validate parameters
    if (Number.isNaN(photoId) || photoId <= 0) {
      return json({ error: 'Invalid photo ID' }, { status: 400 })
    }

    if (Number.isNaN(albumId) || albumId <= 0) {
      return json({ error: 'Invalid album ID' }, { status: 400 })
    }

    // Remove photo from album
    const photoAlbumService = getPhotoAlbumService(getDatabase())

    try {
      const removed = photoAlbumService.removePhotoFromAlbum(photoId, albumId)

      if (!removed) {
        return json({ error: 'Photo not found in album' }, { status: 404 })
      }

      return json(
        {
          message: 'Photo removed from album successfully',
          photoId,
          albumId,
        },
        { status: 200 },
      )
    } catch (error) {
      if (error instanceof Error) {
        return json({ error: error.message }, { status: 400 })
      }

      throw error
    }
  } catch (error) {
    return json({ error: 'Internal server error' }, { status: 500 })
  }
}
