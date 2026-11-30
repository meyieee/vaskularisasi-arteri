import type { Blok, Slide } from '../lib/schema'
import { Zoom } from './Zoom'

/** Teks dengan penanda **tebal**. */
function Teks({ t }: { t: string }) {
  return (
    <>
      {t.split('**').map((s, i) => (i % 2 ? <strong key={i}>{s}</strong> : <span key={i}>{s}</span>))}
    </>
  )
}

function BlokView({ b }: { b: Blok }) {
  if (b.jenis === 'p') {
    return (
      <p>
        <Teks t={b.teks} />
      </p>
    )
  }
  if (b.jenis === 'daftar') {
    const Tag = b.gaya === 'angka' ? 'ol' : 'ul'
    return (
      <Tag className={`${b.gaya === 'angka' ? 'list-decimal' : 'list-disc'} pl-8`}>
        {b.butir.map((x, i) =>
          typeof x === 'string' ? (
            <li key={i}>
              <Teks t={x} />
            </li>
          ) : (
            <li key={i}>
              <Teks t={x.teks} />
              {x.anak.length > 0 && (
                <ol className="list-[lower-alpha] pl-8">
                  {x.anak.map((a, j) => (
                    <li key={j}>
                      <Teks t={a} />
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ),
        )}
      </Tag>
    )
  }
  return (
    <table className="w-full border-collapse text-left">
      <thead>
        <tr>
          {b.kepala.map((h) => (
            <th key={h} className="border-2 border-utama bg-utama p-2 text-white">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {b.baris.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (
              <td key={j} className={`border-2 border-utama p-2 ${j === 0 ? 'font-bold' : ''}`}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/**
 * Isi slide. `alir` = susunan vertikal untuk HP (teks tetap 16 px ke atas);
 * selain itu dirancang pada kanvas 1280x720 yang diskalakan oleh induknya.
 */
export function SlideView({ langkah, alir = false }: { langkah: Slide; alir?: boolean }) {
  const sudut = alir ? 'h-16 w-16' : 'h-32 w-32'
  const adaTeks = langkah.blok.length > 0
  const adaGambar = langkah.gambar.length > 0
  const judulOnly = !adaTeks && !adaGambar

  const teks = adaTeks && (
    <div className={`flex flex-col gap-3 ${alir ? 'text-base' : 'text-xl'} leading-snug ${langkah.tataletak === 'samping' && !alir ? 'w-[46%] shrink-0' : ''}`}>
      {langkah.blok.map((b, i) => (
        <BlokView key={i} b={b} />
      ))}
    </div>
  )

  const gambar = adaGambar && (
    <div
      className={`flex min-h-0 min-w-0 flex-1 gap-3 ${
        alir || langkah.tataletak === 'samping' ? 'flex-col items-center justify-center' : 'flex-row items-stretch justify-center'
      }`}
    >
      {langkah.gambar.map((g) => (
        <figure key={g.src} className={`flex min-h-0 min-w-0 flex-col items-center ${alir ? 'w-full' : 'flex-1'}`}>
          <Zoom
            src={g.src}
            alt={g.keterangan ?? `Ilustrasi slide halaman ${langkah.halaman}`}
            className={alir ? 'w-full' : 'min-h-0 w-full flex-1'}
          >
            <img
              src={g.src}
              alt={g.keterangan ?? `Ilustrasi slide halaman ${langkah.halaman}`}
              className={alir ? 'h-auto w-full' : 'h-full w-full object-contain'}
            />
          </Zoom>
          {g.keterangan && <figcaption className="mt-1 font-bold">{g.keterangan}</figcaption>}
        </figure>
      ))}
    </div>
  )

  const samping = langkah.tataletak === 'samping' && !alir
  return (
    <article
      className={`relative flex w-full flex-col overflow-hidden bg-white ${alir ? 'px-4 py-6' : 'h-full px-14 py-10'} ${
        judulOnly ? 'items-center justify-center text-center' : ''
      }`}
    >
      <span className={`absolute right-0 top-0 bg-lembut [clip-path:polygon(100%_0,0_0,100%_100%)] ${sudut}`} aria-hidden />
      <span className={`absolute bottom-0 left-0 bg-lembut [clip-path:polygon(0_100%,0_0,100%_100%)] ${sudut}`} aria-hidden />
      {langkah.judul && (
        <h2 className={`relative mb-4 font-judul text-utama-tua ${alir ? 'text-3xl' : judulOnly ? 'text-8xl' : 'text-5xl'}`}>{langkah.judul}</h2>
      )}
      {judulOnly ? null : samping ? (
        <div className={`relative flex min-h-0 flex-1 gap-8 ${langkah.gambarDi === 'kiri' ? 'flex-row-reverse' : 'flex-row'}`}>
          {teks}
          {gambar}
        </div>
      ) : (
        <div className="relative flex min-h-0 flex-1 flex-col gap-3">
          {teks}
          {gambar}
        </div>
      )}
    </article>
  )
}
