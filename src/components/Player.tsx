import { useEffect, useRef, useState } from 'react'
import { MediaItem } from '../../shared/types'
import { Btn } from './Card'
export function Player({ item, onClose, onProgress, onExternal }: { item: MediaItem; onClose: () => void; onProgress: (id: string, pos: number, dur: number) => void; onExternal: () => void }) {
  const ref = useRef<HTMLVideoElement>(null); const last = useRef(0); const [err, setErr] = useState(false)
  const save = () => { const v = ref.current; if (v && v.duration) onProgress(item.id, v.currentTime, v.duration) }
  useEffect(() => { ref.current?.focus(); return () => save() }, [])
  return (<div className="player">
    <video ref={ref} src={`zvx-media://f/${encodeURIComponent(item.path)}`} controls autoPlay tabIndex={0}
      onLoadedMetadata={e => { const v = e.currentTarget; if (item.position > 5 && item.position < v.duration - 10) v.currentTime = item.position }}
      onTimeUpdate={() => { const n = Date.now(); if (n - last.current > 5000) { last.current = n; save() } }}
      onPause={save} onEnded={() => { const v = ref.current; if (v) onProgress(item.id, 0, v.duration) }} onError={() => setErr(true)} />
    <div className="playbar"><b>{item.title}</b><Btn onClick={onClose}>✕</Btn></div>
    {err && <div className="playerr"><p>Встроенный плеер не смог воспроизвести этот файл (формат или кодек не поддерживается).</p><Btn onClick={onExternal}>Открыть во внешнем плеере</Btn></div>}
  </div>)
}
