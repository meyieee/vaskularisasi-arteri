import { z } from 'zod'

const KUNCI = 'vaskularisasi-sudah-dihitung'
const BATAS_MS = 5000

const total = z.object({ total: z.number().int().nonnegative() })
const statistik = total.extend({
  hariIni: z.number().int().nonnegative(),
  harian: z.array(z.object({ tanggal: z.string(), jumlah: z.number().int().nonnegative() })),
})
export type Statistik = z.infer<typeof statistik>

interface Alat {
  ambil: typeof fetch
  sesi: Pick<Storage, 'getItem' | 'setItem'> | null
}

function sesiPeramban(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

const bawaan = (): Alat => ({ ambil: (...a) => fetch(...a), sesi: sesiPeramban() })

export async function ambilStatistik(alat: Alat = bawaan()): Promise<Statistik | null> {
  try {
    const r = await alat.ambil('/api/statistik', { signal: AbortSignal.timeout(BATAS_MS) })
    if (!r.ok) return null
    return statistik.parse(await r.json())
  } catch {
    return null
  }
}

/**
 * Menghitung kunjungan sekali per sesi tab dan mengembalikan total.
 * Muat ulang hanya membaca. Mengembalikan null bila API gagal (penghitung disembunyikan).
 */
export async function catatKunjungan(alat: Alat = bawaan()): Promise<number | null> {
  let sudah = false
  try {
    sudah = alat.sesi?.getItem(KUNCI) === '1'
  } catch {
    /* penyimpanan diblokir */
  }
  if (sudah) return (await ambilStatistik(alat))?.total ?? null
  // Tanpa penyimpanan sesi, muat ulang tidak bisa dikenali: hanya baca agar angka tidak menggelembung.
  if (!alat.sesi) return (await ambilStatistik(alat))?.total ?? null

  try {
    // Ditandai sebelum mengirim, supaya muat ulang saat permintaan berjalan tidak menghitung dua kali.
    alat.sesi.setItem(KUNCI, '1')
  } catch {
    return (await ambilStatistik(alat))?.total ?? null
  }
  try {
    const r = await alat.ambil('/api/kunjungan', { method: 'POST', keepalive: true, signal: AbortSignal.timeout(BATAS_MS) })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return total.parse(await r.json()).total
  } catch {
    try {
      alat.sesi.setItem(KUNCI, '0') // gagal: boleh dicoba lagi pada muat berikutnya
    } catch {
      /* abaikan */
    }
    return null
  }
}

let sekali: Promise<number | null> | null = null
/** Satu permintaan per pemuatan halaman, walau komponen dipasang berkali-kali. */
export const kunjunganHalaman = () => (sekali ??= catatKunjungan())
