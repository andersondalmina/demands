import { describe, expect, it } from 'vitest'
import { avatarColor, initials } from './people'

describe('initials', () => {
  it('uses first and last word', () => {
    expect(initials('Ana Souza')).toBe('AS')
    expect(initials('  maria da silva ')).toBe('MS')
  })
  it('uses one letter for a single name', () => {
    expect(initials('Bruno')).toBe('B')
  })
  it('shows ? when nobody is assigned', () => {
    expect(initials('')).toBe('?')
    expect(initials('   ')).toBe('?')
  })
})

describe('avatarColor', () => {
  it('is stable and case-insensitive for the same person', () => {
    expect(avatarColor('Ana Souza')).toBe(avatarColor('  ana souza'))
  })
  it('uses a neutral color for unassigned', () => {
    expect(avatarColor('')).toBe('#6B6B65')
  })
})
