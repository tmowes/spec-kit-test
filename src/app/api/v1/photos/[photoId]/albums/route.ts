/**
 * POST /api/v1/photos/[photoId]/albums
 *
 * Add photo to album endpoint.
 * Adds a photo to one or more albums.
 */

import { json } from '@tanstack/start'
import { getDatabase } from '../../../../../lib/database/connection'
import { getPhotoAlbumService } from '../../../../../lib/services/PhotoAlbumService'

export async function POST({
  params,
  request,
}: {
  params: { photoId: string }
  request: Request
}) {
  try {
    const photoId = Number.parseInt(params.photoId, 10)

    // Validate photo ID
    if (Number.isNaN(photoId) || photoId <= 0) {
      return json({ error: 'Invalid photo ID' }, { status: 400 })
    }

    const body = await request.json()

    // Validate request body
    if (!body || typeof body !== 'object') {
      return json({ error: 'Invalid request body' }, { status: 400 })
    }

    // Support both single album and multiple albums
    let albumIds: number[]
    if (typeof body.albumId === 'number') {
      albumIds = [body.albumId]
    } else if (Array.isArray(body.albumIds)) {
      albumIds = body.albumIds
    } else {
      return json(
        { error: 'albumId (number) or albumIds (number[]) is required' },
        { status: 400 },
      )
    }

    // Validate album IDs
    if (albumIds.length === 0) {
      return json({ error: 'At least one album ID is required' }, { status: 400 })
    }

    for (const albumId of albumIds) {
      if (!Number.isInteger(albumId) || albumId <= 0) {
        return json({ error: 'All album IDs must be positive integers' }, { status: 400 })
      }
    }

    // Add photo to albums
    const photoAlbumService = getPhotoAlbumService(getDatabase())
    const results: Array<{
      albumId: number
      success: boolean
      error?: string
    }> = []

    for (const albumId of albumIds) {
      try {
        photoAlbumService.addPhotoToAlbum({ photoId, albumId })
        results.push({
          albumId,
          success: true,
        })
      } catch (error) {
        results.push({
          albumId,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        })
      }
    }

    // Check if any additions were successful
    const successfulAdditions = results.filter((r) => r.success)
    const failedAdditions = results.filter((r) => !r.success)

    if (successfulAdditions.length === 0) {
      return json(
        {
          error: 'Photo could not be added to any albums',
          results,
        },
        { status: 400 },
      )
    }

    return json(
      {
        message: `Photo added to ${successfulAdditions.length} of ${results.length} albums`,
        results,
        added: successfulAdditions.length,
        failed: failedAdditions.length,
      },
      { status: 201 },
    )
  } catch (error) {
    return json({ error: 'Internal server error' }, { status: 500 })
  }
}
