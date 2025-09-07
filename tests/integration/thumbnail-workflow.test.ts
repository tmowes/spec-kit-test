import { describe, expect, test } from 'bun:test'

/**
 * Integration Test: User can upload photos and view thumbnails
 *
 * Scenario: Bob uploads a photo, views the thumbnail, and verifies caching
 *
 * CRITICAL: This test MUST FAIL initially (TDD Red phase)
 * Implementation will be added in later tasks to make it pass.
 */

const BASE_URL = 'http://localhost:3000'

describe('Integration: User workflow - upload photo and view thumbnail', () => {
  let photoId: number
  let thumbnailBuffer: ArrayBuffer

  test('Bob uploads a photo', async () => {
    const formData = new FormData()
    const fileContent = new Uint8Array([255, 216, 255])
    const file = new File([fileContent], 'bob-photo.jpg', { type: 'image/jpeg' })
    formData.append('file', file)
    const response = await fetch(`${BASE_URL}/api/v1/photos`, {
      method: 'POST',
      body: formData,
    })
    expect(response.status).toBe(201)
    const data = await response.json()
    photoId = data.id
    expect(typeof photoId).toBe('number')
    expect(data.filename).toBe('bob-photo.jpg')
  })

  test('Bob views the thumbnail', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}/thumbnail`, {
      method: 'GET',
    })
    expect(response.status).toBe(200)
    const contentType = response.headers.get('Content-Type')
    expect(contentType?.startsWith('image/')).toBe(true)
    thumbnailBuffer = await response.arrayBuffer()
    expect(thumbnailBuffer.byteLength).toBeGreaterThan(0)
  })

  test('Bob requests thumbnail again and receives cached result', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}/thumbnail`, {
      method: 'GET',
    })
    expect(response.status).toBe(200)
    const buffer = await response.arrayBuffer()
    expect(buffer.byteLength).toBe(thumbnailBuffer.byteLength)
    // Should be identical (cached)
    expect(Buffer.from(buffer).equals(Buffer.from(thumbnailBuffer))).toBe(true)
    // Should have cache headers
    expect(response.headers.get('Cache-Control')).toBeTruthy()
  })
})
