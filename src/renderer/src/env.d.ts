import type { DemandsApi } from '@shared/types'

declare global {
  interface Window {
    api: DemandsApi
  }
}
