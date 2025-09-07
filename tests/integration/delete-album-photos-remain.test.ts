import { describe, expect, test } from 'bun:test'

/**
 * Integration Test: User can delete an album and verify photos remain
 *
 * Scenario: Frank creates an album, uploads photos, adds them to the album, deletes the album, and verifies photos are not deleted
 *
 * CRITICAL: This test MUST FAIL initially (TDD Red phase)
 * Implementation will be added in later tasks to make it pass.
 */

const BASE_URL = 'http://localhost:3000'

describe('Integration: User workflow - delete album, photos remain', () => {
  let albumId: number
  const photoIds: number[] = []

  test('Frank creates an album', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/albums`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Frank Album' }),
    })
    expect(response.status).toBe(201)
    const data = await response.json()
    albumId = data.id
    expect(typeof albumId).toBe('number')
    expect(data.name).toBe('Frank Album')
  })

  test('Frank uploads photos', async () => {
    for (const filename of ['frank1.jpg', 'frank2.jpg']) {
      const formData = new FormData()
      const fileContent = new Uint8Array([255, 216, 255])
      const file = new File([fileContent], filename, { type: 'image/jpeg' })
      formData.append('file', file)
      const response = await fetch(`${BASE_URL}/api/v1/photos`, {
        method: 'POST',
        body: formData,
      })
      expect(response.status).toBe(201)
      const data = await response.json()
      photoIds.push(data.id)
      expect(typeof data.id).toBe('number')
      expect(data.filename).toBe(filename)
    }
    expect(photoIds.length).toBe(2)
  })

  test('Frank adds photos to album', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/albums/${albumId}/photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photo_ids: photoIds }),
    })
    expect(response.status).toBe(201)
    const data = await response.json()
    expect(data.success).toBe(true)
    expect(data.added_photos.length).toBe(2)
  })

  test('Frank deletes the album', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/albums/${albumId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    })
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.success).toBe(true)
    expect(data.deleted_id).toBe(albumId)
  })

  test('Frank verifies photos still exist', async () => {
    for (const photoId of photoIds) {
      const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      })
      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.id).toBe(photoId)
    }
  })
})
