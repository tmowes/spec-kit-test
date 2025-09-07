import { describe, expect, test } from 'bun:test'

/**
 * Integration Test: User can create albums, upload photos, and organize them
 *
 * Scenario: Alice creates two albums, uploads three photos, adds photos to albums, and reorders them
 *
 * This test covers the end-to-end workflow for a typical user.
 *
 * CRITICAL: This test MUST FAIL initially (TDD Red phase)
 * Implementation will be added in later tasks to make it pass.
 */

const BASE_URL = 'http://localhost:3000'

describe('Integration: User workflow - create albums, upload photos, organize', () => {
  let albumId1: number
  let albumId2: number
  const photoIds: number[] = []

  test('Alice creates two albums', async () => {
    const response1 = await fetch(`${BASE_URL}/api/v1/albums`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Vacation 2025' }),
    })
    expect(response1.status).toBe(201)
    const data1 = await response1.json()
    albumId1 = data1.id
    expect(typeof albumId1).toBe('number')
    expect(data1.name).toBe('Vacation 2025')

    const response2 = await fetch(`${BASE_URL}/api/v1/albums`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Family' }),
    })
    expect(response2.status).toBe(201)
    const data2 = await response2.json()
    albumId2 = data2.id
    expect(typeof albumId2).toBe('number')
    expect(data2.name).toBe('Family')
  })

  test('Alice uploads three photos', async () => {
    for (const filename of ['beach.jpg', 'mountain.jpg', 'picnic.jpg']) {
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

  test('Alice adds photos to Vacation 2025 album', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/albums/${albumId1}/photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photo_ids: photoIds }),
    })
    expect(response.status).toBe(201)
    const data = await response.json()
    expect(data.success).toBe(true)
    expect(data.added_photos.length).toBe(3)
    // Positions should be sequential
    const positions = data.added_photos.map((p: { position: number }) => p.position)
    positions.sort((a: number, b: number) => a - b)
    for (let i = 1; i < positions.length; i++) {
      expect(positions[i]).toBe(positions[i - 1] + 1)
    }
  })

  test('Alice reorders photos in Vacation 2025 album', async () => {
    // Reverse order
    const response = await fetch(`${BASE_URL}/api/v1/albums/reorder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ album_id: albumId1, photo_ids: photoIds.slice().reverse() }),
    })
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.success).toBe(true)
    expect(data.album_id).toBe(albumId1)
    expect(data.photo_ids).toEqual(photoIds.slice().reverse())
  })

  test('Alice removes a photo from Vacation 2025 album', async () => {
    const photoToRemove = photoIds[1]
    const response = await fetch(
      `${BASE_URL}/api/v1/albums/${albumId1}/photos/${photoToRemove}`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      },
    )
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.success).toBe(true)
    expect(data.photo_id).toBe(photoToRemove)
    expect(data.album_id).toBe(albumId1)
  })
})
