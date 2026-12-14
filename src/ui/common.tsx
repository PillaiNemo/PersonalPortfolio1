import { useEffect, useState, type ReactNode } from 'react'
import { subject } from '../content'
import { silhouetteTex } from '../three/textures'
import { useStore } from '../store'

export function usePortraitUrl() {
  const [url, setUrl] = useState<string>(() => (silhouetteTex().image as HTMLCanvasElement).toDataURL('image/png'))
  useEffect(() => {
    const img = new Image()
    img.onload = () => setUrl(subject.portrait)
    img.src = subject.portrait
  }, [])
  return url
}

export function Polaroid({ caption, className = '' }: { caption: string; className?: string }) {
  const url = usePortraitUrl()
  const p = 1
  return (
    <div className={`polaroid ${className}`}>
      <div className="img">
        <img src={url} alt={`Portrait of ${subject.name}`} style={{ ['--sep' as string]: String(1 - p) }} />
        <div className="veil" style={{ opacity: 1 - p }} />
      </div>
      <div className="cap">{caption}</div>
    </div>
  )
}

export function Shell({ children, className = '', label }: { children: ReactNode; className?: string; label: string }) {
  const back = useStore((s) => s.back)
  return (
    <div className={`overlay ${className}`} role="dialog" aria-label={label}>
      <button className="pill close" onClick={back} aria-label="Back">← back <span className="kbd">esc</span></button>
      {children}
    </div>
  )
}
