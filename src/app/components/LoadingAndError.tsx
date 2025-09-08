/**
 * Loading States and Error Boundaries Components
 *
 * Provides reusable loading and error handling components for the photo gallery app
 */

import React, { Component, Suspense, type ReactNode, type ErrorInfo } from 'react'

// Loading States
export interface LoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large'
  color?: string
  className?: string
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'medium',
  color = '#3b82f6',
  className = '',
}) => {
  const sizeClasses = {
    small: 'w-4 h-4',
    medium: 'w-8 h-8',
    large: 'w-12 h-12',
  }

  return (
    <div className={`${className} flex items-center justify-center`}>
      <div
        className={`animate-spin rounded-full border-2 border-gray-200 border-t-current ${sizeClasses[size]}`}
        style={{ borderTopColor: color }}
        role="status"
        aria-label="Loading"
      >
        <span className="sr-only">Loading...</span>
      </div>
    </div>
  )
}

export interface LoadingSkeletonProps {
  width?: string
  height?: string
  className?: string
  rounded?: boolean
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  width = '100%',
  height = '1rem',
  className = '',
  rounded = false,
}) => {
  return (
    <div
      className={`animate-pulse bg-gray-200 ${rounded ? 'rounded-full' : 'rounded'} ${className}`}
      style={{ width, height }}
      role="status"
      aria-label="Loading content"
    >
      <span className="sr-only">Loading...</span>
    </div>
  )
}

export interface PhotoGridSkeletonProps {
  count?: number
  className?: string
}

export const PhotoGridSkeleton: React.FC<PhotoGridSkeletonProps> = ({
  count = 12,
  className = '',
}) => {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 ${className}`}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="aspect-square">
          <LoadingSkeleton
            width="100%"
            height="100%"
            className="aspect-square"
            rounded={false}
          />
        </div>
      ))}
    </div>
  )
}

export interface AlbumListSkeletonProps {
  count?: number
  className?: string
}

export const AlbumListSkeleton: React.FC<AlbumListSkeletonProps> = ({
  count = 6,
  className = '',
}) => {
  return (
    <div className={`space-y-4 ${className}`}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
          <LoadingSkeleton width="4rem" height="4rem" rounded={false} />
          <div className="flex-1 space-y-2">
            <LoadingSkeleton width="60%" height="1.5rem" />
            <LoadingSkeleton width="40%" height="1rem" />
            <LoadingSkeleton width="20%" height="0.875rem" />
          </div>
        </div>
      ))}
    </div>
  )
}

// Error Boundary Components
export interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
  errorInfo?: ErrorInfo
}

export interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, errorInfo: ErrorInfo) => void
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({
      error,
      errorInfo,
    })

    // Call the optional error handler
    if (this.props.onError) {
      this.props.onError(error, errorInfo)
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('ErrorBoundary caught an error:', error, errorInfo)
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <ErrorFallback
          error={this.state.error}
          onRetry={this.handleRetry}
        />
      )
    }

    return this.props.children
  }
}

export interface ErrorFallbackProps {
  error?: Error
  onRetry?: () => void
  className?: string
}

export const ErrorFallback: React.FC<ErrorFallbackProps> = ({
  error,
  onRetry,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center p-8 text-center ${className}`}>
      <div className="mb-4">
        <svg
          className="w-16 h-16 text-red-500 mx-auto mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>

      <h2 className="text-2xl font-bold text-gray-900 mb-2">Something went wrong</h2>

      <p className="text-gray-600 mb-6 max-w-md">
        {error?.message || 'An unexpected error occurred while loading this content.'}
      </p>

      {process.env.NODE_ENV === 'development' && error && (
        <details className="mb-6 p-4 bg-gray-100 rounded-lg text-left text-sm max-w-2xl overflow-auto">
          <summary className="cursor-pointer font-semibold">Error Details</summary>
          <pre className="mt-2 text-red-600">{error.stack}</pre>
        </details>
      )}

      {onRetry && (
        <button
          onClick={onRetry}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Try Again
        </button>
      )}
    </div>
  )
}

// Async Boundary for handling Promise rejections
export interface AsyncBoundaryProps {
  children: ReactNode
  loading?: ReactNode
  error?: ReactNode
  onError?: (error: Error) => void
}

export const AsyncBoundary: React.FC<AsyncBoundaryProps> = ({
  children,
  loading = <LoadingSpinner size="large" />,
  error,
  onError,
}) => {
  return (
    <ErrorBoundary
      fallback={error}
      onError={onError ? (err) => onError(err) : undefined}
    >
      <Suspense fallback={loading}>
        {children}
      </Suspense>
    </ErrorBoundary>
  )
}

// Specialized Error Boundaries for different contexts
export interface PhotoErrorBoundaryProps {
  children: ReactNode
  onError?: (error: Error) => void
}

export const PhotoErrorBoundary: React.FC<PhotoErrorBoundaryProps> = ({
  children,
  onError,
}) => {
  return (
    <ErrorBoundary
      fallback={
        <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center">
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
            <p className="text-sm text-gray-500">Failed to load image</p>
          </div>
        </div>
      }
      onError={onError}
    >
      {children}
    </ErrorBoundary>
  )
}

export interface AlbumErrorBoundaryProps {
  children: ReactNode
  onError?: (error: Error) => void
}

export const AlbumErrorBoundary: React.FC<AlbumErrorBoundaryProps> = ({
  children,
  onError,
}) => {
  return (
    <ErrorBoundary
      fallback={
        <div className="border border-red-200 rounded-lg p-6 bg-red-50">
          <div className="text-center">
            <svg
              className="w-12 h-12 text-red-400 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
            <h3 className="text-lg font-medium text-red-900 mb-2">Album Error</h3>
            <p className="text-red-700">Unable to load album content</p>
          </div>
        </div>
      }
      onError={onError}
    >
      {children}
    </ErrorBoundary>
  )
}

// Hook for handling loading states
export interface UseLoadingState<T> {
  data: T | null
  loading: boolean
  error: Error | null
  retry: () => void
}

export function useAsyncOperation<T>(
  operation: () => Promise<T>,
  dependencies: React.DependencyList = [],
): UseLoadingState<T> {
  const [state, setState] = React.useState<{
    data: T | null
    loading: boolean
    error: Error | null
  }>({
    data: null,
    loading: true,
    error: null,
  })

  const executeOperation = React.useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }))

    try {
      const result = await operation()
      setState({ data: result, loading: false, error: null })
    } catch (error) {
      setState({
        data: null,
        loading: false,
        error: error instanceof Error ? error : new Error('Unknown error'),
      })
    }
  }, dependencies) // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    executeOperation()
  }, [executeOperation])

  const retry = React.useCallback(() => {
    executeOperation()
  }, [executeOperation])

  return {
    ...state,
    retry,
  }
}
