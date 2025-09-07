/**
 * POST /api/v1/albums/reorder
 *
 * Album reordering endpoint.
 * Handles updating sort order of multiple albums.
 */

import { json } from '@tanstack/start'
import { getDatabase } from '../../../../lib/database/connection'
import { getAlbumService } from '../../../../lib/services/AlbumService'

export async function POST({ request }: { request: Request }) {
  try {
    const body = await request.json()

    // Validate required fields
    if (!Array.isArray(body.albumIds)) {
      return json({ error: 'albumIds array is required' }, { status: 400 })
    }

    // Validate album IDs
    const albumIds = body.albumIds as unknown[]
    const validatedIds: number[] = []

    for (const id of albumIds) {
      if (typeof id !== 'number' || id <= 0 || !Number.isInteger(id)) {
        return json({ error: 'All album IDs must be positive integers' }, { status: 400 })
      }
      validatedIds.push(id)
    }

    // Reorder albums
    const albumService = getAlbumService(getDatabase())
    albumService.reorder(validatedIds)

    return json({ success: true, reorderedCount: validatedIds.length }, { status: 200 })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'

    // Handle specific errors
    if (errorMessage.includes('do not exist')) {
      return json({ error: errorMessage }, { status: 404 })
    }

    return json({ error: 'Internal server error' }, { status: 500 })
  }
}
