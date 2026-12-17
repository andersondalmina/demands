import type { Status } from '@shared/types'

/** Full class strings so Tailwind can see them. */
export const STATUS_STYLE: Record<Status, { pill: string; dot: string }> = {
  'In progress': { pill: 'bg-st-progress-bg text-st-progress-fg', dot: 'bg-st-progress-dot' },
  Waiting: { pill: 'bg-st-waiting-bg text-st-waiting-fg', dot: 'bg-st-waiting-dot' },
  Blocked: { pill: 'bg-st-blocked-bg text-st-blocked-fg', dot: 'bg-st-blocked-dot' },
  Done: { pill: 'bg-st-done-bg text-st-done-fg', dot: 'bg-st-done-dot' }
}
