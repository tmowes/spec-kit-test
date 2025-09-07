import { describe, expect, test } from 'bun:test'

/**
 * Integration Test: User can delete photos and albums, and verify cascading effects
 *
 * Scenario: Carol creates an album, uploads a photo, adds it to the album, deletes the photo, and verifies album association is removed
 *
 * CRITICAL: This test MUST FAIL initially (TDD Red phase)
 * Implementation will be added in later tasks to make it pass.
 */

const BASE_URL = 'http://localhost:3000'

describe('Integration: User workflow - delete photo and verify album association', () => {
  let albumId: number
  let photoId: number

  test('Carol creates an album', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/albums`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Carol Album' }),
    })
    expect(response.status).toBe(201)
    const data = await response.json()
    albumId = data.id
    expect(typeof albumId).toBe('number')
    expect(data.name).toBe('Carol Album')
  })

  test('Carol uploads a photo', async () => {
    const formData = new FormData()
    const fileContent = new Uint8Array([255, 216, 255])
    const file = new File([fileContent], 'carol-photo.jpg', { type: 'image/jpeg' })
    formData.append('file', file)
    const response = await fetch(`${BASE_URL}/api/v1/photos`, {
      method: 'POST',
      body: formData,
    })
    expect(response.status).toBe(201)
    const data = await response.json()
    photoId = data.id
    expect(typeof photoId).toBe('number')
    expect(data.filename).toBe('carol-photo.jpg')
  })

  test('Carol adds photo to album', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/albums/${albumId}/photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photo_ids: [photoId] }),
    })
    expect(response.status).toBe(201)
    const data = await response.json()
    expect(data.success).toBe(true)
    expect(data.added_photos.length).toBe(1)
    expect(data.added_photos[0].photo_id).toBe(photoId)
  })

  test('Carol deletes the photo', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    })
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.success).toBe(true)
    expect(data.deleted_id).toBe(photoId)
  })

  test('Carol verifies photo is removed from album', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/albums/${albumId}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    })
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(Array.isArray(data.photos)).toBe(true)
    expect(data.photos.some((p: { id: number }) => p.id === photoId)).toBe(false)
  })
})
