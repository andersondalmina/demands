import type { IpcMain } from 'electron'
import { API_METHODS, channel, type DemandsApi } from '../shared/types'
import type { Store } from './store'

// The store is synchronous; IPC makes every call async. This keeps the two in sync at compile time.
type Sync<T> = { [K in keyof T]: T[K] extends (...args: infer A) => Promise<infer R> ? (...args: A) => R : never }
type StoreApi = Sync<DemandsApi>

export function registerIpc(ipcMain: IpcMain, store: Store): void {
  const api: StoreApi = store
  for (const method of API_METHODS) {
    ipcMain.handle(channel(method), (_event, ...args: unknown[]) =>
      (api[method] as (...a: unknown[]) => unknown).apply(store, args)
    )
  }
}
