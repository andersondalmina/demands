import type { Status } from '@shared/types'

/** Full class strings so Tailwind can see them. `bar` colors a timeline bar. */
export const STATUS_STYLE: Record<Status, { dot: string; text: string; bar: string; ring: string }> = {
  'In progress': {
    dot: 'bg-st-progress-dot',
    text: 'text-st-progress-dot',
    bar: 'border-st-progress-border bg-st-progress-bg text-st-progress-fg',
    ring: 'outline-st-progress-dot'
  },
  Waiting: {
    dot: 'bg-st-waiting-dot',
    text: 'text-st-waiting-dot',
    bar: 'border-st-waiting-border bg-st-waiting-bg text-st-waiting-fg',
    ring: 'outline-st-waiting-dot'
  },
  Blocked: {
    dot: 'bg-st-blocked-dot',
    text: 'text-st-blocked-dot',
    bar: 'border-st-blocked-border bg-st-blocked-bg text-st-blocked-fg',
    ring: 'outline-st-blocked-dot'
  },
  Done: {
    dot: 'bg-st-done-dot',
    text: 'text-st-done-dot',
    bar: 'border-st-done-border bg-st-done-bg text-st-done-fg',
    ring: 'outline-st-done-dot'
  }
}
