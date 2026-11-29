import { useMemo, useState } from 'react'
import type { Identifikasi } from '../lib/schema'
import { cekLatihan, opsiLatihan } from '../lib/logika'

const btn = 'min-h-11 min-w-11 rounded bg-merah px-4 text-white disabled:opacity-50'
const btnLuar = 'min-h-11 min-w-11 rounded border-2 border-merah bg-white px-4 text-merah'

/** Latihan identifikasi: jawab langsung di gambar. Pilihan nama muncul di panel bawah yang menempel di layar. */
export function Latihan({ langkah }: { langkah: Identifikasi }) {
  const opsi = useMemo(() => opsiLatihan(langkah), [langkah])
  const [isi, setIsi] = useState<Record<number, string>>({})
  const [pilih, setPilih] = useState<number | null>(null)
  const [hasil, setHasil] = useState<Record<number, boolean> | null>(null)
  const [lihat, setLihat] = useState(false)
  const [rasio, setRasio] = useState(1.5)

  const jumlah = langkah.titik.length
  const terisi = langkah.titik.filter((t) => isi[t.nomor]).length
  const benar = hasil ? Object.values(hasil).filter(Boolean).length : 0
  const semuaBenar = !!hasil && benar === jumlah
  const sudahDicek = (n: number) => hasil?.[n] !== undefined
  const terkunci = (n: number) => hasil?.[n] === true

  const ulangi = () => {
    setIsi({})
    setPilih(null)
    setHasil(null)
    setLihat(false)
  }
  const pilihNomor = (n: number) => {
    if (terkunci(n)) return
    setPilih(pilih === n ? null : n)
  }
  const tetapkan = (nama: string) => {
    if (pilih === null) return
    setIsi({ ...isi, [pilih]: nama })
    // jawaban yang diubah dinilai ulang saat "Cek jawaban" ditekan lagi
    if (hasil) {
      const { [pilih]: _dibuang, ...sisa } = hasil
      void _dibuang
      setHasil(sisa)
    }
    // lompat ke titik kosong berikutnya agar mengisi terasa mengalir
    const urut = langkah.titik.map((t) => t.nomor)
    const berikut = [...urut.slice(urut.indexOf(pilih) + 1), ...urut.slice(0, urut.indexOf(pilih))].find((n) => !isi[n] && n !== pilih && !terkunci(n))
    setPilih(berikut ?? null)
  }
  const cek = () => setHasil(cekLatihan(langkah, isi))

  const perluCek = langkah.titik.some((t) => isi[t.nomor] && !sudahDicek(t.nomor))
  const salah = hasil ? langkah.titik.filter((t) => hasil[t.nomor] === false).length : 0

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col" aria-label="Latihan identifikasi anatomi">
      <div className="px-4 pt-3">
        <h2 className="font-judul text-2xl">{langkah.judul ?? 'Latihan identifikasi anatomi'}</h2>
      </div>

      <div
        className="relative mx-auto my-2 w-full [container-type:inline-size]"
        style={{ maxWidth: `min(100%, calc((100dvh - 296px) * ${rasio}))` }}
      >
        <img
          src={lihat ? langkah.gambarJawaban : langkah.gambar}
          alt={lihat ? 'Gambar dengan jawaban lengkap' : 'Gambar latihan identifikasi anatomi'}
          className="block w-full"
          onLoad={(e) => setRasio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
        />
        {!lihat &&
          langkah.titik.map((t) => {
            const k = t.kotak
            const status = hasil?.[t.nomor] === true ? 'benar' : hasil?.[t.nomor] === false ? 'salah' : null
            return (
              <button
                key={`kotak-${t.nomor}`}
                type="button"
                onClick={() => pilihNomor(t.nomor)}
                aria-label={`Kotak isian ${t.nomor}${isi[t.nomor] ? `, terisi ${isi[t.nomor]}` : ', kosong'}${status ? (status === 'benar' ? ', benar' : ', salah') : ''}`}
                aria-pressed={pilih === t.nomor}
                className={`absolute flex items-center overflow-hidden rounded-sm px-[0.4cqw] text-left font-bold leading-tight text-merah ${
                  isi[t.nomor] ? 'bg-white' : 'bg-merah/10 hover:bg-merah/25'
                } ${pilih === t.nomor ? 'outline outline-[3px] outline-offset-1 outline-merah animate-[denyut_1.2s_ease-in-out_infinite]' : ''} ${
                  status === 'benar' ? '!bg-green-100' : status === 'salah' ? '!bg-gray-300' : ''
                }`}
                style={{
                  left: `${(k.x + (t.nomor >= 10 ? 0.3 : 0.2) * k.lebar) * 100}%`,
                  top: `${(k.y + 0.1 * k.tinggi) * 100}%`,
                  width: `${(t.nomor >= 10 ? 0.7 : 0.8) * k.lebar * 100}%`,
                  height: `${0.8 * k.tinggi * 100}%`,
                  fontSize: '1.5cqw',
                }}
              >
                {isi[t.nomor] && (
                  <span>
                    {status === 'benar' ? '✓ ' : status === 'salah' ? '✗ ' : ''}
                    {isi[t.nomor]}
                  </span>
                )}
              </button>
            )
          })}
        {!lihat &&
          langkah.titik.flatMap((t) =>
            [{ x: t.x, y: t.y }, ...t.lainnya].map((p, k) => {
              const status = hasil?.[t.nomor] === true ? 'benar' : hasil?.[t.nomor] === false ? 'salah' : isi[t.nomor] ? 'isi' : 'kosong'
              return (
                <button
                  key={`${t.nomor}-${k}`}
                  type="button"
                  onClick={() => pilihNomor(t.nomor)}
                  aria-label={`Titik ${t.nomor}${isi[t.nomor] ? `, terisi ${isi[t.nomor]}` : ', belum diisi'}`}
                  aria-pressed={pilih === t.nomor}
                  className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow transition-transform ${
                      pilih === t.nomor ? 'scale-125 ring-4 ring-merah' : ''
                    } ${status === 'benar' ? 'bg-green-800' : status === 'salah' ? 'bg-black' : status === 'isi' ? 'bg-merah' : 'bg-merah/70'}`}
                  >
                    {status === 'benar' ? '✓' : status === 'salah' ? '✗' : t.nomor}
                  </span>
                </button>
              )
            }),
          )}
      </div>

      {/* Panel bawah menempel: selalu terlihat tanpa menggulir */}
      <div className="sticky bottom-0 z-10 border-t-4 border-merah bg-white px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.12)]">
        {lihat ? (
          <p className="mb-2 font-bold">Menampilkan gambar dengan jawaban lengkap.</p>
        ) : pilih !== null ? (
          <>
            <p className="mb-2 font-bold">Nama untuk nomor {pilih}:</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={`Pilihan nama untuk nomor ${pilih}`}>
              {opsi.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => tetapkan(o)}
                  className={`min-h-11 rounded border-2 px-3 active:scale-95 ${isi[pilih] === o ? 'border-merah bg-muda font-bold' : 'border-merah bg-white'}`}
                >
                  {o}
                </button>
              ))}
              <button type="button" className="min-h-11 px-3 underline" onClick={() => setPilih(null)}>
                Batal
              </button>
            </div>
          </>
        ) : (
          <p className="mb-2" role="status">
            {semuaBenar
              ? `Hebat! Semua ${jumlah} jawaban benar.`
              : hasil && salah > 0 && !perluCek
                ? `${benar} dari ${jumlah} benar. Ketuk kotak bertanda ✗ untuk memperbaikinya.`
                : hasil && perluCek
                  ? 'Jawaban sudah diperbaiki. Tekan Cek jawaban lagi.'
                  : terisi === jumlah
                    ? 'Semua kotak terisi. Tekan Cek jawaban.'
                    : `Ketuk kotak ……… atau titik bernomor pada gambar. Terisi ${terisi} dari ${jumlah}.`}
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          <button className={btn} disabled={lihat || terisi === 0 || (!!hasil && !perluCek)} onClick={cek}>
            Cek jawaban
          </button>
          <button className={btnLuar} onClick={ulangi}>
            Ulangi
          </button>
          <button className={btnLuar} onClick={() => setLihat(!lihat)}>
            {lihat ? 'Kembali ke latihan' : 'Lihat jawaban'}
          </button>
        </div>
      </div>
    </section>
  )
}
