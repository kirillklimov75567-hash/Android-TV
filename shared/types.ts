export type AppKind = 'exe' | 'url' | 'internal'
export interface AppEntry { id: string; name: string; kind: AppKind; target: string; icon?: string }
export interface MediaItem { id: string; path: string; title: string; addedAt: number; mtime: number; size: number; position: number; duration: number; lastPlayed?: number }
export interface Settings { lang: 'ru' | 'en'; startFullscreen: boolean; autostart: boolean; animations: boolean; folders: string[] }
export interface State { version: 1; apps: AppEntry[]; media: MediaItem[]; favorites: string[]; settings: Settings }
export interface Result<T = undefined> { ok: boolean; error?: string; data?: T }
export interface ZvxApi {
  loadState(): Promise<{ state: State; missing: string[] }>
  saveState(s: State): Promise<Result>
  addExe(): Promise<Result<AppEntry>>
  addUrl(name: string, url: string): Promise<Result<AppEntry>>
  pickIcon(): Promise<Result<string>>
  addVideos(): Promise<Result<MediaItem[]>>
  addFolder(): Promise<Result<{ folder: string; items: MediaItem[] }>>
  scanFolders(folders: string[]): Promise<Result<MediaItem[]>>
  launchApp(id: string): Promise<Result>
  openMedia(id: string): Promise<Result>
  exportBackup(): Promise<Result>
  importBackup(): Promise<Result<State>>
  setAutostart(on: boolean): Promise<Result>
  toggleFullscreen(): Promise<boolean>
  version(): Promise<string>
}
export const EMBEDDABLE = ['.mp4', '.webm', '.m4v', '.ogv']
export const VIDEO_EXT = ['.mp4', '.mkv', '.avi', '.mov', '.webm', '.m4v', '.wmv', '.flv', '.ogv', '.mpg', '.mpeg', '.ts']
export const defaultState = (): State => ({
  version: 1, favorites: [], media: [],
  settings: { lang: 'ru', startFullscreen: true, autostart: false, animations: true, folders: [] },
  apps: [
    { id: 'app-youtube', name: 'YouTube', kind: 'url', target: 'https://www.youtube.com/tv' },
    { id: 'app-browser', name: 'Браузер', kind: 'url', target: 'https://www.google.com' },
    { id: 'app-vlc', name: 'VLC', kind: 'exe', target: 'C:\\Program Files\\VideoLAN\\VLC\\vlc.exe' },
    { id: 'app-settings', name: 'Настройки', kind: 'internal', target: 'settings' }
  ]
})
