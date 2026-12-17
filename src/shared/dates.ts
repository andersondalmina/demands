/** Calendar dates are handled as whole days since 1970-01-01, so time zones and DST cannot shift them. */
const DAY_MS = 86_400_000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const dateOfDay = (day: number) => new Date(day * DAY_MS)

export function dayNumber(iso: string): number | null {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / DAY_MS
}

/** The local calendar day of `now`. */
export const todayNumber = (now: Date = new Date()) => Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS

export const isoOfDay = (day: number) => dateOfDay(day).toISOString().slice(0, 10)

export function shortDate(day: number): string {
  const date = dateOfDay(day)
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`
}

export const weekdayDate = (day: number) => `${WEEKDAYS[dateOfDay(day).getUTCDay()]}, ${shortDate(day)}`
