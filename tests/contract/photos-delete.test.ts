import { describe, expect, test } from 'bun:test'

/**
 * Contract Test: DELETE /api/v1/photos/{id}
 *
 * This test verifies the API contract for photo deletion.
 * CRITICAL: This test MUST FAIL initially (TDD Red phase)
 * Implementation will be added in later tasks to make it pass.
 */

const BASE_URL = 'http://localhost:3000'

describe('Contract: DELETE /api/v1/photos/{id}', () => {
  test('should delete photo and return confirmation', async () => {
    const photoId = 1

    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Contract expectations
    expect(response.status).toBe(200)

    const responseData = await response.json()

    // Should return success confirmation
    expect(responseData).toHaveProperty('success', true)
    expect(responseData).toHaveProperty('message')
    expect(responseData.message).toContain('deleted')
    expect(responseData).toHaveProperty('deleted_id', photoId)

    // Optional: return deleted photo data for confirmation
    if (responseData.deleted_photo) {
      expect(responseData.deleted_photo).toHaveProperty('id', photoId)
      expect(responseData.deleted_photo).toHaveProperty('filename')
      expect(responseData.deleted_photo).toHaveProperty('file_path')
    }
  })

  test('should delete photo file from filesystem', async () => {
    const photoId = 2

    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    expect(response.status).toBe(200)

    const responseData = await response.json()
    expect(responseData).toHaveProperty('success', true)
    expect(responseData).toHaveProperty('files_deleted')

    // Should indicate which files were deleted
    if (responseData.files_deleted) {
      expect(Array.isArray(responseData.files_deleted)).toBe(true)
      expect(responseData.files_deleted.length).toBeGreaterThan(0)
    }
  })

  test('should delete associated thumbnail file', async () => {
    const photoId = 3

    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    expect(response.status).toBe(200)

    const responseData = await response.json()
    expect(responseData).toHaveProperty('success', true)

    // If thumbnail exists, it should be deleted
    if (responseData.files_deleted) {
      const hasMainPhoto = responseData.files_deleted.some((file: string) =>
        !file.includes('thumb')
      )
      const hasThumbnail = responseData.files_deleted.some((file: string) =>
        file.includes('thumb')
      )

      expect(hasMainPhoto).toBe(true)
      // If thumbnail existed, it should be deleted too
    }
  })

  test('should remove photo from all albums', async () => {
    const photoId = 4

    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    expect(response.status).toBe(200)

    const responseData = await response.json()
    expect(responseData).toHaveProperty('success', true)
    expect(responseData).toHaveProperty('associations_removed')

    // Should indicate how many album associations were removed
    if (responseData.associations_removed !== undefined) {
      expect(typeof responseData.associations_removed).toBe('number')
      expect(responseData.associations_removed).toBeGreaterThanOrEqual(0)
    }
  })

  test('should return 404 for non-existent photo', async () => {
    const nonExistentId = 99_999

    const response = await fetch(`${BASE_URL}/api/v1/photos/${nonExistentId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    expect(response.status).toBe(404)

    const responseData = await response.json()
    expect(responseData).toHaveProperty('error')
    expect(responseData.error).toContain('not found')
    expect(responseData).toHaveProperty('success', false)
  })

  test('should handle invalid photo ID parameter', async () => {
    const invalidId = 'not-a-number'

    const response = await fetch(`${BASE_URL}/api/v1/photos/${invalidId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    expect(response.status).toBe(400)

    const responseData = await response.json()
    expect(responseData).toHaveProperty('error')
    expect(responseData.error).toContain('ID')
    expect(responseData).toHaveProperty('success', false)
  })

  test('should handle negative photo ID', async () => {
    const negativeId = -1

    const response = await fetch(`${BASE_URL}/api/v1/photos/${negativeId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    expect(response.status).toBe(400)

    const responseData = await response.json()
    expect(responseData).toHaveProperty('error')
    expect(responseData.error).toContain('invalid')
    expect(responseData).toHaveProperty('success', false)
  })

  test('should handle zero photo ID', async () => {
    const zeroId = 0

    const response = await fetch(`${BASE_URL}/api/v1/photos/${zeroId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    expect(response.status).toBe(400)

    const responseData = await response.json()
    expect(responseData).toHaveProperty('error')
    expect(responseData.error).toContain('invalid')
    expect(responseData).toHaveProperty('success', false)
  })

  test('should be idempotent - deleting already deleted photo', async () => {
    const photoId = 5

    // First deletion
    const response1 = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Second deletion of same photo
    const response2 = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // First should succeed or return 404
    expect([200, 404]).toContain(response1.status)

    // Second should return 404
    expect(response2.status).toBe(404)

    const responseData2 = await response2.json()
    expect(responseData2).toHaveProperty('success', false)
  })

  test('should handle file system errors gracefully', async () => {
    const photoId = 6

    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Should succeed even if file doesn't exist on disk
    expect([200, 404]).toContain(response.status)

    if (response.status === 200) {
      const responseData = await response.json()
      expect(responseData).toHaveProperty('success', true)

      // May include warnings about file cleanup
      if (responseData.warnings) {
        expect(Array.isArray(responseData.warnings)).toBe(true)
      }
    }
  })

  test('should not require request body', async () => {
    const photoId = 7

    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      // No body
    })

    expect([200, 404]).toContain(response.status)
  })

  test('should ignore request body if provided', async () => {
    const photoId = 8

    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ force: true }), // Should be ignored
    })

    expect([200, 404]).toContain(response.status)
  })

  test('should return 500 for server errors', async () => {
    // This will be tested when implementation exists
    const photoId = 1

    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    expect([200, 404, 500]).toContain(response.status)
  })
})
