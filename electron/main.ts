import { app, BrowserWindow, dialog, ipcMain, net, protocol, session, shell } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { AppEntry, MediaItem, Result, State } from '../shared/types'
import { isValidState, log, readState, writeState } from './storage'
import { scan, toItem } from './media'

protocol.registerSchemesAsPrivileged([{ scheme: 'zvx-media', privileges: { stream: true, supportFetchAPI: true, bypassCSP: false } }])
const DEV_URL = process.env.VITE_DEV_SERVER_URL
let cache: State
let win: BrowserWindow | null = null
const fail = <T = undefined>(error: string): Result<T> => ({ ok: false, error })
const rid = () => crypto.randomUUID()

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 960, minHeight: 540, backgroundColor: '#0a0610', show: false, autoHideMenuBar: true,
    fullscreen: cache.settings.startFullscreen,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true }
  })
  win.setMenuBarVisibility(false)
  win.once('ready-to-show', () => win?.show())
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); return { action: 'deny' } })
  win.webContents.on('will-navigate', e => { if (!DEV_URL || !e.url.startsWith(DEV_URL)) e.preventDefault() })
  if (DEV_URL) win.loadURL(DEV_URL); else win.loadFile(path.join(__dirname, '../../dist/index.html'))
}

app.whenReady().then(() => {
  cache = readState()
  protocol.handle('zvx-media', req => {
    try {
      const p = decodeURIComponent(new URL(req.url).pathname.slice(1))
      if (!cache.media.some(m => m.path === p) || !fs.existsSync(p)) return new Response('Not found', { status: 404 })
      return net.fetch(pathToFileURL(p).toString(), { headers: req.headers })
    } catch (e) { log('zvx-media', e); return new Response('Error', { status: 500 }) }
  })
  if (!DEV_URL) session.defaultSession.webRequest.onHeadersReceived((d, cb) => cb({ responseHeaders: { ...d.responseHeaders,
    'Content-Security-Policy': ["default-src 'self'; img-src 'self' data: https:; media-src zvx-media:; style-src 'self' 'unsafe-inline'; script-src 'self'"] } }))
  createWindow()
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow() })
})
app.on('window-all-closed', () => app.quit())

ipcMain.handle('state:load', () => {
  const missing = cache.apps.filter(a => a.kind === 'exe' && !fs.existsSync(a.target)).map(a => a.id)
    .concat(cache.media.filter(m => !fs.existsSync(m.path)).map(m => m.id))
  return { state: cache, missing }
})
ipcMain.handle('state:save', (_e, s: unknown): Result => {
  if (!isValidState(s)) return fail('Некорректные данные состояния')
  try { writeState(s); cache = s; return { ok: true } } catch (e) { log('save', e); return fail('Не удалось сохранить данные на диск') }
})

async function exeIcon(p: string) { try { return (await app.getFileIcon(p, { size: 'large' })).toDataURL() } catch { return undefined } }
ipcMain.handle('app:addExe', async (): Promise<Result<AppEntry>> => {
  const r = await dialog.showOpenDialog(win!, { title: 'Выберите программу или ярлык', properties: ['openFile'], filters: [{ name: 'Программы и ярлыки', extensions: ['exe', 'lnk'] }] })
  if (r.canceled || !r.filePaths[0]) return { ok: true }
  const p = r.filePaths[0]
  return { ok: true, data: { id: rid(), name: path.basename(p, path.extname(p)), kind: 'exe', target: p, icon: await exeIcon(p) } }
})
ipcMain.handle('app:addUrl', (_e, name: string, url: string): Result<AppEntry> => {
  try {
    const u = new URL(url.trim())
    if (!['http:', 'https:'].includes(u.protocol)) return fail('Допустимы только ссылки http:// и https://')
    return { ok: true, data: { id: rid(), name: (name || u.hostname).trim().slice(0, 60), kind: 'url', target: u.toString() } }
  } catch { return fail('Некорректная ссылка. Пример: https://example.com') }
})
ipcMain.handle('app:pickIcon', async (): Promise<Result<string>> => {
  const r = await dialog.showOpenDialog(win!, { properties: ['openFile'], filters: [{ name: 'Изображения', extensions: ['png', 'jpg', 'jpeg', 'webp', 'ico'] }] })
  if (r.canceled || !r.filePaths[0]) return { ok: true }
  try {
    const p = r.filePaths[0]
    if (fs.statSync(p).size > 2_000_000) return fail('Файл больше 2 МБ')
    const mime = path.extname(p).toLowerCase() === '.png' ? 'image/png' : path.extname(p).toLowerCase() === '.webp' ? 'image/webp' : path.extname(p).toLowerCase() === '.ico' ? 'image/x-icon' : 'image/jpeg'
    return { ok: true, data: `data:${mime};base64,${fs.readFileSync(p).toString('base64')}` }
  } catch (e) { log('pickIcon', e); return fail('Не удалось прочитать изображение') }
})
ipcMain.handle('app:launch', async (_e, id: string): Promise<Result> => {
  const a = cache.apps.find(x => x.id === id)
  if (!a) return fail('Приложение не найдено в списке')
  try {
    if (a.kind === 'url') {
      const u = new URL(a.target); if (!['http:', 'https:'].includes(u.protocol)) return fail('Недопустимая ссылка')
      await shell.openExternal(u.toString()); return { ok: true }
    }
    if (a.kind === 'exe') {
      if (!fs.existsSync(a.target)) return fail(`Файл не найден: ${a.target}. Удалите карточку или добавьте программу вручную.`)
      if (!['.exe', '.lnk'].includes(path.extname(a.target).toLowerCase())) return fail('Поддерживаются только .exe и .lnk')
      const err = await shell.openPath(a.target); return err ? fail(`Не удалось запустить: ${err}`) : { ok: true }
    }
    return fail('Это внутренний раздел')
  } catch (e) { log('launch', e); return fail('Ошибка запуска') }
})

const pickVideoItems = (paths: string[]) => paths.map(toItem).filter((x): x is MediaItem => !!x)
ipcMain.handle('media:addVideos', async (): Promise<Result<MediaItem[]>> => {
  const r = await dialog.showOpenDialog(win!, { title: 'Добавить видео', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Видео', extensions: ['mp4', 'mkv', 'avi', 'mov', 'webm', 'm4v', 'wmv', 'flv', 'ogv', 'mpg', 'mpeg', 'ts'] }] })
  return { ok: true, data: r.canceled ? [] : pickVideoItems(r.filePaths) }
})
ipcMain.handle('media:addFolder', async (): Promise<Result<{ folder: string; items: MediaItem[] }>> => {
  const r = await dialog.showOpenDialog(win!, { title: 'Папка с видео', properties: ['openDirectory'] })
  if (r.canceled || !r.filePaths[0]) return { ok: true }
  return { ok: true, data: { folder: r.filePaths[0], items: scan(r.filePaths[0]) } }
})
ipcMain.handle('media:scan', (_e, folders: string[]): Result<MediaItem[]> =>
  ({ ok: true, data: (Array.isArray(folders) ? folders : []).filter(f => fs.existsSync(f)).flatMap(f => scan(f)) }))
ipcMain.handle('media:openExternal', async (_e, id: string): Promise<Result> => {
  const m = cache.media.find(x => x.id === id)
  if (!m) return fail('Видео нет в библиотеке')
  if (!fs.existsSync(m.path)) return fail('Файл не найден. Возможно, он перемещён или удалён.')
  const err = await shell.openPath(m.path)
  return err ? fail(`Не удалось открыть во внешнем плеере: ${err}`) : { ok: true }
})

ipcMain.handle('backup:export', async (): Promise<Result> => {
  const r = await dialog.showSaveDialog(win!, { defaultPath: `zorvixel-backup-${new Date().toISOString().slice(0, 10)}.json`, filters: [{ name: 'JSON', extensions: ['json'] }] })
  if (r.canceled || !r.filePath) return { ok: true }
  try { fs.writeFileSync(r.filePath, JSON.stringify(cache, null, 2)); return { ok: true } } catch (e) { log('export', e); return fail('Не удалось записать резервную копию') }
})
ipcMain.handle('backup:import', async (): Promise<Result<State>> => {
  const r = await dialog.showOpenDialog(win!, { properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] })
  if (r.canceled || !r.filePaths[0]) return { ok: true }
  try {
    const s = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'))
    if (!isValidState(s)) return fail('Файл не является резервной копией Zorvixel TV')
    writeState(s); cache = s; return { ok: true, data: s }
  } catch (e) { log('import', e); return fail('Не удалось прочитать резервную копию') }
})
ipcMain.handle('sys:autostart', (_e, on: boolean): Result => {
  try { app.setLoginItemSettings({ openAtLogin: !!on }); return { ok: true } } catch (e) { log('autostart', e); return fail('Не удалось изменить автозапуск') }
})
ipcMain.handle('sys:fullscreen', () => { if (!win) return false; win.setFullScreen(!win.isFullScreen()); return win.isFullScreen() })
ipcMain.handle('sys:version', () => app.getVersion())
