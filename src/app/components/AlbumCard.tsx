/**
 * AlbumCard Component
 *
 * Drag-sortable album card component.
 * Displays album information with cover photo and drag-and-drop functionality.
 */

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Calendar, Image } from 'lucide-react'
import type { Album } from '../lib/models/Album'
import { cn } from '../lib/utils'

interface AlbumCardProps {
  album: Album
  isSelected?: boolean
  onSelect?: (album: Album) => void
  onClick?: (album: Album) => void
  className?: string
}

export function AlbumCard({
  album,
  isSelected = false,
  onSelect,
  onClick,
  className,
}: AlbumCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: album.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const handleClick = (e: React.MouseEvent) => {
    // Don't trigger selection when clicking drag handle or other interactive elements
    if ((e.target as HTMLElement).closest('[data-drag-handle]')) {
      return
    }
    onClick?.(album)
  }

  const handleSelectClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onSelect?.(album)
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group relative cursor-pointer rounded-lg border bg-white shadow-sm transition-all duration-200 hover:shadow-md',
        isSelected && 'ring-2 ring-blue-500 ring-offset-2',
        isDragging && 'z-10 rotate-2 shadow-lg',
        className,
      )}
      onClick={handleClick}
    >
      {/* Selection Checkbox */}
      {onSelect && (
        <button
          type="button"
          onClick={handleSelectClick}
          className="absolute top-2 left-2 z-10 flex h-5 w-5 items-center justify-center rounded border-2 border-gray-300 bg-white transition-colors hover:border-blue-500"
          aria-label={`Select ${album.name}`}
        >
          {isSelected && <div className="h-3 w-3 rounded-sm bg-blue-500" />}
        </button>
      )}

      {/* Drag Handle */}
      <button
        type="button"
        data-drag-handle
        className="absolute top-2 right-2 z-10 opacity-0 transition-opacity group-hover:opacity-100"
        aria-label="Drag to reorder"
        {...attributes}
        {...listeners}
      >
        <svg
          className="h-5 w-5 text-gray-400 hover:text-gray-600"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <title>Drag handle</title>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 8h16M4 16h16"
          />
        </svg>
      </button>

      {/* Cover Photo */}
      <div className="aspect-video w-full overflow-hidden rounded-t-lg bg-gray-100">
        {album.cover_photo_id ? (
          <img
            src={`/api/photos/${album.cover_photo_id}/thumbnail`}
            alt={`Cover for ${album.name}`}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Image className="h-12 w-12 text-gray-300" />
          </div>
        )}
      </div>

      {/* Album Info */}
      <div className="p-4">
        <div className="mb-2 flex items-start justify-between">
          <h3 className="truncate font-semibold text-gray-900 text-lg">{album.name}</h3>
          {album.id === 1 && (
            <span className="ml-2 rounded-full bg-blue-100 px-2 py-1 font-medium text-blue-800 text-xs">
              Default
            </span>
          )}
        </div>

        {album.description && (
          <p className="mb-3 line-clamp-2 text-gray-600 text-sm">{album.description}</p>
        )}

        <div className="flex items-center justify-between text-gray-500 text-xs">
          <div className="flex items-center">
            <Calendar className="mr-1 h-4 w-4" />
            {new Date(album.created_at).toLocaleDateString()}
          </div>
          <div className="flex items-center">
            <Image className="mr-1 h-4 w-4" />
            {/* This would be dynamically calculated */}
            {Math.floor(Math.random() * 50) + 1} photos
          </div>
        </div>
      </div>
    </div>
  )
}
