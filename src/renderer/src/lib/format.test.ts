import { describe, expect, it } from 'vitest'
import { errorMessage, formatWhen, progressLabel } from './format'

const at = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m, d, h, min).toISOString()
const NOW = new Date(2026, 11, 7, 12, 0) // Mon 7 Dec 2026, local time

describe('formatWhen', () => {
  it('says "Just now" within a minute', () => {
    expect(formatWhen(new Date(NOW.getTime() - 20_000).toISOString(), NOW)).toBe('Just now')
  })
  it('shows the time for earlier today', () => {
    expect(formatWhen(at(2026, 11, 7, 10, 42), NOW)).toBe('Today, 10:42')
  })
  it('shows weekday and time within the last week', () => {
    expect(formatWhen(at(2026, 11, 4, 16, 5), NOW)).toBe('Fri, 16:05')
  })
  it('shows the date for older entries', () => {
    expect(formatWhen(at(2026, 10, 28, 9, 0), NOW)).toBe('28 Nov')
  })
  it('adds the year when it differs', () => {
    expect(formatWhen(at(2025, 11, 1, 9, 0), NOW)).toBe('1 Dec 2025')
  })
})

describe('progressLabel', () => {
  it('counts done demands', () => {
    expect(progressLabel(1, 4)).toBe('1 of 4 demands done')
  })
  it('handles no demands', () => {
    expect(progressLabel(0, 0)).toBe('No demands yet')
  })
  it('uses singular for one demand', () => {
    expect(progressLabel(1, 1)).toBe('1 of 1 demand done')
  })
})

describe('errorMessage', () => {
  it('drops the prefix Electron adds to errors from the main process', () => {
    expect(errorMessage(new Error("Error invoking remote method 'api:addUpdate': Error: Text is required"))).toBe('Text is required')
  })
  it('keeps other messages as they are', () => {
    expect(errorMessage(new Error('disk full'))).toBe('disk full')
    expect(errorMessage('offline')).toBe('offline')
  })
})
