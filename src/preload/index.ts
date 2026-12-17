import { contextBridge, ipcRenderer } from 'electron'
import { API_METHODS, channel, type DemandsApi } from '../shared/types'

const api = Object.fromEntries(
  API_METHODS.map((method) => [method, (...args: unknown[]) => ipcRenderer.invoke(channel(method), ...args)])
) as unknown as DemandsApi

contextBridge.exposeInMainWorld('api', api)
