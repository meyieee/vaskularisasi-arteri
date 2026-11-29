import { z } from 'zod'

const halaman = z.number().int().min(1).max(60)
const koordinat = z.number().min(0).max(1)

const butir = z.union([z.string(), z.object({ teks: z.string(), anak: z.array(z.string()).default([]) })])

/** Isi slide berurutan. Teks tebal ditandai **seperti ini**. */
export const blok = z.discriminatedUnion('jenis', [
  z.object({ jenis: z.literal('p'), teks: z.string() }),
  z.object({ jenis: z.literal('daftar'), gaya: z.enum(['titik', 'angka']), butir: z.array(butir).min(1) }),
  z.object({ jenis: z.literal('tabel'), kepala: z.array(z.string()).min(1), baris: z.array(z.array(z.string())).min(1) }),
])

const gambar = z.object({ src: z.string(), keterangan: z.string().optional() })

const slide = z.object({
  tipe: z.literal('slide'),
  halaman,
  judul: z.string().optional(),
  blok: z.array(blok).default([]),
  gambar: z.array(gambar).default([]),
  /** samping: teks dan gambar berdampingan; bawah: gambar di bawah teks; galeri: gambar berjajar dengan keterangan. */
  tataletak: z.enum(['samping', 'bawah', 'galeri']).default('bawah'),
  gambarDi: z.enum(['kiri', 'kanan']).default('kanan'),
})

const titik = z.object({
  nomor: z.number().int().positive(),
  x: koordinat,
  y: koordinat,
  /** Titik tambahan untuk label yang menunjuk lebih dari satu tempat. */
  lainnya: z.array(z.object({ x: koordinat, y: koordinat })).default([]),
  /** Kotak isian bertitik-titik pada gambar soal (pecahan lebar/tinggi gambar). */
  kotak: z.object({ x: koordinat, y: koordinat, lebar: koordinat, tinggi: koordinat }),
  jawaban: z.string().min(1),
})

const identifikasi = z.object({
  tipe: z.literal('identifikasi'),
  judul: z.string().optional(),
  halamanSoal: halaman,
  halamanJawaban: halaman,
  gambar: z.string(),
  gambarJawaban: z.string(),
  titik: z.array(titik).min(1),
})

const mencocokkan = z.object({
  tipe: z.literal('mencocokkan'),
  halaman,
  judul: z.string(),
  petunjuk: z.string().optional(),
  kolom: z.array(z.string()).min(1),
  baris: z.array(z.object({ nama: z.string(), jawaban: z.array(z.string()) })).min(2),
})

const video = z.object({
  tipe: z.literal('video'),
  halaman,
  sitasi: z.string(),
  youtubeId: z.string().regex(/^[\w-]{11}$/),
  poster: z.string().nullable().optional(),
  tautan: z.string().url(),
})

const kuisLangkah = z.object({
  tipe: z.literal('kuis'),
  halamanMulai: halaman,
  halamanAkhir: halaman,
})

export const langkah = z.discriminatedUnion('tipe', [slide, identifikasi, mencocokkan, video, kuisLangkah])

export const bagian = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    judul: z.string().min(1),
    langkah: z.array(langkah).min(1),
  })
  .superRefine((b, ctx) => {
    b.langkah.forEach((l, i) => {
      if (l.tipe !== 'mencocokkan') return
      l.baris.forEach((r) => {
        if (r.jawaban.length !== l.kolom.length)
          ctx.addIssue({ code: 'custom', path: ['langkah', i], message: `baris ${r.nama}: jumlah jawaban != jumlah kolom` })
      })
    })
  })

export const soal = z
  .object({
    nomor: z.number().int().min(1).max(10),
    pertanyaan: z.string(),
    gambar: z.string().optional(),
    opsi: z.array(z.string()).min(4).max(5),
    kunci: z.number().int().min(0).max(4),
    pembahasan: z.string().optional(),
    gambarPembahasan: z.string().optional(),
    ulang: z.string(),
  })
  .refine((s) => s.kunci < s.opsi.length, { message: 'kunci di luar opsi' })

export const kuis = z.object({
  judul: z.string(),
  soal: z.array(soal).length(10),
})

export type Bagian = z.infer<typeof bagian>
export type Langkah = z.infer<typeof langkah>
export type Blok = z.infer<typeof blok>
export type Slide = Extract<Langkah, { tipe: 'slide' }>
export type Identifikasi = z.infer<typeof identifikasi>
export type Mencocokkan = z.infer<typeof mencocokkan>
export type Video = z.infer<typeof video>
export type Soal = z.infer<typeof soal>
export type Kuis = z.infer<typeof kuis>

export const parseBagian = (data: unknown): Bagian => bagian.parse(data)
export const parseKuis = (data: unknown): Kuis => kuis.parse(data)
