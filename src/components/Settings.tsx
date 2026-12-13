import { useEffect, useState } from 'react'
import { State } from '../../shared/types'
import { Dict } from '../i18n'
import { Btn, Row } from './Card'
interface P { st: State; t: Dict; upd: (f: (s: State) => State) => void; notify: (m: string, bad?: boolean) => void; ask: (text: string, yes: () => void) => void
  addFolder: () => void; rescan: () => void; replace: (s: State) => void }
export function SettingsScreen({ st, t, upd, notify, ask, addFolder, rescan, replace }: P) {
  const [ver, setVer] = useState('')
  useEffect(() => { window.zvx.version().then(setVer) }, [])
  const set = (patch: Partial<State['settings']>) => upd(s => ({ ...s, settings: { ...s.settings, ...patch } }))
  const ru = st.settings.lang === 'ru'
  const tg = (on: boolean) => on ? (ru ? 'Вкл' : 'On') : (ru ? 'Выкл' : 'Off')
  return (<div className="settings">
    <h1>{t.settings}</h1>
    <Row title={ru ? 'Общие' : 'General'}>
      {[<Btn key="l" onClick={() => set({ lang: ru ? 'en' : 'ru' })}>{ru ? 'Язык: Русский' : 'Language: English'}</Btn>,
        <Btn key="fs" onClick={() => set({ startFullscreen: !st.settings.startFullscreen })}>{ru ? 'Полный экран при запуске: ' : 'Fullscreen on start: '}{tg(st.settings.startFullscreen)}</Btn>,
        <Btn key="an" onClick={() => set({ animations: !st.settings.animations })}>{ru ? 'Анимации: ' : 'Animations: '}{tg(st.settings.animations)}</Btn>,
        <Btn key="as" onClick={() => ask(ru ? (st.settings.autostart ? 'Отключить автозапуск вместе с Windows?' : 'Запускать Zorvixel TV вместе с Windows?') : (st.settings.autostart ? 'Disable start with Windows?' : 'Start Zorvixel TV with Windows?'), async () => {
          const r = await window.zvx.setAutostart(!st.settings.autostart); if (r.ok) set({ autostart: !st.settings.autostart }); else notify(r.error ?? 'Ошибка', true) })}>
          {ru ? 'Автозапуск с Windows: ' : 'Start with Windows: '}{tg(st.settings.autostart)}</Btn>,
        <Btn key="f11" onClick={() => window.zvx.toggleFullscreen()}>{ru ? 'Полный экран сейчас (F11)' : 'Toggle fullscreen (F11)'}</Btn>]}
    </Row>
    <Row title={ru ? 'Папки медиатеки' : 'Library folders'} empty={ru ? 'Папки не выбраны' : 'No folders selected'}
      actions={<><Btn onClick={addFolder}>{t.addFolder}</Btn><Btn onClick={rescan}>{ru ? 'Пересканировать' : 'Rescan'}</Btn></>}>
      {st.settings.folders.map(f => <Btn key={f} onClick={() => ask(`${ru ? 'Убрать папку из списка? Файлы не удаляются.' : 'Remove folder from list? Files are not deleted.'}\n${f}`, () => set({ folders: st.settings.folders.filter(x => x !== f) }))}>✕ {f}</Btn>)}
    </Row>
    <Row title={ru ? 'Приложения' : 'Apps'} empty={t.emptyApps}>
      {st.apps.map(a => <Btn key={a.id} onClick={() => ask(`${ru ? 'Убрать из интерфейса' : 'Remove from UI'}: ${a.name}?`, () => upd(s => ({ ...s, apps: s.apps.filter(x => x.id !== a.id), favorites: s.favorites.filter(x => x !== 'app:' + a.id) })))}>✕ {a.name}</Btn>)}
    </Row>
    <Row title={ru ? 'Данные' : 'Data'}>
      {[<Btn key="c" danger onClick={() => ask(ru ? 'Очистить историю просмотра? Позиции видео будут сброшены.' : 'Clear watch history? Saved positions will be reset.', () => { upd(s => ({ ...s, media: s.media.map(m => ({ ...m, position: 0, lastPlayed: undefined })) })); notify(ru ? 'История очищена' : 'History cleared') })}>{ru ? 'Очистить историю просмотра' : 'Clear watch history'}</Btn>,
        <Btn key="e" onClick={async () => { const r = await window.zvx.exportBackup(); if (!r.ok) notify(r.error ?? 'Ошибка', true) }}>{ru ? 'Создать резервную копию' : 'Create backup'}</Btn>,
        <Btn key="i" danger onClick={() => ask(ru ? 'Восстановить из копии? Текущие настройки будут заменены.' : 'Restore from backup? Current data will be replaced.', async () => { const r = await window.zvx.importBackup(); if (!r.ok) notify(r.error ?? 'Ошибка', true); else if (r.data) { replace(r.data); notify(ru ? 'Данные восстановлены' : 'Restored') } })}>{ru ? 'Восстановить из копии' : 'Restore backup'}</Btn>]}
    </Row>
    <p className="about">Zorvixel TV {ver} — {ru ? 'самостоятельная оболочка для ПК, не является Google TV или Android TV.' : 'a standalone desktop shell; not Google TV or Android TV.'}</p>
  </div>)
}
