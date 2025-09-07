import { describe, expect, test } from 'bun:test'

/**
 * Integration Test: User can search and filter photos
 *
 * Scenario: Eve uploads photos, searches by filename, and filters by album
 *
 * CRITICAL: This test MUST FAIL initially (TDD Red phase)
 * Implementation will be added in later tasks to make it pass.
 */

const BASE_URL = 'http://localhost:3000'

describe('Integration: User workflow - search and filter photos', () => {
  let albumId: number
  const photoIds: number[] = []

  test('Eve creates an album', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/albums`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Eve Album' }),
    })
    expect(response.status).toBe(201)
    const data = await response.json()
    albumId = data.id
    expect(typeof albumId).toBe('number')
    expect(data.name).toBe('Eve Album')
  })

  test('Eve uploads photos', async () => {
    for (const filename of ['searchable1.jpg', 'searchable2.jpg', 'other.jpg']) {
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
    expect(photoIds.length).toBe(3)
  })

  test('Eve adds photos to album', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/albums/${albumId}/photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photo_ids: photoIds }),
    })
    expect(response.status).toBe(201)
    const data = await response.json()
    expect(data.success).toBe(true)
    expect(data.added_photos.length).toBe(3)
  })

  test('Eve searches for photos by filename', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/photos?search=searchable`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    })
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(Array.isArray(data.photos)).toBe(true)
    expect(data.photos.length).toBeGreaterThanOrEqual(2)
    // All results should contain 'searchable' in filename
    data.photos.forEach((p: { filename: string }) => {
      expect(p.filename.includes('searchable')).toBe(true)
    })
  })

  test('Eve filters photos by album', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/photos?album_id=${albumId}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    })
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(Array.isArray(data.photos)).toBe(true)
    expect(data.photos.length).toBe(3)
    // All results should be in the album
    data.photos.forEach((p: { id: number }) => {
      expect(photoIds).toContain(p.id)
    })
  })
})
