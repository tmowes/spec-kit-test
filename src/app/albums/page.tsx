/**
 * Albums Page
 *
 * Main albums listing page with search, sort, and creation functionality.
 * Displays albums in a grid layout with filtering capabilities.
 */

'use client'

import { Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { AlbumCreateModal } from '../components/AlbumCreateModal'
import { AlbumList } from '../components/AlbumList'
import type { Album } from '../lib/models/Album'

// Mock data for development
const mockAlbums: Album[] = [
  {
    id: 1,
    name: 'Summer Vacation 2024',
    description: 'Beautiful memories from our summer trip to the coast',
    created_at: '2024-07-15T10:00:00Z',
    sort_order: 1,
    cover_photo_id: 1,
  },
  {
    id: 2,
    name: 'Wedding Photos',
    description: 'Special moments from the big day',
    created_at: '2024-06-20T14:30:00Z',
    sort_order: 2,
    cover_photo_id: 2,
  },
  {
    id: 3,
    name: 'Nature Photography',
    description: 'Landscapes and wildlife shots from various locations',
    created_at: '2024-05-10T09:15:00Z',
    sort_order: 3,
    cover_photo_id: null,
  },
  {
    id: 4,
    name: 'Family Portraits',
    description: 'Professional family photo session',
    created_at: '2024-04-25T16:45:00Z',
    sort_order: 4,
    cover_photo_id: 4,
  },
  {
    id: 5,
    name: 'Travel Adventures',
    description: 'Photos from around the world',
    created_at: '2024-03-12T11:20:00Z',
    sort_order: 5,
    cover_photo_id: null,
  },
]

type SortOption = 'name' | 'created_at' | 'sort_order'

export default function AlbumsPage() {
  const [albums, setAlbums] = useState<Album[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('sort_order')
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Load albums on component mount
  useEffect(() => {
    const loadAlbums = async () => {
      try {
        setLoading(true)
        // Simulate API delay
        await new Promise((resolve) => setTimeout(resolve, 800))
        setAlbums(mockAlbums)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load albums')
      } finally {
        setLoading(false)
      }
    }

    loadAlbums()
  }, [])

  // Filter and sort albums
  const filteredAndSortedAlbums = useMemo(() => {
    let filtered = albums

    // Filter by search term
    if (searchTerm) {
      filtered = albums.filter(
        (album) =>
          album.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          album.description?.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Sort albums
    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name)
        case 'created_at':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        default:
          return a.sort_order - b.sort_order
      }
    })
  }, [albums, searchTerm, sortBy])

  const handleCreateAlbum = async (data: { name: string; description?: string }) => {
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000))

    const newAlbum: Album = {
      id: Date.now(),
      name: data.name,
      description: data.description,
      created_at: new Date().toISOString(),
      sort_order: albums.length + 1,
      cover_photo_id: null,
    }

    setAlbums((prev) => [...prev, newAlbum])
  }

  const handleAlbumClick = (album: Album) => {
    // Navigate to album detail page
    window.location.href = `/albums/${album.id}`
  }

  const handleAlbumsReorder = (albumIds: number[]) => {
    // Reorder albums based on the new order of IDs
    const reorderedAlbums = albumIds
      .map((id) => albums.find((album) => album.id === id))
      .filter(Boolean) as Album[]
    setAlbums(reorderedAlbums)
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="rounded-md bg-red-50 p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="font-medium text-red-800 text-sm">Error loading albums</h3>
              <div className="mt-2 text-red-700 text-sm">{error}</div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-bold text-3xl text-gray-900">Albums</h1>
            <p className="mt-1 text-gray-500 text-sm">
              {loading ? 'Loading...' : `${filteredAndSortedAlbums.length} albums`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            disabled={loading}
            className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 font-medium text-sm text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="-ml-1 mr-2 h-5 w-5" />
            New Album
          </button>
        </div>
      </div>

      {/* Search and Sort Controls */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Search */}
        <div className="relative max-w-md flex-1">
          <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search albums..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            disabled={loading}
            className="w-full rounded-md border border-gray-300 bg-white py-2 pr-3 pl-10 text-sm placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-50"
          />
        </div>

        {/* Sort */}
        <div className="flex items-center space-x-4">
          <label htmlFor="sort-select" className="font-medium text-gray-700 text-sm">
            Sort by:
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            disabled={loading}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-50"
          >
            <option value="sort_order">Custom Order</option>
            <option value="name">Name</option>
            <option value="created_at">Date Created</option>
          </select>
        </div>
      </div>

      {/* Albums Grid */}
      <AlbumList
        albums={filteredAndSortedAlbums}
        loading={loading}
        onAlbumClick={handleAlbumClick}
        onAlbumReorder={handleAlbumsReorder}
      />

      {/* Create Album Modal */}
      <AlbumCreateModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateAlbum}
      />
    </div>
  )
}
