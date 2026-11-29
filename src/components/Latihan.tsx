import { useMemo, useState } from 'react'
import type { Identifikasi } from '../lib/schema'
import { cekLatihan } from '../lib/logika'
import { acak, lepas, nomorKeping, taruh, type Penempatan } from '../lib/penempatan'
import { useSeret, type Tujuan } from '../lib/useSeret'
import { Tutorial } from './Tutorial'

const btn = 'min-h-11 rounded bg-merah px-3 text-white disabled:opacity-50'
const btnLuar = 'min-h-11 rounded border-2 border-merah bg-white px-3 text-merah'

/** Latihan identifikasi: seret nama ke kotak pada gambar (atau ketuk nama lalu ketuk kotaknya). */
export function Latihan({ langkah }: { langkah: Identifikasi }) {
  // Satu keping untuk setiap label, jadi nama yang muncul dua kali di gambar punya dua keping.
  const keping = useMemo(() => acak(langkah.titik.map((t, id) => ({ id, nama: t.jawaban }))), [langkah])
  const namaKeping = (id: number) => langkah.titik[id].jawaban

  const [tempat, setTempat] = useState<Penempatan>({})
  const [pilihKeping, setPilihKeping] = useState<number | null>(null)
  const [pilihNomor, setPilihNomor] = useState<number | null>(null)
  const [hasil, setHasil] = useState<Record<number, boolean>>({})
  const [lihat, setLihat] = useState(false)
  const [besar, setBesar] = useState(false)
  const [rasio, setRasio] = useState(1.5)

  const jumlah = langkah.titik.length
  const terisi = Object.keys(tempat).length
  const terkunci = (n: number) => hasil[n] === true
  const benar = Object.values(hasil).filter(Boolean).length
  const salah = Object.values(hasil).filter((v) => !v).length
  const semuaBenar = benar === jumlah
  const perluCek = Object.keys(tempat).some((n) => hasil[Number(n)] === undefined)
  const bank = keping.filter((k) => nomorKeping(tempat, k.id) === undefined)

  /** Terapkan penempatan baru dan buang nilai kotak yang isinya berubah. */
  const terapkan = (baru: Penempatan) => {
    const sisa = Object.fromEntries(Object.entries(hasil).filter(([n]) => baru[Number(n)] === tempat[Number(n)]))
    setTempat(baru)
    setHasil(sisa)
    setPilihKeping(null)
    setPilihNomor(null)
  }

  const { seretan, mulai, klik } = useSeret((id: number, tujuan: Tujuan) => {
    if (tujuan === null) return
    if (tujuan === 'bank') {
      const asal = nomorKeping(tempat, id)
      if (asal !== undefined) terapkan(lepas(tempat, asal, terkunci))
    } else terapkan(taruh(tempat, id, tujuan, terkunci))
  })

  const ketukKeping = (id: number) => {
    if (pilihNomor !== null) return terapkan(taruh(tempat, id, pilihNomor, terkunci))
    setPilihKeping(pilihKeping === id ? null : id)
  }
  const ketukNomor = (n: number) => {
    if (terkunci(n)) return
    if (pilihKeping !== null) return terapkan(taruh(tempat, pilihKeping, n, terkunci))
    // Memindahkan lewat ketukan: kotak terisi dipilih dulu, lalu ketuk kotak tujuan.
    if (pilihNomor !== null && pilihNomor !== n && tempat[pilihNomor] !== undefined)
      return terapkan(taruh(tempat, tempat[pilihNomor], n, terkunci))
    setPilihNomor(pilihNomor === n ? null : n)
  }

  const cek = () => {
    const isi = Object.fromEntries(Object.entries(tempat).map(([n, id]) => [Number(n), namaKeping(id)]))
    const semua = cekLatihan(langkah, isi)
    setHasil(Object.fromEntries(Object.entries(semua).filter(([n]) => tempat[Number(n)] !== undefined)))
    setPilihKeping(null)
    setPilihNomor(null)
  }
  const ulangi = () => {
    setTempat({})
    setHasil({})
    setPilihKeping(null)
    setPilihNomor(null)
    setLihat(false)
  }

  const petunjuk = lihat
    ? 'Menampilkan gambar dengan jawaban lengkap.'
    : pilihKeping !== null
      ? `Sekarang ketuk kotak untuk "${namaKeping(pilihKeping)}".`
      : pilihNomor !== null
        ? tempat[pilihNomor] !== undefined
          ? `Nomor ${pilihNomor}: ${namaKeping(tempat[pilihNomor])}. Ketuk kotak lain untuk memindahkan, atau ketuk nama lain.`
          : `Nomor ${pilihNomor} dipilih. Sekarang ketuk sebuah nama.`
        : semuaBenar
          ? `Hebat! Semua ${jumlah} jawaban benar.`
          : salah > 0 && !perluCek
            ? `${benar} benar, ${salah} salah. Perbaiki yang bertanda ✗.`
            : terisi === jumlah
              ? 'Semua kotak terisi. Tekan "Cek jawaban".'
              : `Seret nama ke kotak pada gambar. Terisi ${terisi} dari ${jumlah}.`

  const statusNomor = (n: number) => (hasil[n] === true ? 'benar' : hasil[n] === false ? 'salah' : tempat[n] !== undefined ? 'isi' : 'kosong')
  const disorot = (n: number) => seretan?.tujuan === n || pilihNomor === n

  return (
    <section
      className="flex h-full min-h-[460px] flex-col [@media(orientation:landscape)_and_(max-height:560px)]:min-h-0 [@media(orientation:landscape)_and_(max-height:560px)]:flex-row"
      aria-label="Latihan identifikasi anatomi"
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 [@media(orientation:landscape)_and_(max-height:560px)]:py-1">
          <h2 className="font-judul text-xl sm:text-2xl">{langkah.judul ?? 'Latihan identifikasi anatomi'}</h2>
          <div className="flex gap-2">
            {!lihat && (
              <button type="button" className={`${btnLuar} md:hidden`} aria-pressed={besar} onClick={() => setBesar(!besar)}>
                {besar ? 'Perkecil' : 'Perbesar gambar'}
              </button>
            )}
            <Tutorial jenis="identifikasi" />
          </div>
        </div>

        {/* Area gambar mengisi sisa ruang; gambar selalu muat kecuali diperbesar. */}
        <div className={`min-h-[190px] flex-1 [@media(orientation:landscape)_and_(max-height:560px)]:min-h-0 [container-type:size] ${besar ? 'overflow-auto' : 'overflow-hidden'}`} data-gulir={besar ? '' : undefined}>
          <div className={`flex min-h-full items-center ${besar ? 'w-max' : 'justify-center'}`}>
            <div
              data-gambar
              className="relative [container-type:inline-size]"
              style={{ width: besar ? 'max(220cqw, 720px)' : `min(100cqw, ${rasio * 100}cqh)` }}
            >
              <img
                src={lihat ? langkah.gambarJawaban : langkah.gambar}
                alt={lihat ? 'Gambar dengan jawaban lengkap' : 'Gambar latihan identifikasi anatomi'}
                className="block w-full select-none"
                draggable={false}
                onLoad={(e) => setRasio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
              />
              {!lihat &&
                langkah.titik.map((t) => {
                  const k = t.kotak
                  const status = statusNomor(t.nomor)
                  const id = tempat[t.nomor]
                  const bisaDiseret = id !== undefined && !terkunci(t.nomor)
                  return (
                    <button
                      key={`kotak-${t.nomor}`}
                      type="button"
                      data-slot={t.nomor}
                      onClick={klik(() => ketukNomor(t.nomor))}
                      onPointerDown={bisaDiseret ? (e) => mulai(e, id, namaKeping(id)) : undefined}
                      aria-label={`Kotak isian ${t.nomor}${id !== undefined ? `, terisi ${namaKeping(id)}` : ', kosong'}${status === 'benar' ? ', benar' : status === 'salah' ? ', salah' : ''}`}
                      aria-pressed={pilihNomor === t.nomor}
                      className={`absolute flex select-none items-center overflow-hidden rounded-sm px-[0.4cqw] text-left font-bold leading-tight text-merah ${
                        status === 'benar' ? 'bg-green-100' : status === 'salah' ? 'bg-gray-300' : id !== undefined ? 'bg-white' : 'bg-merah/10 hover:bg-merah/25'
                      } ${bisaDiseret ? 'cursor-grab touch-none' : ''} ${disorot(t.nomor) ? 'z-10 !bg-muda outline-[3px] outline-offset-1 outline-merah outline-solid' : ''}`}
                      style={{
                        left: `${(k.x + (t.nomor >= 10 ? 0.3 : 0.2) * k.lebar) * 100}%`,
                        top: `${(k.y + 0.1 * k.tinggi) * 100}%`,
                        width: `${(t.nomor >= 10 ? 0.7 : 0.8) * k.lebar * 100}%`,
                        height: `${0.8 * k.tinggi * 100}%`,
                        fontSize: '1.5cqw',
                      }}
                    >
                      {id !== undefined && (
                        <span className={seretan?.id === id ? 'opacity-40' : ''}>
                          {status === 'benar' ? '✓ ' : status === 'salah' ? '✗ ' : ''}
                          {namaKeping(id)}
                        </span>
                      )}
                    </button>
                  )
                })}
              {!lihat &&
                langkah.titik.flatMap((t) =>
                  [{ x: t.x, y: t.y }, ...t.lainnya].map((p, i) => {
                    const status = statusNomor(t.nomor)
                    return (
                      <button
                        key={`${t.nomor}-${i}`}
                        type="button"
                        data-slot={t.nomor}
                        onClick={klik(() => ketukNomor(t.nomor))}
                        aria-label={`Titik ${t.nomor}${tempat[t.nomor] !== undefined ? `, terisi ${namaKeping(tempat[t.nomor])}` : ', belum diisi'}`}
                        aria-pressed={pilihNomor === t.nomor}
                        className="absolute flex h-[clamp(18px,5.5cqw,44px)] w-[clamp(18px,5.5cqw,44px)] -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                        style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
                      >
                        <span
                          className={`flex h-[clamp(14px,4.4cqw,24px)] w-[clamp(14px,4.4cqw,24px)] items-center justify-center rounded-full border border-white text-[clamp(9px,2cqw,12px)] font-bold sm:border-2 text-white shadow transition-transform ${
                            disorot(t.nomor) ? 'scale-150 ring-4 ring-merah' : ''
                          } ${status === 'benar' ? 'bg-green-800' : status === 'salah' ? 'bg-black' : status === 'isi' ? 'bg-merah' : 'bg-merah/75'}`}
                        >
                          {status === 'benar' ? '✓' : status === 'salah' ? '✗' : t.nomor}
                        </span>
                      </button>
                    )
                  }),
                )}
            </div>
          </div>
        </div>
      </div>

      {/* Panel: petunjuk, daftar nama, dan tombol */}
      <div className="flex shrink-0 flex-col gap-2 border-t-4 border-merah bg-white px-3 py-2 shadow-[0_-4px_12px_rgba(0,0,0,0.1)] [@media(orientation:landscape)_and_(max-height:560px)]:w-[44%] [@media(orientation:landscape)_and_(max-height:560px)]:min-h-0 [@media(orientation:landscape)_and_(max-height:560px)]:border-l-4 [@media(orientation:landscape)_and_(max-height:560px)]:border-t-0">
        <p className="text-base leading-snug" role="status">
          {petunjuk}
        </p>
        {!lihat && (
          <div
            data-bank
            role="group"
            aria-label="Daftar nama"
            className={`min-h-[52px] rounded-lg border-2 border-dashed p-1 ${seretan?.tujuan === 'bank' ? 'border-merah bg-muda' : 'border-muda'}
              grid auto-cols-max grid-flow-col grid-rows-2 gap-2 overflow-x-auto
              md:flex md:flex-wrap md:overflow-visible
              [@media(orientation:landscape)_and_(max-height:560px)]:flex [@media(orientation:landscape)_and_(max-height:560px)]:min-h-0 [@media(orientation:landscape)_and_(max-height:560px)]:flex-1 [@media(orientation:landscape)_and_(max-height:560px)]:flex-wrap [@media(orientation:landscape)_and_(max-height:560px)]:content-start [@media(orientation:landscape)_and_(max-height:560px)]:overflow-y-auto`}
          >
            {bank.map((k) => (
              <button
                key={k.id}
                type="button"
                onPointerDown={(e) => mulai(e, k.id, k.nama)}
                onClick={klik(() => ketukKeping(k.id))}
                aria-pressed={pilihKeping === k.id}
                className={`min-h-11 cursor-grab touch-pan-x select-none whitespace-nowrap rounded-lg border-2 border-merah px-3 shadow-sm md:touch-none [@media(orientation:landscape)_and_(max-height:560px)]:touch-pan-y ${
                  pilihKeping === k.id ? 'bg-merah font-bold text-white' : 'bg-white'
                } ${seretan?.id === k.id ? 'opacity-40' : ''}`}
              >
                <span aria-hidden className="mr-1 opacity-60">
                  ⠿
                </span>
                {k.nama}
              </button>
            ))}
            {bank.length === 0 && <span className="self-center px-2">Semua nama sudah ditempatkan.</span>}
          </div>
        )}
        {!lihat && bank.length > 2 && <p className="text-base md:hidden [@media(max-height:700px)]:hidden [@media(orientation:landscape)_and_(max-height:560px)]:hidden">Geser daftar ke samping untuk nama lainnya; tarik ke atas untuk menyeret.</p>}
        <div className="flex flex-wrap gap-2">
          <button className={btn} disabled={lihat || !perluCek} onClick={cek}>
            Cek jawaban
          </button>
          {pilihNomor !== null && tempat[pilihNomor] !== undefined && (
            <button className={btnLuar} onClick={() => terapkan(lepas(tempat, pilihNomor, terkunci))}>
              Kembalikan nama
            </button>
          )}
          <button className={btnLuar} onClick={ulangi}>
            Ulangi
          </button>
          <button className={btnLuar} onClick={() => setLihat(!lihat)}>
            {lihat ? 'Kembali ke latihan' : 'Lihat jawaban'}
          </button>
        </div>
      </div>

      {seretan && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[140%] whitespace-nowrap rounded-lg border-2 border-merah bg-merah px-3 py-2 font-bold text-white shadow-xl"
          style={{ left: seretan.x, top: seretan.y }}
        >
          {seretan.teks}
        </div>
      )}
    </section>
  )
}
