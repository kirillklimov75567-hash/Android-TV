import { app } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { defaultState, State } from '../shared/types'

const file = () => path.join(app.getPath('userData'), 'state.json')
export function log(msg: string, err?: unknown) {
  try {
    const m = err instanceof Error ? err.message : err ? String(err) : ''
    fs.appendFileSync(path.join(app.getPath('userData'), 'zorvixel.log'), `${new Date().toISOString()} ${msg} ${m}\n`)
  } catch { /* логирование не должно ломать приложение */ }
}
export function isValidState(s: any): s is State {
  return !!s && s.version === 1 && Array.isArray(s.apps) && Array.isArray(s.media) && Array.isArray(s.favorites) &&
    !!s.settings && Array.isArray(s.settings.folders) &&
    s.apps.every((a: any) => a && typeof a.id === 'string' && typeof a.name === 'string' && ['exe', 'url', 'internal'].includes(a.kind) && typeof a.target === 'string') &&
    s.media.every((m: any) => m && typeof m.id === 'string' && typeof m.path === 'string')
}
export function readState(): State {
  try { const s = JSON.parse(fs.readFileSync(file(), 'utf8')); if (isValidState(s)) return s; log('state.json не прошёл проверку, используются значения по умолчанию') }
  catch (e: any) { if (e.code !== 'ENOENT') log('Ошибка чтения state.json', e) }
  return defaultState()
}
export function writeState(s: State) {
  fs.mkdirSync(path.dirname(file()), { recursive: true })
  const tmp = file() + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(s, null, 2)); fs.renameSync(tmp, file())
}
