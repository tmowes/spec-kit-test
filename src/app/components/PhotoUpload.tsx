/**
 * PhotoUpload Component
 *
 * Drag-and-drop photo upload component.
 * Supports multiple file uploads with progress tracking.
 */

import { AlertCircle, FileImage, Upload, X } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { cn } from '../lib/utils'

export type UploadFile = {
  file: File
  id: string
  progress: number
  error?: string
  uploaded?: boolean
}

interface PhotoUploadProps {
  onUpload: (files: File[]) => Promise<void>
  maxFiles?: number
  maxFileSize?: number
  accept?: string
  disabled?: boolean
  className?: string
}

const _DEFAULT_ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
const _DEFAULT_MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

export function PhotoUpload({
  onUpload,
  maxFiles = 10,
  maxFileSize = 5 * 1024 * 1024, // 5MB default
  accept = 'image/*',
  disabled = false,
  className,
}: PhotoUploadProps) {
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Parse accepted file types from accept prop
  const acceptedTypes = accept.split(',').map((type) => type.trim())

  const generateFileId = useCallback(() => Math.random().toString(36).substr(2, 9), [])

  const validateFile = useCallback(
    (file: File): string | null => {
      if (!acceptedTypes.includes(file.type)) {
        return `File type "${file.type}" is not supported. Please upload ${acceptedTypes.join(', ')}.`
      }
      if (file.size > maxFileSize) {
        return `File size must be less than ${Math.round(maxFileSize / 1024 / 1024)}MB.`
      }
      return null
    },
    [acceptedTypes, maxFileSize],
  )

  const processFiles = useCallback(
    (files: FileList | File[]) => {
      const fileArray = Array.from(files)
      const validFiles: File[] = []
      const newUploadFiles: UploadFile[] = []

      // Check if we would exceed max files
      if (uploadFiles.length + fileArray.length > maxFiles) {
        alert(`You can only upload up to ${maxFiles} files at once.`)
        return
      }

      for (const file of fileArray) {
        const error = validateFile(file)
        const fileId = generateFileId()

        if (error) {
          newUploadFiles.push({
            file,
            id: fileId,
            progress: 0,
            error,
          })
        } else {
          validFiles.push(file)
          newUploadFiles.push({
            file,
            id: fileId,
            progress: 0,
          })
        }
      }

      setUploadFiles((prev) => [...prev, ...newUploadFiles])

      if (validFiles.length > 0) {
        onUpload(validFiles)
      }
    },
    [uploadFiles.length, maxFiles, generateFileId, validateFile, onUpload],
  )

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    if (!disabled && e.dataTransfer.files) {
      processFiles(e.dataTransfer.files)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!disabled && e.target.files) {
      processFiles(e.target.files)
    }
    // Reset input value to allow selecting the same file again
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removeFile = (fileId: string) => {
    setUploadFiles((prev) => prev.filter((f) => f.id !== fileId))
  }
  const openFileDialog = () => {
    if (!disabled) {
      fileInputRef.current?.click()
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${Number.parseFloat((bytes / k ** i).toFixed(1))} ${sizes[i]}`
  }

  return (
    <div className={cn('w-full', className)}>
      {/* Drop Zone */}
      <button
        type="button"
        className={cn(
          'relative w-full rounded-lg border-2 border-dashed p-8 text-center transition-colors',
          isDragging && !disabled
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400',
          disabled && 'cursor-not-allowed bg-gray-50 opacity-50',
          !disabled && 'cursor-pointer hover:bg-gray-50',
        )}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={disabled ? undefined : openFileDialog}
        disabled={disabled}
        aria-label="Click to upload files or drag and drop"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedTypes.join(',')}
          onChange={handleFileSelect}
          className="sr-only"
          disabled={disabled}
        />

        <div className="mx-auto max-w-sm">
          <div className="mb-4 flex justify-center">
            <div className="rounded-full bg-gray-200 p-3">
              <Upload className="h-8 w-8 text-gray-400" />
            </div>
          </div>

          <h3 className="mb-2 font-semibold text-gray-900 text-lg">
            {isDragging ? 'Drop files here' : 'Upload photos'}
          </h3>

          <p className="mb-4 text-gray-600">
            Drag and drop your photos here, or click to browse
          </p>

          <div className="text-gray-500 text-xs">
            <p>Supported formats: {acceptedTypes.join(', ')}</p>
            <p>Maximum file size: {Math.round(maxFileSize / 1024 / 1024)}MB</p>
            <p>Maximum files: {maxFiles}</p>
          </div>
        </div>
      </button>

      {/* File List */}
      {uploadFiles.length > 0 && (
        <div className="mt-6 space-y-3">
          <h4 className="font-medium text-gray-900 text-sm">
            Uploading {uploadFiles.length} {uploadFiles.length === 1 ? 'file' : 'files'}
          </h4>

          {uploadFiles.map((uploadFile) => (
            <div
              key={uploadFile.id}
              className="flex items-center space-x-3 rounded-lg border border-gray-200 bg-white p-3"
            >
              {/* File Icon */}
              <div className="flex-shrink-0">
                {uploadFile.error ? (
                  <AlertCircle className="h-8 w-8 text-red-500" />
                ) : (
                  <FileImage className="h-8 w-8 text-gray-400" />
                )}
              </div>

              {/* File Info */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="truncate font-medium text-gray-900 text-sm">
                    {uploadFile.file.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeFile(uploadFile.id)}
                    className="ml-2 flex-shrink-0 text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-gray-500 text-xs">{formatFileSize(uploadFile.file.size)}</p>

                {/* Progress Bar */}
                {!uploadFile.error && (
                  <div className="mt-2">
                    <div className="h-1.5 w-full rounded-full bg-gray-200">
                      <div
                        className={cn(
                          'h-1.5 rounded-full transition-all duration-300',
                          uploadFile.uploaded ? 'bg-green-500' : 'bg-blue-500',
                        )}
                        style={{ width: `${uploadFile.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Error Message */}
                {uploadFile.error && (
                  <p className="mt-1 text-red-600 text-xs">{uploadFile.error}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
