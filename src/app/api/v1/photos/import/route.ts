/**
 * POST /api/v1/photos/import
 *
 * Photo import endpoint.
 * Imports a single photo or batch of photos from file paths.
 */

import { json } from '@tanstack/start'
import { getDatabase } from '../../../../lib/database/connection'
import type { Photo } from '../../../../lib/models/Photo'
import { getPhotoService } from '../../../../lib/services/PhotoService'

export async function POST({ request }: { request: Request }) {
  try {
    const body = await request.json()

    // Validate request body
    if (!body || typeof body !== 'object') {
      return json({ error: 'Invalid request body' }, { status: 400 })
    }

    // Support both single file and batch import
    let filePaths: string[]
    if (typeof body.filePath === 'string') {
      filePaths = [body.filePath]
    } else if (Array.isArray(body.filePaths)) {
      filePaths = body.filePaths
    } else {
      return json(
        { error: 'filePath (string) or filePaths (string[]) is required' },
        { status: 400 },
      )
    }

    // Validate file paths
    if (filePaths.length === 0) {
      return json({ error: 'At least one file path is required' }, { status: 400 })
    }

    for (const filePath of filePaths) {
      if (!filePath || typeof filePath !== 'string' || filePath.trim() === '') {
        return json({ error: 'All file paths must be non-empty strings' }, { status: 400 })
      }
    }

    // Import photos
    const photoService = getPhotoService(getDatabase())
    const results: Array<{
      filePath: string
      success: boolean
      photo?: Photo
      error?: string
    }> = []

    for (const filePath of filePaths) {
      try {
        const photo = photoService.createFromFile(filePath.trim())
        results.push({
          filePath,
          success: true,
          photo,
        })
      } catch (error) {
        results.push({
          filePath,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        })
      }
    }

    // Check if any imports were successful
    const successfulImports = results.filter((r) => r.success)
    const failedImports = results.filter((r) => !r.success)

    if (successfulImports.length === 0) {
      return json(
        {
          error: 'No photos could be imported',
          results,
        },
        { status: 400 },
      )
    }

    return json(
      {
        message: `Imported ${successfulImports.length} of ${results.length} photos`,
        results,
        imported: successfulImports.length,
        failed: failedImports.length,
      },
      { status: 201 },
    )
  } catch (error) {
    return json({ error: 'Internal server error' }, { status: 500 })
  }
}
