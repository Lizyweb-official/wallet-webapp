import { useEffect, useState } from 'react'

export default function ImageLightbox({ src, alt, onClose }) {
  const [zoomed, setZoomed] = useState(false)

  useEffect(() => {
    setZoomed(false)
  }, [src])

  useEffect(() => {
    if (!src) return
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [src, onClose])

  if (!src) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xl text-white transition hover:bg-white/20"
        aria-label="Close"
      >
        ✕
      </button>

      <div
        className={
          zoomed
            ? 'max-h-full max-w-full overflow-auto'
            : 'flex max-h-full max-w-full items-center justify-center overflow-hidden'
        }
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={src}
          alt={alt}
          onClick={() => setZoomed((z) => !z)}
          className={
            zoomed
              ? 'max-w-none cursor-zoom-out'
              : 'max-h-[85vh] max-w-[85vw] cursor-zoom-in object-contain'
          }
        />
      </div>

      <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-xs font-medium text-white/60">
        {alt} · click image to {zoomed ? 'zoom out' : 'zoom in'}
      </p>
    </div>
  )
}
