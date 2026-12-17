import { Store } from '../../../main/store'
import { API_METHODS, type DemandsApi } from '@shared/types'

/** Test double for window.api backed by the real SQLite store (in memory). */
export function createStoreApi(store = new Store(':memory:')): DemandsApi {
  const methods = API_METHODS.map((name) => [
    name,
    async (...args: unknown[]) => (store[name] as (...a: unknown[]) => unknown)(...args)
  ])
  return Object.fromEntries(methods) as unknown as DemandsApi
}
