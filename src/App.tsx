import { useCallback, useEffect, useRef, useState } from 'react'
import { AppEntry, EMBEDDABLE, MediaItem, State } from '../shared/types'
import { T } from './i18n'
import { useSpatialNav } from './nav'
import { Logo } from './components/Logo'
import { Btn, Card, Row } from './components/Card'
import { Player } from './components/Player'
import { SettingsScreen } from './components/Settings'

type Screen = 'home' | 'search' | 'settings'
type Modal = { t: 'url' } | { t: 'edit'; id: string } | { t: 'menu'; kind: 'app' | 'media'; id: string } | { t: 'confirm'; text: string; yes: () => void } | null
const ext = (p: string) => p.slice(p.lastIndexOf('.')).toLowerCase()
const fmtSize = (b: number) => b > 1e9 ? (b / 1e9).toFixed(1) + ' ГБ' : (b / 1e6).toFixed(0) + ' МБ'

export default function App() {
  const [st, setSt] = useState<State | null>(null); const ref = useRef<State | null>(null)
  const [missing, setMissing] = useState<string[]>([]); const [screen, setScreen] = useState<Screen>('home')
  const [modal, setModal] = useState<Modal>(null); const [player, setPlayer] = useState<MediaItem | null>(null)
  const [toast, setToast] = useState<{ m: string; bad: boolean } | null>(null); const [q, setQ] = useState(''); const [sort, setSort] = useState<'name' | 'date'>('name')
  const [busy, setBusy] = useState(false); const [fatal, setFatal] = useState('')
  useSpatialNav()

  const notify = useCallback((m: string, bad = false) => { setToast({ m, bad }); setTimeout(() => setToast(null), 5000) }, [])
  const upd = useCallback((f: (s: State) => State) => {
    const n = f(ref.current!); ref.current = n; setSt(n)
    window.zvx.saveState(n).then(r => { if (!r.ok) notify(r.error ?? 'Не удалось сохранить', true) })
  }, [notify])
  const replace = (s: State) => { ref.current = s; setSt(s); window.zvx.loadState().then(r => setMissing(r.missing)) }
  useEffect(() => { window.zvx.loadState().then(r => { ref.current = r.state; setSt(r.state); setMissing(r.missing) }).catch(e => setFatal(String(e))) }, [])
  useEffect(() => { document.body.classList.toggle('noanim', st ? !st.settings.animations : false) }, [st?.settings.animations])
  useEffect(() => { setTimeout(() => (document.querySelector('[data-f]') as HTMLElement | null)?.focus(), 80) }, [screen, !!st])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).tagName === 'INPUT'
      if (e.key === 'F11') { e.preventDefault(); window.zvx.toggleFullscreen() }
      else if (e.key === 'Home' && !typing) { setModal(null); setPlayer(null); setScreen('home') }
      else if (e.key === 'Escape' || (e.key === 'Backspace' && !typing)) {
        if (modal) setModal(null); else if (player) setPlayer(null); else if (screen !== 'home') setScreen('home')
      }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })
  if (fatal) return <div className="fatal">Не удалось загрузить данные: {fatal}</div>
  if (!st) return <div className="fatal">…</div>
  const t = T(st.settings.lang); const ru = st.settings.lang === 'ru'
  const ask = (text: string, yes: () => void) => setModal({ t: 'confirm', text, yes })
  const isFav = (k: string) => st.favorites.includes(k)
  const toggleFav = (k: string) => upd(s => ({ ...s, favorites: s.favorites.includes(k) ? s.favorites.filter(x => x !== k) : [...s.favorites, k] }))

  const merge = (items: MediaItem[]) => upd(s => { const have = new Map(s.media.map(m => [m.id, m])); items.forEach(i => { if (!have.has(i.id)) have.set(i.id, i) }); return { ...s, media: [...have.values()] } })
  const addExe = async () => { const r = await window.zvx.addExe(); if (!r.ok) return notify(r.error!, true); if (r.data) { const a = r.data; upd(s => ({ ...s, apps: [...s.apps, a] })) } }
  const addVideos = async () => { const r = await window.zvx.addVideos(); if (!r.ok) return notify(r.error!, true); if (r.data?.length) merge(r.data) }
  const addFolder = async () => {
    setBusy(true); const r = await window.zvx.addFolder(); setBusy(false)
    if (!r.ok) return notify(r.error!, true); if (!r.data) return
    const { folder, items } = r.data
    upd(s => ({ ...s, settings: { ...s.settings, folders: s.settings.folders.includes(folder) ? s.settings.folders : [...s.settings.folders, folder] } }))
    merge(items); notify(ru ? `Найдено видео: ${items.length}` : `Videos found: ${items.length}`)
  }
  const rescan = async () => { setBusy(true); const r = await window.zvx.scanFolders(st.settings.folders); setBusy(false); if (r.ok && r.data) { merge(r.data); notify(ru ? `Просканировано, видео: ${r.data.length}` : `Scanned, videos: ${r.data.length}`) } else notify(r.error ?? 'Ошибка', true) }
  const launch = async (a: AppEntry) => {
    if (a.kind === 'internal') return setScreen('settings')
    const r = await window.zvx.launchApp(a.id); if (!r.ok) notify(r.error!, true)
  }
  const external = async (m: MediaItem) => { const r = await window.zvx.openMedia(m.id); if (!r.ok) notify(r.error!, true) }
  const play = (m: MediaItem) => {
    if (missing.includes(m.id)) return notify(ru ? 'Файл не найден. Уберите его из библиотеки или верните на место.' : 'File not found.', true)
    if (EMBEDDABLE.includes(ext(m.path))) setPlayer(m); else { notify(ru ? 'Формат не поддерживается встроенным плеером — открываю во внешнем.' : 'Unsupported by built-in player — opening externally.'); external(m) }
  }
  const progress = (id: string, pos: number, dur: number) => upd(s => ({ ...s, media: s.media.map(m => m.id === id ? { ...m, position: pos, duration: dur, lastPlayed: Date.now() } : m) }))
  const move = (id: string, d: -1 | 1) => upd(s => { const i = s.apps.findIndex(a => a.id === id), j = i + d; if (i < 0 || j < 0 || j >= s.apps.length) return s; const apps = [...s.apps]; [apps[i], apps[j]] = [apps[j], apps[i]]; return { ...s, apps } })

  const reorder = (from: string, to: string) => upd(s => { const apps = [...s.apps]; const i = apps.findIndex(x => x.id === from), j = apps.findIndex(x => x.id === to); if (i < 0 || j < 0) return s; apps.splice(j, 0, apps.splice(i, 1)[0]); return { ...s, apps } })
  const appCard = (a: AppEntry) => <Card key={a.id} dragId={a.id} onReorder={reorder} round title={a.name} img={a.icon} fav={isFav('app:' + a.id)} dim={missing.includes(a.id)} badge={missing.includes(a.id) ? t.missing : undefined}
    sub={a.kind === 'url' ? new URL(a.target).hostname : undefined} onOpen={() => launch(a)} onMenu={() => setModal({ t: 'menu', kind: 'app', id: a.id })} />
  const mediaCard = (m: MediaItem) => <Card key={m.id} title={m.title} fav={isFav('media:' + m.id)} dim={missing.includes(m.id)} badge={missing.includes(m.id) ? t.missing : undefined}
    sub={`${ext(m.path).slice(1).toUpperCase()} · ${fmtSize(m.size)}`} progress={m.duration > 0 && m.position > 5 ? m.position / m.duration : undefined} onOpen={() => play(m)} onMenu={() => setModal({ t: 'menu', kind: 'media', id: m.id })} />

  const sorted = [...st.media].sort((a, b) => sort === 'name' ? a.title.localeCompare(b.title) : b.mtime - a.mtime)
  const cont = st.media.filter(m => m.position > 5 && m.lastPlayed).sort((a, b) => b.lastPlayed! - a.lastPlayed!)
  const favApps = st.apps.filter(a => isFav('app:' + a.id)), favMedia = st.media.filter(m => isFav('media:' + m.id))
  const ql = q.trim().toLowerCase()
  const rApps = st.apps.filter(a => a.name.toLowerCase().includes(ql)), rMedia = st.media.filter(m => m.title.toLowerCase().includes(ql))
  const rFav = [...favApps.filter(a => rApps.includes(a)), ...favMedia.filter(m => rMedia.includes(m))]

  return (<div className="shell">
    <header className="nav"><Logo />
      <nav>{(['home', 'search', 'settings'] as Screen[]).map(s => <button key={s} data-f className={screen === s ? 'on' : ''} onClick={() => setScreen(s)}>{t[s]}</button>)}</nav></header>
    <main>
      {screen === 'home' && <>
        <Row title={t.feat} empty={t.emptyFeat} />
        <Row title={t.apps} empty={t.emptyApps} actions={<><Btn onClick={addExe}>{t.addApp}</Btn><Btn onClick={() => setModal({ t: 'url' })}>{t.addUrl}</Btn></>}>{st.apps.map(appCard)}</Row>
        <Row title={t.cont} empty={t.emptyCont}>{cont.map(mediaCard)}</Row>
        <Row title={t.movies} empty={t.emptyMovies} />
        <Row title={t.yt} empty={t.emptyYt}>{st.apps.filter(a => a.kind === 'url' && /youtube|youtu\.be/i.test(a.target)).map(appCard)}</Row>
        <Row title={t.lib} empty={t.emptyLib} actions={<><Btn onClick={addVideos}>{t.addVideo}</Btn><Btn onClick={addFolder}>{t.addFolder}</Btn><Btn onClick={() => setSort(sort === 'name' ? 'date' : 'name')}>{ru ? (sort === 'name' ? 'Сортировка: имя' : 'Сортировка: дата') : (sort === 'name' ? 'Sort: name' : 'Sort: date')}</Btn></>}>{sorted.map(mediaCard)}</Row>
        <Row title={t.favs} empty={t.emptyFav}>{[...favApps.map(appCard), ...favMedia.map(mediaCard)]}</Row>
      </>}
      {screen === 'search' && <div className="searchscr">
        <input data-f autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder={t.q} />
        {ql && !rApps.length && !rMedia.length && <p className="empty big">{t.nothing}</p>}
        {ql && rApps.length > 0 && <Row title={t.apps}>{rApps.map(appCard)}</Row>}
        {ql && rMedia.length > 0 && <Row title={t.lib}>{rMedia.map(mediaCard)}</Row>}
        {ql && rFav.length > 0 && <Row title={t.favs}>{rFav.map(x => 'kind' in x ? appCard(x) : mediaCard(x))}</Row>}
      </div>}
      {screen === 'settings' && <SettingsScreen st={st} t={t} upd={upd} notify={notify} ask={ask} addFolder={addFolder} rescan={rescan} replace={replace} />}
    </main>
    {busy && <div className="busy">{ru ? 'Сканирование папки…' : 'Scanning…'}</div>}
    {toast && <div className={`toast ${toast.bad ? 'bad' : ''}`} role="alert">{toast.m}</div>}
    {player && <Player item={player} onClose={() => setPlayer(null)} onProgress={progress} onExternal={() => external(player)} />}
    {modal && <div className="scrim" onMouseDown={e => { if (e.target === e.currentTarget) setModal(null) }}><div className="modal">
      {modal.t === 'confirm' && <><p className="pre">{modal.text}</p><div className="acts"><Btn onClick={() => setModal(null)}>{t.cancel}</Btn><Btn danger onClick={() => { const y = modal.yes; setModal(null); y() }}>{t.yes}</Btn></div></>}
      {modal.t === 'url' && <UrlForm t={t} onCancel={() => setModal(null)} onSave={async (n, u) => { const r = await window.zvx.addUrl(n, u); if (!r.ok) return r.error!; upd(s => ({ ...s, apps: [...s.apps, r.data!] })); setModal(null); return '' }} />}
      {modal.t === 'edit' && <EditForm t={t} app={st.apps.find(a => a.id === modal.id)!} onCancel={() => setModal(null)} onSave={(name, icon) => { upd(s => ({ ...s, apps: s.apps.map(a => a.id === (modal as any).id ? { ...a, name, icon } : a) })); setModal(null) }} notify={notify} />}
      {modal.t === 'menu' && (() => {
        const m = modal; const key = (m.kind === 'app' ? 'app:' : 'media:') + m.id
        const close = () => setModal(null); const item = m.kind === 'media' ? st.media.find(x => x.id === m.id) : undefined
        return <div className="menu">
          <Btn onClick={() => { close(); if (m.kind === 'app') launch(st.apps.find(a => a.id === m.id)!); else play(item!) }}>{t.open}</Btn>
          {item && <Btn onClick={() => { close(); external(item) }}>{t.openExt}</Btn>}
          <Btn onClick={() => { toggleFav(key); close() }}>{isFav(key) ? t.unfav : t.fav}</Btn>
          {m.kind === 'app' && <><Btn onClick={() => setModal({ t: 'edit', id: m.id })}>{t.rename}</Btn><Btn onClick={() => { move(m.id, -1); close() }}>◀ {t.left}</Btn><Btn onClick={() => { move(m.id, 1); close() }}>{t.right} ▶</Btn></>}
          <Btn danger onClick={() => { close(); upd(s => ({ ...s, apps: s.apps.filter(a => a.id !== m.id), media: s.media.filter(x => x.id !== m.id), favorites: s.favorites.filter(f => f !== key) })) }}>{t.remove}</Btn>
        </div>
      })()}
    </div></div>}
  </div>)
}

function UrlForm({ t, onSave, onCancel }: { t: ReturnType<typeof T>; onSave: (n: string, u: string) => Promise<string>; onCancel: () => void }) {
  const [n, setN] = useState(''), [u, setU] = useState('https://'), [e, setE] = useState('')
  return <><input data-f autoFocus placeholder="Название" value={n} onChange={x => setN(x.target.value)} /><input data-f placeholder="https://…" value={u} onChange={x => setU(x.target.value)} />
    {e && <p className="err">{e}</p>}<div className="acts"><Btn onClick={onCancel}>{t.cancel}</Btn><Btn onClick={async () => setE(await onSave(n, u))}>{t.save}</Btn></div></>
}
function EditForm({ t, app, onSave, onCancel, notify }: { t: ReturnType<typeof T>; app: AppEntry; onSave: (n: string, i?: string) => void; onCancel: () => void; notify: (m: string, b?: boolean) => void }) {
  const [n, setN] = useState(app.name), [i, setI] = useState(app.icon)
  return <><input data-f autoFocus value={n} onChange={x => setN(x.target.value)} />
    <Btn onClick={async () => { const r = await window.zvx.pickIcon(); if (!r.ok) notify(r.error!, true); else if (r.data) setI(r.data) }}>Выбрать иконку…</Btn>
    <div className="acts"><Btn onClick={onCancel}>{t.cancel}</Btn><Btn onClick={() => n.trim() && onSave(n.trim().slice(0, 60), i)}>{t.save}</Btn></div></>
}
