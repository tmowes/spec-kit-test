import { describe, test, expect } from 'bun:test'
import { cn } from '../../src/app/lib/utils'

describe('Utils', () => {
  test('cn function combines class names correctly', () => {
    const result = cn('bg-red-500', 'text-white', 'hover:bg-red-600')
    expect(result).toBe('bg-red-500 text-white hover:bg-red-600')
  })

  test('cn function handles conditional classes', () => {
    const isActive = true
    const result = cn('base-class', isActive && 'active-class', 'final-class')
    expect(result).toBe('base-class active-class final-class')
  })
})
