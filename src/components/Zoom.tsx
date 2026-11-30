import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** Gambar yang bisa diperbesar: ketuk untuk membuka, Esc atau ketuk lagi untuk menutup. */
export function Zoom({ src, alt, className = '', children }: { src: string; alt: string; className?: string; children?: ReactNode }) {
  const [buka, setBuka] = useState(false)
  const tutup = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!buka) return
    tutup.current?.focus()
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setBuka(false)
      }
    }
    window.addEventListener('keydown', esc, true)
    return () => window.removeEventListener('keydown', esc, true)
  }, [buka])

  return (
    <>
      <button type="button" onClick={() => setBuka(true)} className={`block cursor-zoom-in ${className}`} aria-label={`Perbesar gambar: ${alt}`}>
        {children ?? <img src={src} alt={alt} className="h-full w-full object-contain" />}
      </button>
      {buka &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
            onClick={() => setBuka(false)}
          >
            <img src={src} alt={alt} className="max-h-full max-w-full cursor-zoom-out bg-white object-contain" />
            <button
              ref={tutup}
              type="button"
              className="absolute right-4 top-4 min-h-11 min-w-11 rounded bg-utama px-4 text-white"
              onClick={() => setBuka(false)}
            >
              Tutup ✕
            </button>
          </div>,
          document.body,
        )}
    </>
  )
}
