import type { Identifikasi, Kuis, Mencocokkan } from './schema'

export const POIN_PER_SOAL = 10

export function hitungSkor(jawaban: (number | null)[], kuis: Kuis): number {
  return kuis.soal.reduce((n, s, i) => n + (jawaban[i] === s.kunci ? POIN_PER_SOAL : 0), 0)
}

/** Interpretasi sesuai halaman 59 PDF. */
export function interpretasi(skor: number): string {
  if (skor >= 90) return 'Mempertahankan pemahaman dan memperdalam materi.'
  if (skor >= 80) return 'Mengulang bagian materi yang masih kurang dikuasai.'
  if (skor >= 70) return 'Memperkuat pemahaman terminologi dan wilayah vaskularisasi.'
  return 'Mempelajari kembali materi dan mengulang latihan identifikasi anatomi.'
}

/** Id bagian yang perlu diulang, tanpa duplikat, sesuai urutan soal. */
export function bagianUlang(jawaban: (number | null)[], kuis: Kuis): string[] {
  const hasil: string[] = []
  kuis.soal.forEach((s, i) => {
    if (jawaban[i] !== s.kunci && !hasil.includes(s.ulang)) hasil.push(s.ulang)
  })
  return hasil
}

/** Daftar nama unik untuk pilihan latihan, diacak. */
export function opsiLatihan(l: Identifikasi, acak: () => number = Math.random): string[] {
  const unik = [...new Set(l.titik.map((t) => t.jawaban))]
  for (let i = unik.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1))
    ;[unik[i], unik[j]] = [unik[j], unik[i]]
  }
  return unik
}

export function cekLatihan(l: Identifikasi, isi: Record<number, string>): Record<number, boolean> {
  return Object.fromEntries(l.titik.map((t) => [t.nomor, isi[t.nomor] === t.jawaban]))
}

export function opsiMencocokkan(l: Mencocokkan, kolom: number, acak: () => number = Math.random): string[] {
  const unik = [...new Set(l.baris.map((b) => b.jawaban[kolom]))]
  for (let i = unik.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1))
    ;[unik[i], unik[j]] = [unik[j], unik[i]]
  }
  return unik
}

export function cekMencocokkan(l: Mencocokkan, isi: Record<string, string>): Record<string, boolean> {
  const out: Record<string, boolean> = {}
  l.baris.forEach((b) =>
    b.jawaban.forEach((j, k) => {
      out[`${b.nama}|${k}`] = isi[`${b.nama}|${k}`] === j
    }),
  )
  return out
}
