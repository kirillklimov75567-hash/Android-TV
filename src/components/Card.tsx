import { ReactNode } from 'react'
export interface CardProps { title: string; sub?: string; img?: string; round?: boolean; progress?: number; fav?: boolean; dim?: boolean; badge?: string; onOpen: () => void; onMenu?: () => void; dragId?: string; onReorder?: (from: string, to: string) => void }
export function Card(p: CardProps) {
  const letter = p.title.trim().charAt(0).toUpperCase() || '?'
  return (
    <div className={`card ${p.round ? 'round' : 'wide'} ${p.dim ? 'dim' : ''}`} role="button" tabIndex={0} data-f draggable={!!p.dragId}
      onDragStart={e => p.dragId && e.dataTransfer.setData('text/plain', p.dragId)} onDragOver={e => p.dragId && e.preventDefault()}
      onDrop={e => { const f = e.dataTransfer.getData('text/plain'); if (p.dragId && f && f !== p.dragId) p.onReorder?.(f, p.dragId) }}
      onClick={p.onOpen} onContextMenu={e => { e.preventDefault(); p.onMenu?.() }}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); p.onOpen() } else if (e.key === ' ' || e.key === 'ContextMenu') { e.preventDefault(); p.onMenu?.() } }}>
      <div className="thumb">
        {p.img ? <img src={p.img} alt="" draggable={false} /> : <span className="letter">{letter}</span>}
        {p.fav && <i className="star" title="★">★</i>}
        {p.progress !== undefined && <div className="bar"><div style={{ width: `${Math.min(100, p.progress * 100)}%` }} /></div>}
      </div>
      <div className="cap"><b>{p.title}</b>{(p.sub || p.badge) && <small>{p.badge ?? p.sub}</small>}</div>
    </div>)
}
export function Row({ title, empty, children, actions }: { title: string; empty?: string; children?: ReactNode[] | ReactNode; actions?: ReactNode }) {
  const has = Array.isArray(children) ? children.length > 0 : !!children
  return (<section className="row"><div className="rowhead"><h2>{title}</h2><div className="acts">{actions}</div></div>
    {has ? <div className="strip">{children}</div> : <p className="empty">{empty}</p>}</section>)
}
export const Btn = ({ children, onClick, danger }: { children: ReactNode; onClick: () => void; danger?: boolean }) =>
  <button className={`btn ${danger ? 'danger' : ''}`} data-f onClick={onClick}>{children}</button>
