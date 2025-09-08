/**
 * AlbumCreateModal Component
 *
 * Modal form for creating new albums.
 * Includes form validation and error handling.
 */

import { X } from 'lucide-react'
import { useState } from 'react'

interface AlbumCreateModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: { name: string; description?: string }) => Promise<void>
}

export function AlbumCreateModal({ isOpen, onClose, onSubmit }: AlbumCreateModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name.trim()) {
      setError('Album name is required')
      return
    }

    setLoading(true)
    setError(null)

    try {
      await onSubmit({
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
      })

      // Reset form and close modal on success
      setFormData({ name: '', description: '' })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create album')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (!loading) {
      setFormData({ name: '', description: '' })
      setError(null)
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      aria-labelledby="modal-title"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
        <div className="relative transform overflow-hidden rounded-lg bg-white text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg">
          {/* Header */}
          <div className="flex items-center justify-between border-gray-200 border-b px-6 py-4">
            <h3 className="font-semibold text-gray-900 text-lg" id="modal-title">
              Create New Album
            </h3>
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-500 disabled:opacity-50"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 px-6 py-4">
              {error && (
                <div className="rounded-md bg-red-50 p-4">
                  <div className="flex">
                    <div className="ml-3">
                      <h3 className="font-medium text-red-800 text-sm">Error</h3>
                      <div className="mt-2 text-red-700 text-sm">{error}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Album Name */}
              <div>
                <label htmlFor="album-name" className="block font-medium text-gray-700 text-sm">
                  Album Name *
                </label>
                <input
                  type="text"
                  id="album-name"
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  disabled={loading}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-50"
                  placeholder="Enter album name"
                  maxLength={100}
                />
              </div>

              {/* Description */}
              <div>
                <label
                  htmlFor="album-description"
                  className="block font-medium text-gray-700 text-sm"
                >
                  Description
                </label>
                <textarea
                  id="album-description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  disabled={loading}
                  rows={3}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-50"
                  placeholder="Enter album description (optional)"
                  maxLength={500}
                />
                <p className="mt-1 text-gray-500 text-xs">
                  {formData.description.length}/500 characters
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end space-x-3 border-gray-200 border-t px-6 py-4">
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="rounded-md border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 text-sm shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !formData.name.trim()}
                className="rounded-md bg-blue-600 px-4 py-2 font-medium text-sm text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Create Album'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
