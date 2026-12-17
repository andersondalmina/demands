import { describe, expect, it } from 'vitest'
import { dayNumber, shortDate } from './dates'

const day = (iso: string) => dayNumber(iso)!
const today = day('2026-12-17')

describe('shortDate', () => {
  it('leaves out the year by default and for the current year', () => {
    expect(shortDate(day('2027-01-06'))).toBe('Jan 6')
    expect(shortDate(day('2026-12-20'), today)).toBe('Dec 20')
  })
  it('adds other years in full, so a mistyped year shows', () => {
    expect(shortDate(day('2027-01-06'), today)).toBe('Jan 6, 2027')
    expect(shortDate(day('0202-12-01'), today)).toBe('Dec 1, 0202')
  })
})
