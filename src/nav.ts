import { useEffect } from 'react'
// Пространственная навигация стрелками по элементам [data-f]
export function useSpatialNav() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dir = ({ ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' } as Record<string, string>)[e.key]
      if (!dir || e.altKey || e.ctrlKey || e.metaKey) return
      const cur = document.activeElement as HTMLElement | null
      if (cur?.tagName === 'INPUT' && (dir === 'l' || dir === 'r')) return
      if (cur?.tagName === 'VIDEO') return
      e.preventDefault()
      const scope = document.querySelector('.modal') ?? document
      const all = Array.from(scope.querySelectorAll<HTMLElement>('[data-f]')).filter(el => el.offsetParent !== null)
      if (!cur || !all.includes(cur)) { all[0]?.focus(); return }
      const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2
      let best: HTMLElement | null = null, bs = Infinity
      for (const el of all) {
        if (el === cur) continue
        const b = el.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay
        const ok = dir === 'r' ? dx > 4 : dir === 'l' ? dx < -4 : dir === 'd' ? dy > 4 : dy < -4
        if (!ok) continue
        const s = dir === 'l' || dir === 'r' ? Math.abs(dx) + 4 * Math.abs(dy) : Math.abs(dy) + 2 * Math.abs(dx)
        if (s < bs) { bs = s; best = el }
      }
      best?.focus()
      best?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
