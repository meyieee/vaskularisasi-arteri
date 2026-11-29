import { parseBagian, parseKuis, type Bagian } from './schema'
import kuisJson from '../content/kuis.json'

// Semua berkas di src/content/bagian dimuat otomatis dan diurutkan sesuai `urutan`.
const modul = import.meta.glob('../content/bagian/*.json', { eager: true, import: 'default' }) as Record<string, unknown>

/** Urutan bagian mengikuti PDF (halaman 1–60). */
export const urutan = [
  'pembuka',
  'pendahuluan',
  'gambaran-umum',
  'arteri-cerebri',
  'circulus-arteriosus',
  'vertebrobasilar-cerebellum',
  'truncus-encephali',
  'medulla-spinalis',
  'terminologi',
  'kuis',
  'evaluasi',
]

const semua = Object.values(modul).map(parseBagian)
export const daftarBagian: Bagian[] = urutan.map((id) => {
  const b = semua.find((x) => x.id === id)
  if (!b) throw new Error(`Bagian ${id} tidak ditemukan di src/content/bagian`)
  return b
})
if (semua.length !== urutan.length) throw new Error('Ada berkas bagian yang belum terdaftar di urutan')

export const kuis = parseKuis(kuisJson)

export const judulBagian: Record<string, string> = Object.fromEntries(daftarBagian.map((b) => [b.id, b.judul]))
