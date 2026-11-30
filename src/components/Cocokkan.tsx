import { useMemo, useState } from 'react'
import type { Mencocokkan } from '../lib/schema'
import { cekMencocokkan, opsiMencocokkan } from '../lib/logika'
import { Tutorial } from './Tutorial'

const btn = 'min-h-11 min-w-11 rounded bg-utama px-4 text-white disabled:opacity-50'
const btnLuar = 'min-h-11 min-w-11 rounded border-2 border-utama px-4 text-utama'

export function Cocokkan({ langkah }: { langkah: Mencocokkan }) {
  const opsi = useMemo(() => langkah.kolom.map((_, k) => opsiMencocokkan(langkah, k)), [langkah])
  const [isi, setIsi] = useState<Record<string, string>>({})
  const [hasil, setHasil] = useState<Record<string, boolean> | null>(null)
  const total = langkah.baris.length * langkah.kolom.length
  const lengkap = Object.values(isi).filter(Boolean).length === total
  const benar = hasil ? Object.values(hasil).filter(Boolean).length : 0

  return (
    <section className="mx-auto w-full max-w-5xl p-4" aria-label={langkah.judul}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-judul text-2xl sm:text-3xl">{langkah.judul}</h2>
        <Tutorial jenis="mencocokkan" />
      </div>
      {langkah.petunjuk && <p className="mb-3">{langkah.petunjuk}</p>}
      <div className="space-y-4">
        {langkah.baris.map((b) => (
          <fieldset key={b.nama} className="rounded border-2 border-lembut bg-white p-3">
            <legend className="px-2 text-lg font-bold">{b.nama}</legend>
            <div className="grid gap-3 md:grid-cols-2">
              {langkah.kolom.map((kol, k) => {
                const id = `${b.nama}|${k}`
                return (
                  <label key={id} className="block">
                    <span className="mb-1 block font-bold">{kol}</span>
                    <select
                      className="min-h-11 w-full rounded border-2 border-utama bg-white px-2"
                      value={isi[id] ?? ''}
                      disabled={!!hasil}
                      onChange={(e) => setIsi({ ...isi, [id]: e.target.value })}
                    >
                      <option value="">Pilih…</option>
                      {opsi[k].map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                    {hasil && (
                      <span className="mt-1 block font-bold">{hasil[id] ? '✓ Benar' : `✗ Salah (jawaban: ${b.jawaban[k]})`}</span>
                    )}
                  </label>
                )
              })}
            </div>
          </fieldset>
        ))}
      </div>
      {hasil && (
        <p className="mt-3 font-bold" role="status">
          {benar} dari {total} benar.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button className={btn} disabled={!lengkap || !!hasil} onClick={() => setHasil(cekMencocokkan(langkah, isi))}>
          Cek jawaban
        </button>
        <button
          className={btnLuar}
          onClick={() => {
            setIsi({})
            setHasil(null)
          }}
        >
          Ulangi
        </button>
      </div>
    </section>
  )
}
