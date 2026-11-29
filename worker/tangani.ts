/**
 * Worker penghitung akses. Aset statis dilayani Cloudflare; hanya /api/* yang masuk ke sini.
 * Tidak menyimpan alamat IP atau data pribadi: hanya tanggal dan jumlah kunjungan.
 */
import { tanggalMakassar, rentangHari } from './tanggal'

// Tipe minimal D1 agar tidak perlu paket tambahan.
export interface D1Statement {
  bind(...nilai: unknown[]): D1Statement
  run(): Promise<unknown>
  first<T = unknown>(): Promise<T | null>
  all<T = unknown>(): Promise<{ results: T[] }>
}
export interface D1 {
  prepare(sql: string): D1Statement
}
export interface Env {
  DB: D1
  ASSETS: { fetch(permintaan: Request): Promise<Response> }
}

const SQL_TAMBAH =
  'INSERT INTO kunjungan (tanggal, jumlah) VALUES (?1, 1) ON CONFLICT(tanggal) DO UPDATE SET jumlah = jumlah + 1'
const SQL_TOTAL = 'SELECT COALESCE(SUM(jumlah), 0) AS total FROM kunjungan'
const SQL_RENTANG = 'SELECT tanggal, jumlah FROM kunjungan WHERE tanggal >= ?1 AND tanggal <= ?2 ORDER BY tanggal'

const json = (data: unknown, status = 200, tambahan: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...tambahan },
  })

async function bacaTotal(db: D1): Promise<number> {
  const baris = await db.prepare(SQL_TOTAL).first<{ total: number }>()
  return baris?.total ?? 0
}

export async function tangani(permintaan: Request, env: Env, sekarang: Date = new Date()): Promise<Response> {
  const { pathname } = new URL(permintaan.url)
  if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(permintaan)

  try {
    if (pathname === '/api/kunjungan') {
      if (permintaan.method !== 'POST') return json({ galat: 'Gunakan POST' }, 405, { allow: 'POST' })
      await env.DB.prepare(SQL_TAMBAH).bind(tanggalMakassar(sekarang)).run()
      return json({ total: await bacaTotal(env.DB) })
    }

    if (pathname === '/api/statistik') {
      if (permintaan.method !== 'GET') return json({ galat: 'Gunakan GET' }, 405, { allow: 'GET' })
      const hari = rentangHari(sekarang, 30)
      const hariIni = hari[hari.length - 1]
      const { results } = await env.DB.prepare(SQL_RENTANG).bind(hari[0], hariIni).all<{ tanggal: string; jumlah: number }>()
      const peta = new Map(results.map((r) => [r.tanggal, r.jumlah]))
      const harian = hari.map((tanggal) => ({ tanggal, jumlah: peta.get(tanggal) ?? 0 }))
      return json({ total: await bacaTotal(env.DB), hariIni: peta.get(hariIni) ?? 0, harian })
    }

    return json({ galat: 'Tidak ditemukan' }, 404)
  } catch (e) {
    console.error('Galat penghitung:', e)
    return json({ galat: 'Penghitung tidak tersedia' }, 503)
  }
}
