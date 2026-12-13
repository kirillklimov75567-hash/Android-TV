export function LogoMark({ size = 40 }: { size?: number }) {
  return (<svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
    <defs><linearGradient id="zg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c084fc" /><stop offset="1" stopColor="#f472b6" /></linearGradient></defs>
    <rect x="4" y="4" width="56" height="56" rx="18" fill="#1a0f26" stroke="url(#zg)" strokeWidth="3" />
    <path d="M18 20h28L22 44h28" fill="none" stroke="url(#zg)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="48" cy="18" r="4" fill="#f472b6" /></svg>)
}
export const Logo = () => (<div className="logo"><LogoMark /><div><b>Zorvixel TV</b><small>YOUR ENTERTAINMENT HUB</small></div></div>)
