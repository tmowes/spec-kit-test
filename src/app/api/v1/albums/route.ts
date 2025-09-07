/**
 * POST /api/v1/albums
 * GET /api/v1/albums
 *
 * Album endpoints for creation and listing.
 * Handles album operations with validation and error handling.
 */

import { json } from '@tanstack/start'
import { getDatabase } from '../../../lib/database/connection'
import { getAlbumService } from '../../../lib/services/AlbumService'

export async function POST({ request }: { request: Request }) {
  try {
    const body = await request.json()

    // Validate required fields
    if (!body.name || typeof body.name !== 'string') {
      return json({ error: 'Album name is required' }, { status: 400 })
    }

    // Create album
    const albumService = getAlbumService(getDatabase())
    const album = albumService.create({
      name: body.name,
      description: body.description,
    })

    return json(album, { status: 201 })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'

    // Handle specific errors
    if (errorMessage.includes('already exists')) {
      return json({ error: errorMessage }, { status: 409 })
    }

    if (errorMessage.includes('cannot exceed') || errorMessage.includes('is required')) {
      return json({ error: errorMessage }, { status: 400 })
    }

    return json({ error: 'Internal server error' }, { status: 500 })
  }
}

export function GET({ request }: { request: Request }) {
  try {
    const url = new URL(request.url)
    const sortBy = url.searchParams.get('sortBy') as 'name' | 'created_at' | 'sort_order' | null
    const sortOrder = url.searchParams.get('sortOrder') as 'asc' | 'desc' | null

    // Get all albums
    const albumService = getAlbumService(getDatabase())
    const albums = albumService.getAll({
      sortBy: sortBy || 'sort_order',
      sortOrder: sortOrder || 'asc',
    })

    return json(albums, { status: 200 })
  } catch (error) {
    return json({ error: 'Internal server error' }, { status: 500 })
  }
}
