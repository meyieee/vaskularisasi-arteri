import { useEffect, useState } from 'react'
import { ambilStatistik, kunjunganHalaman, type Statistik } from '../lib/kunjungan'
import { Penghitung } from './Penghitung'

const angka = (n: number) => n.toLocaleString('id-ID')
const tgl = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** Grafik batang 30 hari. Satu seri, jadi tidak perlu legenda; nilai tersedia juga di tabel. */
function Grafik({ harian }: { harian: Statistik['harian'] }) {
  const maks = Math.max(1, ...harian.map((h) => h.jumlah))
  const [pilih, setPilih] = useState(harian.length - 1)
  const h = harian[pilih]
  return (
    <figure>
      <p className="mb-2" aria-live="polite">
        {tgl(h.tanggal)}: <strong>{angka(h.jumlah)}</strong> kunjungan
      </p>
      <div className="flex gap-2">
        <div className="flex h-48 flex-col justify-between text-right text-base" aria-hidden>
          <span>{angka(maks)}</span>
          <span>0</span>
        </div>
        <div className="flex h-48 min-w-0 flex-1 items-end gap-px border-b-2 border-utama" role="group" aria-label="Grafik kunjungan 30 hari terakhir">
          {harian.map((d, i) => (
            <button
              key={d.tanggal}
              type="button"
              aria-label={`${tgl(d.tanggal)}: ${d.jumlah} kunjungan`}
              onClick={() => setPilih(i)}
              onMouseEnter={() => setPilih(i)}
              onFocus={() => setPilih(i)}
              className={`flex h-full min-w-0 flex-1 items-end ${i === pilih ? 'bg-lembut' : ''}`}
            >
              <span
                className="block w-full rounded-t-sm bg-utama"
                style={{ height: d.jumlah ? `max(2px, ${(d.jumlah / maks) * 100}%)` : 0 }}
              />
            </button>
          ))}
        </div>
      </div>
      <figcaption className="mt-1 flex justify-between text-base">
        <span>{tgl(harian[0].tanggal)}</span>
        <span>{tgl(harian[harian.length - 1].tanggal)}</span>
      </figcaption>
    </figure>
  )
}

export function HalamanStatistik() {
  const [data, setData] = useState<Statistik | null | 'muat'>('muat')

  useEffect(() => {
    let aktif = true
    // Catat kunjungan dulu agar angka di halaman ini sudah termasuk sesi sekarang.
    void kunjunganHalaman()
      .then(() => ambilStatistik())
      .then((d) => {
        if (aktif) setData(d)
      })
    return () => {
      aktif = false
    }
  }, [])

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <h1 className="mb-1 font-judul text-3xl">Statistik Akses</h1>
        <p className="mb-4">Jumlah kunjungan (bukan jumlah orang) menurut waktu WITA. Angka bersifat perkiraan.</p>

        {data === 'muat' && <p role="status">Memuat…</p>}
        {data === null && <p role="status">Statistik sedang tidak tersedia. Materi tetap bisa dibuka.</p>}
        {data && data !== 'muat' && (
          <>
            <dl className="mb-6 grid grid-cols-2 gap-3">
              {[
                ['Total', data.total],
                ['Hari ini', data.hariIni],
              ].map(([label, n]) => (
                <div key={label} className="rounded border-2 border-utama p-3">
                  <dt>{label}</dt>
                  <dd className="font-judul text-4xl">{angka(n as number)}</dd>
                </div>
              ))}
            </dl>
            <h2 className="mb-2 font-judul text-2xl">30 hari terakhir</h2>
            <Grafik harian={data.harian} />
            <details className="mt-4">
              <summary className="min-h-11 cursor-pointer py-2 font-bold">Lihat sebagai tabel</summary>
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr>
                    <th className="border-2 border-utama p-2">Tanggal</th>
                    <th className="border-2 border-utama p-2">Kunjungan</th>
                  </tr>
                </thead>
                <tbody>
                  {[...data.harian].reverse().map((d) => (
                    <tr key={d.tanggal}>
                      <td className="border-2 border-utama p-2">{tgl(d.tanggal)}</td>
                      <td className="border-2 border-utama p-2">{angka(d.jumlah)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
        <p className="mt-6">
          <a href="/" className="inline-flex min-h-11 items-center rounded bg-utama px-4 text-white">
            Kembali ke materi
          </a>
        </p>
      </main>
      <Penghitung tautan={false} />
    </div>
  )
}
