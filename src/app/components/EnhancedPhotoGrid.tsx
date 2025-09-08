/**
 * Enhanced Photo Grid Component with Performance Optimizations
 *
 * Features:
 * - Virtual scrolling for large collections
 * - Lazy loading with intersection observer
 * - Error boundaries for individual photos
 * - Loading states and skeletons
 * - Performance metrics display
 */

import React, { useState, useEffect, useRef, useMemo } from 'react'
import { createLazyLoader } from '../lib/performance/optimization'
import {
  LoadingSpinner,
  PhotoGridSkeleton,
  PhotoErrorBoundary,
  useAsyncOperation,
} from './LoadingAndError'
import type { Photo } from '../lib/models/Photo'
import type { PerformanceMetrics } from '../lib/performance/optimization'

export interface PhotoGridProps {
  photos?: Photo[]
  loading?: boolean
  error?: Error | null
  onPhotoClick?: (photo: Photo) => void
  onLoadMore?: () => void
  hasMore?: boolean
  className?: string
  enableVirtualScrolling?: boolean
  itemsPerRow?: number
  showPerformanceMetrics?: boolean
  metrics?: PerformanceMetrics
}

export interface PhotoThumbnailProps {
  photo: Photo
  onClick?: () => void
  lazy?: boolean
  className?: string
}

export const PhotoThumbnail: React.FC<PhotoThumbnailProps> = ({
  photo,
  onClick,
  lazy = true,
  className = '',
}) => {
  const [loaded, setLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!lazy || !containerRef.current) return

    const lazyLoader = createLazyLoader((element) => {
      if (element === containerRef.current && imgRef.current) {
        imgRef.current.src = `/api/photos/${photo.id}/thumbnail`
      }
    })

    lazyLoader.observe(containerRef.current)

    return () => {
      lazyLoader.disconnect()
    }
  }, [photo.id, lazy])

  const handleImageLoad = () => {
    setLoaded(true)
    setImageError(false)
  }

  const handleImageError = () => {
    setImageError(true)
    setLoaded(true)
  }

  const handleClick = () => {
    if (onClick && !imageError) {
      onClick()
    }
  }

  return (
    <PhotoErrorBoundary>
      <div
        ref={containerRef}
        className={`relative aspect-square overflow-hidden rounded-lg bg-gray-100 cursor-pointer transition-transform hover:scale-105 ${className}`}
        onClick={handleClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            handleClick()
          }
        }}
        aria-label={`Photo: ${photo.filename}`}
      >
        {!loaded && !imageError && (
          <div className="absolute inset-0 flex items-center justify-center">
            <LoadingSpinner size="small" />
          </div>
        )}

        {imageError ? (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-200">
            <div className="text-center p-4">
              <svg
                className="w-8 h-8 text-gray-400 mx-auto mb-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p className="text-xs text-gray-500">Failed to load</p>
            </div>
          </div>
        ) : (
          <img
            ref={imgRef}
            src={lazy ? undefined : `/api/photos/${photo.id}/thumbnail`}
            alt={photo.filename}
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
            onLoad={handleImageLoad}
            onError={handleImageError}
            loading={lazy ? 'lazy' : 'eager'}
          />
        )}

        {/* Photo info overlay */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
          <p className="text-white text-xs truncate">{photo.filename}</p>
          {photo.taken_at && (
            <p className="text-white/80 text-xs">
              {new Date(photo.taken_at).toLocaleDateString()}
            </p>
          )}
        </div>
      </div>
    </PhotoErrorBoundary>
  )
}

export const PhotoGrid: React.FC<PhotoGridProps> = ({
  photos = [],
  loading = false,
  error = null,
  onPhotoClick,
  onLoadMore,
  hasMore = false,
  className = '',
  enableVirtualScrolling = false,
  itemsPerRow = 4,
  showPerformanceMetrics = false,
  metrics,
}) => {
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 50 })
  const gridRef = useRef<HTMLDivElement>(null)
  const loadMoreRef = useRef<HTMLDivElement>(null)

  // Performance monitoring
  const renderStart = useMemo(() => performance.now(), [photos])
  useEffect(() => {
    if (photos.length > 0) {
      const renderTime = performance.now() - renderStart
      if (process.env.NODE_ENV === 'development' && renderTime > 100) {
        console.warn(`PhotoGrid render took ${renderTime.toFixed(2)}ms for ${photos.length} photos`)
      }
    }
  }, [photos, renderStart])

  // Virtual scrolling implementation
  useEffect(() => {
    if (!enableVirtualScrolling || !gridRef.current) return

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries
        if (entry.isIntersecting) {
          setVisibleRange(prev => ({
            start: Math.max(0, prev.start - 20),
            end: Math.min(photos.length, prev.end + 20),
          }))
        }
      },
      { threshold: 0.1 },
    )

    const currentGrid = gridRef.current
    observer.observe(currentGrid)

    return () => {
      if (currentGrid) {
        observer.unobserve(currentGrid)
      }
    }
  }, [photos.length, enableVirtualScrolling])

  // Load more functionality
  useEffect(() => {
    if (!onLoadMore || !hasMore || loading || !loadMoreRef.current) return

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries
        if (entry.isIntersecting) {
          onLoadMore()
        }
      },
      { threshold: 0.1 },
    )

    const currentLoadMore = loadMoreRef.current
    observer.observe(currentLoadMore)

    return () => {
      if (currentLoadMore) {
        observer.unobserve(currentLoadMore)
      }
    }
  }, [onLoadMore, hasMore, loading])

  // Handle photo click
  const handlePhotoClick = (photo: Photo) => {
    if (onPhotoClick) {
      onPhotoClick(photo)
    }
  }

  // Get visible photos for virtual scrolling
  const visiblePhotos = useMemo(() => {
    if (!enableVirtualScrolling) return photos
    return photos.slice(visibleRange.start, visibleRange.end)
  }, [photos, visibleRange, enableVirtualScrolling])

  // Loading state
  if (loading && photos.length === 0) {
    return (
      <div className={className}>
        {showPerformanceMetrics && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-700">Loading photos...</p>
          </div>
        )}
        <PhotoGridSkeleton count={itemsPerRow * 3} />
      </div>
    )
  }

  // Error state
  if (error && photos.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <svg
          className="w-16 h-16 text-gray-400 mx-auto mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load photos</h3>
        <p className="text-gray-500">{error.message}</p>
      </div>
    )
  }

  // Empty state
  if (photos.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <svg
          className="w-16 h-16 text-gray-400 mx-auto mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No photos found</h3>
        <p className="text-gray-500">Try uploading some photos to get started</p>
      </div>
    )
  }

  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
    5: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
    6: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6',
  }[itemsPerRow] || 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'

  return (
    <div className={className}>
      {/* Performance metrics */}
      {showPerformanceMetrics && metrics && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="font-medium">Query Time:</span>
              <span className="ml-2 text-gray-600">{metrics.queryTime}ms</span>
            </div>
            <div>
              <span className="font-medium">Results:</span>
              <span className="ml-2 text-gray-600">{metrics.resultCount}</span>
            </div>
            <div>
              <span className="font-medium">Cache:</span>
              <span className={`ml-2 ${metrics.cacheHit ? 'text-green-600' : 'text-gray-600'}`}>
                {metrics.cacheHit ? 'Hit' : 'Miss'}
              </span>
            </div>
            <div>
              <span className="font-medium">Indexes:</span>
              <span className="ml-2 text-gray-600">{metrics.indexesUsed.length}</span>
            </div>
          </div>
        </div>
      )}

      {/* Photo grid */}
      <div
        ref={gridRef}
        className={`grid ${gridCols} gap-4`}
        role="grid"
        aria-label="Photo gallery"
      >
        {visiblePhotos.map((photo) => (
          <div key={photo.id} role="gridcell">
            <PhotoThumbnail
              photo={photo}
              onClick={() => handlePhotoClick(photo)}
              lazy={enableVirtualScrolling}
            />
          </div>
        ))}
      </div>

      {/* Load more trigger */}
      {hasMore && (
        <div ref={loadMoreRef} className="mt-8 text-center">
          {loading ? (
            <LoadingSpinner size="medium" />
          ) : (
            <button
              onClick={onLoadMore}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              Load More Photos
            </button>
          )}
        </div>
      )}

      {/* Loading overlay for additional photos */}
      {loading && photos.length > 0 && (
        <div className="mt-4">
          <PhotoGridSkeleton count={itemsPerRow} />
        </div>
      )}
    </div>
  )
}

// Hook for photo grid state management
export interface UsePhotoGridOptions {
  pageSize?: number
  enableVirtualScrolling?: boolean
  preloadNext?: boolean
}

export function usePhotoGrid(
  fetchPhotos: (page: number, pageSize: number) => Promise<{ photos: Photo[]; hasMore: boolean; metrics?: PerformanceMetrics }>,
  options: UsePhotoGridOptions = {},
) {
  const { pageSize = 50, enableVirtualScrolling = true, preloadNext = true } = options

  const [state, setState] = useState({
    photos: [] as Photo[],
    loading: false,
    error: null as Error | null,
    hasMore: true,
    page: 0,
    metrics: null as PerformanceMetrics | null,
  })

  const loadPhotos = async (page: number, reset = false) => {
    setState(prev => ({ ...prev, loading: true, error: null }))

    try {
      const result = await fetchPhotos(page, pageSize)

      setState(prev => ({
        ...prev,
        photos: reset ? result.photos : [...prev.photos, ...result.photos],
        hasMore: result.hasMore,
        page,
        loading: false,
        metrics: result.metrics || null,
      }))

      // Preload next page
      if (preloadNext && result.hasMore && page === 0) {
        setTimeout(() => {
          fetchPhotos(page + 1, pageSize).catch(() => {
            // Silent fail for preload
          })
        }, 1000)
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error : new Error('Failed to load photos'),
      }))
    }
  }

  const loadMore = () => {
    if (!state.loading && state.hasMore) {
      loadPhotos(state.page + 1)
    }
  }

  const refresh = () => {
    loadPhotos(0, true)
  }

  // Initial load
  useEffect(() => {
    loadPhotos(0, true)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    ...state,
    loadMore,
    refresh,
  }
}
