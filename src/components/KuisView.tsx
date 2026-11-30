import { useCallback, useEffect, useRef, useState } from 'react'
import { bagianUlang, hitungSkor, interpretasi, POIN_PER_SOAL } from '../lib/logika'
import { judulBagian } from '../lib/materi'
import type { Kuis } from '../lib/schema'
import { Zoom } from './Zoom'
import { Tutorial } from './Tutorial'

const btn = 'min-h-11 min-w-11 rounded bg-utama px-4 text-white disabled:opacity-50 active:scale-95'
const btnLuar = 'min-h-11 min-w-11 rounded border-2 border-utama bg-white px-4 text-utama disabled:opacity-50 active:scale-95'
const huruf = 'abcde'

interface Props {
  kuis: Kuis
  jawaban: (number | null)[]
  setJawaban: (j: (number | null)[]) => void
  keBagian: (id: string) => void
}

/** Hitung naik dari 0 ke nilai akhir; langsung tampil bila pengguna memilih mengurangi gerak. */
function useHitungNaik(target: number, aktif: boolean) {
  const [n, setN] = useState(aktif ? 0 : target)
  useEffect(() => {
    if (!aktif || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setN(target)
      return
    }
    let mulai = 0
    let id = 0
    const langkah = (t: number) => {
      if (!mulai) mulai = t
      const p = Math.min((t - mulai) / 900, 1)
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) id = requestAnimationFrame(langkah)
    }
    id = requestAnimationFrame(langkah)
    return () => cancelAnimationFrame(id)
  }, [target, aktif])
  return n
}

function Cincin({ skor, maks }: { skor: number; maks: number }) {
  const tampil = useHitungNaik(skor, true)
  const r = 54
  const k = 2 * Math.PI * r
  return (
    <div className="relative mx-auto h-40 w-40" role="img" aria-label={`Skor ${skor} dari ${maks}`}>
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="var(--color-lembut)" strokeWidth="12" />
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          stroke="var(--color-utama)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={k}
          strokeDashoffset={k * (1 - tampil / maks)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-judul text-5xl leading-none">{tampil}</span>
        <span className="text-base">dari {maks}</span>
      </div>
    </div>
  )
}

export function KuisView({ kuis, jawaban, setJawaban, keBagian }: Props) {
  const pertama = jawaban.findIndex((j) => j === null)
  const [i, setI] = useState(pertama === -1 ? kuis.soal.length : pertama)
  const [getar, setGetar] = useState<number | null>(null)
  const terjawab = jawaban.filter((j) => j !== null).length
  const skorSementara = hitungSkor(jawaban, kuis)
  const adaHasil = i >= kuis.soal.length

  const pilih = useCallback(
    (k: number) => {
      if (i >= kuis.soal.length || jawaban[i] !== null || k >= kuis.soal[i].opsi.length) return
      const baru = [...jawaban]
      baru[i] = k
      setJawaban(baru)
      if (k !== kuis.soal[i].kunci) setGetar(k)
    },
    [i, jawaban, kuis, setJawaban],
  )

  const lanjut = useCallback(() => {
    if (i < kuis.soal.length && jawaban[i] !== null) setI(i + 1)
  }, [i, jawaban, kuis.soal.length])

  const kembali = useCallback(() => setI((n) => Math.max(0, n - 1)), [])

  // Papan ketik: a–e memilih, Enter/→ lanjut, ← kembali.
  const tekan = useRef<(e: KeyboardEvent) => void>(() => {})
  tekan.current = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return
    const tag = (e.target as HTMLElement).tagName
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
    const idx = huruf.indexOf(e.key.toLowerCase())
    if (e.key.length === 1 && idx >= 0 && !adaHasil) {
      e.preventDefault()
      pilih(idx)
    } else if (e.key === 'Enter' || e.key === 'ArrowRight') {
      const el = e.target as HTMLElement
      if (e.key === 'Enter' && el !== document.body && !el.closest('[data-opsi]')) return
      e.preventDefault()
      lanjut()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      kembali()
    }
  }
  useEffect(() => {
    const h = (e: KeyboardEvent) => tekan.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const stepper = (
    <>
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <span className="text-base" aria-live="polite">
        Skor sementara: <strong>{skorSementara}</strong>
      </span>
      <Tutorial jenis="kuis" />
    </div>
    <nav className="mb-3 flex items-center gap-1.5 overflow-x-auto p-1 sm:flex-wrap sm:overflow-visible" aria-label="Kemajuan kuis">
      {kuis.soal.map((s, k) => {
        const j = jawaban[k]
        const benar = j !== null && j === s.kunci
        const dapat = j !== null || k === jawaban.findIndex((x) => x === null)
        return (
          <button
            key={s.nomor}
            type="button"
            disabled={!dapat}
            onClick={() => setI(k)}
            aria-label={`Soal ${s.nomor}${j === null ? ', belum dijawab' : benar ? ', benar' : ', salah'}`}
            aria-current={i === k ? 'step' : undefined}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 text-base font-bold transition-colors ${
              i === k ? 'ring-4 ring-lembut' : ''
            } ${
              j === null
                ? 'border-utama bg-white text-utama disabled:border-gray-300 disabled:text-gray-400'
                : benar
                  ? 'border-green-800 bg-green-800 text-white'
                  : 'border-black bg-black text-white'
            }`}
          >
            {j === null ? s.nomor : benar ? '✓' : '✗'}
          </button>
        )
      })}
    </nav>
    </>
  )

  if (adaHasil) {
    const skor = hitungSkor(jawaban, kuis)
    const ulang = bagianUlang(jawaban, kuis)
    const salahIdx = kuis.soal.map((s, k) => (jawaban[k] !== s.kunci ? k : -1)).filter((k) => k >= 0)
    return (
      <section className="mx-auto w-full max-w-3xl p-4" aria-label="Hasil kuis">
        <h2 className="mb-3 text-center font-judul text-3xl">Hasil Kuis</h2>
        {stepper}
        <Cincin skor={skor} maks={kuis.soal.length * POIN_PER_SOAL} />
        <p className="my-3 text-center text-xl anim-masuk" role="status">
          {interpretasi(skor)}
        </p>

        <h3 className="mt-4 font-bold">Tinjau jawaban</h3>
        <ul className="my-2 space-y-2">
          {kuis.soal.map((s, k) => {
            const j = jawaban[k]
            const benar = j === s.kunci
            return (
              <li key={s.nomor}>
                <button
                  type="button"
                  onClick={() => setI(k)}
                  className="flex min-h-11 w-full items-start gap-2 rounded border-2 border-utama bg-white px-3 py-2 text-left"
                >
                  <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-base font-bold text-white ${benar ? 'bg-green-800' : 'bg-black'}`}>
                    {benar ? '✓' : '✗'}
                  </span>
                  <span className="flex-1">
                    <strong>Soal {s.nomor}</strong> · {benar ? 'Benar' : 'Salah'}
                    <span className="block text-base">{s.pertanyaan}</span>
                    {!benar && (
                      <span className="block text-base">
                        Kunci: {huruf[s.kunci]}. {s.opsi[s.kunci]}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        {ulang.length > 0 && (
          <>
            <h3 className="mt-4 font-bold">Bagian yang perlu diulang:</h3>
            <ul className="my-2 flex flex-wrap gap-2">
              {ulang.map((id) => (
                <li key={id}>
                  <button className={btnLuar} onClick={() => keBagian(id)}>
                    {judulBagian[id] ?? id}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          {salahIdx.length > 0 && (
            <button
              className={btn}
              onClick={() => {
                setJawaban(jawaban.map((j, k) => (j === kuis.soal[k].kunci ? j : null)))
                setI(salahIdx[0])
              }}
            >
              Ulangi yang salah ({salahIdx.length})
            </button>
          )}
          <button
            className={btnLuar}
            onClick={() => {
              setJawaban(Array(kuis.soal.length).fill(null))
              setI(0)
            }}
          >
            Ulangi semua
          </button>
        </div>
      </section>
    )
  }

  const s = kuis.soal[i]
  const dipilih = jawaban[i]
  const terkunci = dipilih !== null
  const betul = terkunci && dipilih === s.kunci

  return (
    <section className="mx-auto w-full max-w-4xl p-4" aria-label={`Soal ${s.nomor}`}>
      {stepper}
      <div className="mb-2 h-2 w-full overflow-hidden rounded bg-lembut" aria-hidden>
        <div className="h-full bg-utama transition-all duration-500" style={{ width: `${(terjawab / kuis.soal.length) * 100}%` }} />
      </div>
      <p className="font-judul text-3xl">
        Soal {String(s.nomor).padStart(2, '0')} <span className="text-lg">dari {kuis.soal.length}</span>
      </p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div>
          <p className="mb-3 text-lg">{s.pertanyaan}</p>
          <ul className="space-y-2">
            {s.opsi.map((o, k) => {
              const benar = terkunci && k === s.kunci
              const salah = terkunci && k === dipilih && k !== s.kunci
              return (
                <li key={k}>
                  <button
                    type="button"
                    disabled={terkunci}
                    data-opsi=""
                    onClick={() => pilih(k)}
                    onAnimationEnd={() => setGetar(null)}
                    aria-pressed={dipilih === k}
                    aria-keyshortcuts={huruf[k]}
                    className={`flex min-h-11 w-full items-start gap-3 rounded border-2 px-3 py-2 text-left transition-all ${
                      terkunci ? '' : 'hover:-translate-y-0.5 hover:bg-lembut/60 hover:shadow active:scale-[0.98]'
                    } ${
                      benar
                        ? `border-green-800 bg-green-50 ${betul && dipilih === k ? 'anim-pop' : ''}`
                        : salah
                          ? `border-black bg-gray-100 ${getar === k ? 'anim-getar' : ''}`
                          : terkunci
                            ? 'border-gray-300 bg-white text-gray-500'
                            : 'border-utama bg-white'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-base font-bold ${
                        benar ? 'border-green-800 bg-green-800 text-white' : salah ? 'border-black bg-black text-white' : 'border-utama'
                      }`}
                    >
                      {benar ? '✓' : salah ? '✗' : huruf[k].toUpperCase()}
                    </span>
                    <span className="flex-1">{o}</span>
                    {benar && <span className="font-bold">Benar</span>}
                    {salah && <span className="font-bold">Salah</span>}
                  </button>
                </li>
              )
            })}
          </ul>
          {!terkunci && <p className="mt-2 text-base">Tip: tekan huruf a–{huruf[s.opsi.length - 1]} di papan ketik untuk menjawab.</p>}
        </div>
        {s.gambar && <Zoom src={s.gambar} alt={`Gambar soal ${s.nomor}`} className="mx-auto max-h-[55vh]" />}
      </div>

      {terkunci && (
        <div className="anim-masuk mt-4 rounded bg-lembut p-3" role="status">
          <p className="font-bold">
            {betul ? '✓ Jawaban Anda benar! +10 poin' : '✗ Jawaban Anda salah'}. Jawaban: {huruf[s.kunci]}. {s.opsi[s.kunci]}
          </p>
          {s.pembahasan && <p className="mt-1">{s.pembahasan}</p>}
          {s.gambarPembahasan && (
            <Zoom src={s.gambarPembahasan} alt={`Pembahasan soal ${s.nomor}`} className="mx-auto mt-2 max-h-[45vh]" />
          )}
        </div>
      )}

      <div className="mt-4 flex gap-3">
        <button className={btnLuar} disabled={i === 0} onClick={kembali}>
          Soal sebelumnya
        </button>
        <button className={btn} disabled={!terkunci} onClick={lanjut}>
          {i === kuis.soal.length - 1 ? 'Lihat skor' : 'Soal berikutnya'}
        </button>
      </div>
    </section>
  )
}
