/**
 * Album Detail Page
 *
 * Detailed view of a specific album with photo management capabilities.
 * Includes photo grid, upload functionality, and album editing.
 */

'use client'

import { ArrowLeft, Edit, Settings, Trash2, Upload } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { PhotoGrid } from '../../components/PhotoGrid'
import { PhotoUpload } from '../../components/PhotoUpload'
import type { Album } from '../../lib/models/Album'
import type { Photo } from '../../lib/models/Photo'

// Mock data for development
const mockAlbum: Album = {
  id: 1,
  name: 'Summer Vacation 2024',
  description:
    'Beautiful memories from our summer trip to the coast. Captured during our two-week adventure exploring the Pacific coastline.',
  created_at: '2024-07-15T10:00:00Z',
  sort_order: 1,
  cover_photo_id: 1,
}

const mockPhotos: Photo[] = [
  {
    id: 1,
    filename: 'sunset-beach.jpg',
    file_path: '/uploads/2024/07/sunset-beach.jpg',
    created_at: '2024-07-15T20:00:00Z',
    file_size: 2_048_576,
    thumbnail_path: '/uploads/2024/07/thumbnails/sunset-beach.jpg',
    width: 1920,
    height: 1080,
    taken_at: '2024-07-15T18:30:00Z',
    camera_make: 'Canon',
    camera_model: 'EOS R5',
  },
  {
    id: 2,
    filename: 'coastal-rocks.jpg',
    file_path: '/uploads/2024/07/coastal-rocks.jpg',
    created_at: '2024-07-16T15:30:00Z',
    file_size: 3_145_728,
    thumbnail_path: '/uploads/2024/07/thumbnails/coastal-rocks.jpg',
    width: 1920,
    height: 1280,
    taken_at: '2024-07-16T14:15:00Z',
    camera_make: 'Canon',
    camera_model: 'EOS R5',
  },
]

type PageProps = {
  params: {
    id: string
  }
}

export default function AlbumDetailPage({ params }: PageProps) {
  const [album, setAlbum] = useState<Album | null>(null)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [loading, setLoading] = useState(true)
  const [_uploadLoading, setUploadLoading] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [selectedPhotos, setSelectedPhotos] = useState<number[]>([])
  const [error, setError] = useState<string>()

  // Mock API functions
  const fetchAlbum = useCallback(async (albumId: number) => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 800))

    if (albumId === mockAlbum.id) {
      setAlbum(mockAlbum)
      setPhotos(mockPhotos)
    } else {
      throw new Error('Album not found')
    }
  }, [])

  const uploadPhotos = async (files: File[]) => {
    setUploadLoading(true)
    try {
      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 2000))

      // Mock successful upload
      const newPhotos: Photo[] = files.map((file, index) => ({
        id: Date.now() + index,
        filename: file.name.toLowerCase().replace(/\s+/g, '-'),
        file_path: `/uploads/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${file.name}`,
        created_at: new Date().toISOString(),
        file_size: file.size,
        thumbnail_path: `/uploads/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/thumbnails/${file.name}`,
        width: 1920, // Mock dimensions
        height: 1080,
        taken_at: new Date().toISOString(),
        camera_make: null,
        camera_model: null,
      }))

      setPhotos((prev) => [...newPhotos, ...prev])
      setShowUpload(false)
    } finally {
      setUploadLoading(false)
    }
  }

  const deletePhotos = async (photoIds: number[]) => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    setPhotos((prev) => prev.filter((photo) => !photoIds.includes(photo.id)))
    setSelectedPhotos([])
  }

  // Load album on component mount
  useEffect(() => {
    const loadAlbum = async () => {
      try {
        setLoading(true)
        setError(undefined)
        await fetchAlbum(Number.parseInt(params.id, 10))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load album')
      } finally {
        setLoading(false)
      }
    }

    loadAlbum()
  }, [params.id, fetchAlbum])

  const handlePhotoSelection = (photoIds: number[]) => {
    setSelectedPhotos(photoIds)
  }

  const handleDeleteSelected = async () => {
    if (selectedPhotos.length > 0) {
      await deletePhotos(selectedPhotos)
    }
  }

  const handleGoBack = () => {
    window.history.back()
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="mt-4 text-gray-600">Loading album...</p>
        </div>
      </div>
    )
  }

  if (error || !album) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
            <Trash2 className="h-8 w-8 text-red-600" />
          </div>
          <h1 className="mt-4 font-bold text-2xl text-gray-900">Album Not Found</h1>
          <p className="mt-2 text-gray-600">
            {error || 'The requested album could not be found.'}
          </p>
          <button
            type="button"
            onClick={handleGoBack}
            className="mt-4 rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-4 flex items-center">
            <button
              type="button"
              onClick={handleGoBack}
              className="mr-4 flex items-center rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Albums
            </button>
          </div>

          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h1 className="font-bold text-3xl text-gray-900">{album.name}</h1>
              {album.description && <p className="mt-2 text-gray-600">{album.description}</p>}
              <div className="mt-4 flex items-center space-x-6 text-gray-500 text-sm">
                <span>{photos.length} photos</span>
                <span>Created {new Date(album.created_at).toLocaleDateString()}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="ml-6 flex space-x-3">
              <button
                type="button"
                onClick={() => setShowUpload(!showUpload)}
                className="flex items-center rounded-md bg-blue-600 px-4 py-2 font-medium text-sm text-white hover:bg-blue-700"
              >
                <Upload className="mr-2 h-4 w-4" />
                {showUpload ? 'Cancel Upload' : 'Upload Photos'}
              </button>

              <button
                type="button"
                className="flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 text-sm hover:bg-gray-50"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit Album
              </button>

              <button
                type="button"
                className="flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 text-sm hover:bg-gray-50"
              >
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </button>
            </div>
          </div>
        </div>

        {/* Upload Section */}
        {showUpload && (
          <div className="mb-8 rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 font-medium text-gray-900 text-lg">Upload Photos</h2>
            <PhotoUpload
              onFilesAdded={(files) => {
                uploadPhotos(files)
              }}
              onUploadComplete={(results) => {
                // Handle upload completion if needed
                console.log('Upload completed:', results)
              }}
              onUploadProgress={() => {
                // Handle progress if needed
              }}
              maxFiles={50}
              maxFileSize={10 * 1024 * 1024} // 10MB
              acceptedTypes={['image/jpeg', 'image/png', 'image/gif', 'image/webp']}
            />
          </div>
        )}

        {/* Selection Actions */}
        {selectedPhotos.length > 0 && (
          <div className="mb-6 flex items-center justify-between rounded-lg bg-blue-50 px-4 py-3">
            <div className="flex items-center space-x-4">
              <span className="font-medium text-blue-900">
                {selectedPhotos.length} photo
                {selectedPhotos.length > 1 ? 's' : ''} selected
              </span>
              <button
                type="button"
                onClick={() => setSelectedPhotos([])}
                className="text-blue-700 text-sm hover:text-blue-900"
              >
                Clear selection
              </button>
            </div>
            <div className="flex space-x-2">
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="flex items-center rounded-md bg-red-600 px-3 py-2 font-medium text-sm text-white hover:bg-red-700"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Selected
              </button>
            </div>
          </div>
        )}

        {/* Photo Grid */}
        <PhotoGrid
          photos={photos}
          loading={loading}
          selectedPhotos={selectedPhotos}
          onPhotoClick={(photo) => {
            // Open photo in lightbox/modal
            alert(`Open photo: ${photo.filename}`)
          }}
          onPhotoSelect={handlePhotoSelection}
          onPhotoDelete={(photo) => {
            deletePhotos([photo.id])
          }}
          selectionMode={selectedPhotos.length > 0}
        />
      </div>
    </div>
  )
}
