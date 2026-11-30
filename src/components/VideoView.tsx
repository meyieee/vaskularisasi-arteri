import { useState } from 'react'
import type { Video } from '../lib/schema'

export function VideoView({ langkah }: { langkah: Video }) {
  const [main, setMain] = useState(false)
  return (
    <section className="mx-auto w-full max-w-4xl p-4" aria-label="Video">
      <h2 className="mb-3 font-judul text-3xl">Video</h2>
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        {main ? (
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${langkah.youtubeId}?autoplay=1`}
            title={langkah.sitasi}
            allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <button type="button" onClick={() => setMain(true)} className="absolute inset-0 flex items-center justify-center" aria-label="Putar video">
            {langkah.poster && <img src={langkah.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            <span className="relative flex h-16 w-24 items-center justify-center rounded-xl bg-utama text-4xl text-white">▶</span>
          </button>
        )}
      </div>
      <p className="mt-3 break-words">{langkah.sitasi}</p>
      <p className="mt-2">
        Video tidak tampil?{' '}
        <a className="font-bold underline" href={langkah.tautan} target="_blank" rel="noopener noreferrer">
          Buka di YouTube
        </a>
      </p>
    </section>
  )
}
