import { describe, expect, test } from 'bun:test'

/**
 * Integration Test: User can update photo metadata and see changes reflected
 *
 * Scenario: Dave uploads a photo, updates metadata, and verifies changes
 *
 * CRITICAL: This test MUST FAIL initially (TDD Red phase)
 * Implementation will be added in later tasks to make it pass.
 */

const BASE_URL = 'http://localhost:3000'

describe('Integration: User workflow - update photo metadata', () => {
  let photoId: number

  test('Dave uploads a photo', async () => {
    const formData = new FormData()
    const fileContent = new Uint8Array([255, 216, 255])
    const file = new File([fileContent], 'dave-photo.jpg', { type: 'image/jpeg' })
    formData.append('file', file)
    const response = await fetch(`${BASE_URL}/api/v1/photos`, {
      method: 'POST',
      body: formData,
    })
    expect(response.status).toBe(201)
    const data = await response.json()
    photoId = data.id
    expect(typeof photoId).toBe('number')
    expect(data.filename).toBe('dave-photo.jpg')
  })

  test('Dave updates photo metadata', async () => {
    const updateData = {
      taken_at: '2025-09-07T12:00:00.000Z',
      camera_make: 'Fujifilm',
      camera_model: 'X-T5',
    }
    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateData),
    })
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.taken_at).toBe(updateData.taken_at)
    expect(data.camera_make).toBe(updateData.camera_make)
    expect(data.camera_model).toBe(updateData.camera_model)
  })

  test('Dave verifies metadata changes', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/photos/${photoId}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    })
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.taken_at).toBe('2025-09-07T12:00:00.000Z')
    expect(data.camera_make).toBe('Fujifilm')
    expect(data.camera_model).toBe('X-T5')
  })
})
