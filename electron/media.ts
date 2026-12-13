import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { MediaItem, VIDEO_EXT } from '../shared/types'

export const idFor = (p: string) => 'm-' + crypto.createHash('sha1').update(p.toLowerCase()).digest('hex').slice(0, 16)
export function toItem(p: string): MediaItem | null {
  try {
    const st = fs.statSync(p)
    if (!st.isFile() || !VIDEO_EXT.includes(path.extname(p).toLowerCase())) return null
    return { id: idFor(p), path: p, title: path.basename(p, path.extname(p)), addedAt: Date.now(), mtime: st.mtimeMs, size: st.size, position: 0, duration: 0 }
  } catch { return null }
}
export function scan(dir: string, depth = 6, out: MediaItem[] = []): MediaItem[] {
  if (depth < 0) return out
  let entries: fs.Dirent[] = []
  try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return out }
  for (const e of entries) {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) scan(full, depth - 1, out)
    else { const it = toItem(full); if (it) out.push(it) }
  }
  return out
}
