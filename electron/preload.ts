import { contextBridge, ipcRenderer } from 'electron'
import type { ZvxApi } from '../shared/types'
const inv = (c: string, ...a: unknown[]) => ipcRenderer.invoke(c, ...a)
const api: ZvxApi = {
  loadState: () => inv('state:load'), saveState: s => inv('state:save', s),
  addExe: () => inv('app:addExe'), addUrl: (n, u) => inv('app:addUrl', n, u), pickIcon: () => inv('app:pickIcon'),
  addVideos: () => inv('media:addVideos'), addFolder: () => inv('media:addFolder'), scanFolders: f => inv('media:scan', f),
  launchApp: id => inv('app:launch', id), openMedia: id => inv('media:openExternal', id),
  exportBackup: () => inv('backup:export'), importBackup: () => inv('backup:import'),
  setAutostart: b => inv('sys:autostart', b), toggleFullscreen: () => inv('sys:fullscreen'), version: () => inv('sys:version')
}
contextBridge.exposeInMainWorld('zvx', api)
