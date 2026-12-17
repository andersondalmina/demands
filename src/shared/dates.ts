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

/** "Dec 27". Given `today`, adds the year when it differs from today's: "Jan 6, 2027". */
export function shortDate(day: number, today?: number): string {
  const date = dateOfDay(day)
  const label = `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`
  const year = date.getUTCFullYear()
  if (today === undefined || year === dateOfDay(today).getUTCFullYear()) return label
  return `${label}, ${String(year).padStart(4, '0')}`
}

export const weekdayDate = (day: number) => `${WEEKDAYS[dateOfDay(day).getUTCDay()]}, ${shortDate(day)}`

/** The dates the app accepts. Catches mistyped years such as 0202 or 20266. */
export const MIN_DATE = '1970-01-01'
export const MAX_DATE = '2099-12-31'
export const DATE_RANGE_ERROR = `Dates must be between ${MIN_DATE.slice(0, 4)} and ${MAX_DATE.slice(0, 4)}`

/** True for '' (no date) or a real calendar date within the accepted range. */
export function isAllowedDate(iso: string): boolean {
  if (iso === '') return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso < MIN_DATE || iso > MAX_DATE) return false
  // A day that does not exist, such as Feb 30, rolls over to another day.
  return isoOfDay(dayNumber(iso)!) === iso
}
