const PALETTE = ['#2F5BD3', '#A44F0E', '#2E6B4E', '#6E45B3', '#9A3A5E', '#2F6E7A']
const UNASSIGNED = '#6B6B65'

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  const first = words[0][0]
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

export function avatarColor(name: string): string {
  const key = name.trim().toLowerCase()
  if (!key) return UNASSIGNED
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return PALETTE[hash % PALETTE.length]
}
