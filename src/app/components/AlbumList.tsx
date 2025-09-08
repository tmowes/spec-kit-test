/**
 * AlbumList Component
 *
 * Drag-and-drop album list component.
 * Displays albums in a grid with reordering capabilities.
 */

import type { DragEndEvent } from '@dnd-kit/core'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import type { Album } from '../lib/models/Album'
import { cn } from '../lib/utils'
import { AlbumCard } from './AlbumCard'

export type AlbumListProps = {
  albums: Album[]
  photoCounts?: Record<number, number>
  onAlbumClick?: (album: Album) => void
  onAlbumEdit?: (album: Album) => void
  onAlbumDelete?: (album: Album) => void
  onAlbumReorder?: (albumIds: number[]) => void
  onCreateAlbum?: () => void
  loading?: boolean
  error?: string
  className?: string
}

export function AlbumList({
  albums,
  photoCounts = {},
  onAlbumClick,
  onAlbumEdit,
  onAlbumDelete,
  onAlbumReorder,
  onCreateAlbum,
  loading = false,
  error,
  className,
}: AlbumListProps) {
  const [activeId, setActiveId] = useState<string | number | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const handleDragStart = (event: { active: { id: string | number } }) => {
    setActiveId(event.active.id)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)

    if (!over) {
      return
    }

    if (active.id !== over.id) {
      const oldIndex = albums.findIndex((album) => album.id === active.id)
      const newIndex = albums.findIndex((album) => album.id === over.id)

      if (oldIndex !== -1 && newIndex !== -1) {
        const newAlbums = arrayMove(albums, oldIndex, newIndex)
        const reorderedIds = newAlbums.map((album) => album.id)
        onAlbumReorder?.(reorderedIds)
      }
    }
  }

  const handleDragCancel = () => {
    setActiveId(null)
  }

  if (error) {
    return (
      <div className={cn('rounded-lg bg-red-50 p-6 text-center', className)}>
        <p className="text-red-600">{error}</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', className)}>
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton items don't have stable IDs
            key={`skeleton-${index}`}
            className="aspect-[4/3] animate-pulse rounded-lg bg-gray-200"
          />
        ))}
      </div>
    )
  }

  if (albums.length === 0) {
    return (
      <div className={cn('rounded-lg bg-gray-50 p-12 text-center', className)}>
        <div className="mx-auto max-w-sm">
          <div className="mb-4 flex justify-center">
            <div className="rounded-full bg-gray-200 p-4">
              <Plus className="h-8 w-8 text-gray-400" />
            </div>
          </div>
          <h3 className="mb-2 font-semibold text-gray-900 text-lg">No albums yet</h3>
          <p className="mb-6 text-gray-600">
            Create your first album to start organizing your photos.
          </p>
          {onCreateAlbum && (
            <button
              type="button"
              onClick={onCreateAlbum}
              className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 font-medium text-sm text-white hover:bg-blue-700"
            >
              <Plus className="mr-2 h-4 w-4" />
              Create Album
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className={className}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext items={albums.map((album) => album.id)} strategy={rectSortingStrategy}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {albums.map((album) => (
              <AlbumCard key={album.id} album={album} onClick={onAlbumClick} />
            ))}

            {/* Create Album Card */}
            {onCreateAlbum && (
              <button
                type="button"
                onClick={onCreateAlbum}
                className="group flex aspect-[4/3] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-gray-300 border-dashed bg-gray-50 transition-colors hover:border-gray-400 hover:bg-gray-100"
              >
                <div className="mb-3 rounded-full bg-gray-200 p-3 group-hover:bg-gray-300">
                  <Plus className="h-6 w-6 text-gray-500" />
                </div>
                <span className="font-medium text-gray-600 text-sm group-hover:text-gray-700">
                  Create Album
                </span>
              </button>
            )}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  )
}
