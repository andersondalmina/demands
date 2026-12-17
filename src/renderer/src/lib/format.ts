const DAY_MS = 86_400_000
const time = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

export function formatWhen(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  if (now.getTime() - date.getTime() < 60_000) return 'Just now'

  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS)
  if (daysAgo === 0) return `Today, ${time(date)}`
  if (daysAgo > 0 && daysAgo < 7) return `${date.toLocaleDateString('en-GB', { weekday: 'short' })}, ${time(date)}`

  const day = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  return date.getFullYear() === now.getFullYear() ? day : `${day} ${date.getFullYear()}`
}

export function progressLabel(done: number, total: number): string {
  if (total === 0) return 'No demands yet'
  return `${done} of ${total} ${total === 1 ? 'demand' : 'demands'} done`
}

/** Readable text for an error, without the prefix Electron adds to errors from the main process. */
export function errorMessage(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error)
  return text.replace(/^Error invoking remote method '[^']*': (?:\w*Error: )?/, '')
}
