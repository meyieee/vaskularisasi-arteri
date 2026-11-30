import { useEffect, useRef, useState } from 'react'

export type JenisTutorial = 'identifikasi' | 'mencocokkan' | 'kuis'

export const AWALAN_TUTORIAL = 'vaskularisasi-tutorial-'

const isi: Record<JenisTutorial, { judul: string; langkah: [string, string][] }> = {
  identifikasi: {
    judul: 'Cara mengisi latihan gambar',
    langkah: [
      ['✋', 'Seret sebuah nama dari daftar, lalu lepas di kotak ……… atau titik bernomor pada gambar.'],
      ['👆', 'Bisa juga tanpa menyeret: ketuk nama, lalu ketuk kotaknya.'],
      ['↔️', 'Salah tempat? Seret nama ke kotak lain, atau seret kembali ke daftar.'],
      ['✅', 'Setelah terisi, tekan "Cek jawaban". Yang bertanda ✗ bisa diperbaiki lalu dicek lagi.'],
      ['➡️', 'Sudah mencoba? Jawaban lengkap ada di slide berikutnya.'],
      ['🔍', 'Di HP, tekan "Perbesar gambar" agar kotak lebih mudah dibaca, lalu geser gambarnya.'],
    ],
  },
  mencocokkan: {
    judul: 'Cara mencocokkan',
    langkah: [
      ['👆', 'Ketuk kolom "Pilih…" di bawah setiap nama.'],
      ['📋', 'Pilih jawaban yang cocok dari daftar.'],
      ['✅', 'Setelah semua terisi, tekan "Cek jawaban".'],
      ['🔁', 'Tekan "Ulangi" untuk mencoba dari awal.'],
    ],
  },
  kuis: {
    judul: 'Cara mengerjakan kuis',
    langkah: [
      ['1️⃣', 'Ada 10 soal, satu soal per layar. Setiap jawaban benar bernilai 10.'],
      ['👆', 'Ketuk satu pilihan. Jawaban langsung terkunci dan tidak bisa diganti.'],
      ['💡', 'Baca penjelasannya, lalu tekan "Soal berikutnya".'],
      ['🔍', 'Ketuk gambar soal untuk memperbesarnya.'],
      ['🏁', 'Setelah soal terakhir, tekan "Lihat skor" untuk melihat hasil dan bagian yang perlu diulang.'],
    ],
  },
}

function sudahDilihat(jenis: JenisTutorial) {
  try {
    return localStorage.getItem(AWALAN_TUTORIAL + jenis) === '1'
  } catch {
    return false
  }
}

/** Tombol "Cara bermain" plus jendela petunjuk yang terbuka sendiri saat pertama kali. */
export function Tutorial({ jenis }: { jenis: JenisTutorial }) {
  const [buka, setBuka] = useState(() => !sudahDilihat(jenis))
  const dialog = useRef<HTMLDialogElement>(null)
  const { judul, langkah } = isi[jenis]

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (buka && !d.open) d.showModal()
    if (!buka && d.open) d.close()
  }, [buka])

  const tutup = () => {
    try {
      localStorage.setItem(AWALAN_TUTORIAL + jenis, '1')
    } catch {
      /* penyimpanan diblokir: petunjuk akan muncul lagi */
    }
    setBuka(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setBuka(true)}
        className="min-h-11 shrink-0 rounded-full border-2 border-utama bg-white px-4 font-bold text-utama"
      >
        ? Cara bermain
      </button>
      <dialog
        ref={dialog}
        onClose={tutup}
        aria-label={judul}
        className="anim-masuk m-auto max-h-[92dvh] w-[min(92vw,32rem)] overflow-auto rounded-xl border-4 border-utama bg-white p-5 text-abu-tua backdrop:bg-gelap/60"
      >
        <h2 className="mb-3 font-judul text-2xl">{judul}</h2>
        {jenis === 'identifikasi' && (
          <div className="mb-3 flex items-center justify-between rounded-lg bg-lembut/50 p-3" aria-hidden>
            <span className="demo-seret rounded border-2 border-utama bg-white px-3 py-1 font-bold">A. basilaris</span>
            <span className="rounded border-2 border-dashed border-utama bg-white px-4 py-1">1. ………</span>
          </div>
        )}
        <ol className="space-y-3">
          {langkah.map(([ikon, teks]) => (
            <li key={teks} className="flex gap-3">
              <span className="text-2xl leading-6" aria-hidden>
                {ikon}
              </span>
              <span className="text-base">{teks}</span>
            </li>
          ))}
        </ol>
        <button type="button" autoFocus onClick={tutup} className="mt-5 min-h-11 w-full rounded bg-utama px-4 font-bold text-white">
          Mengerti, mulai
        </button>
      </dialog>
    </>
  )
}
