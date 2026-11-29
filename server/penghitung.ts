/**
 * Penghitung akses untuk Vercel Functions dengan Upstash Redis (REST).
 * Tidak menyimpan alamat IP atau data pribadi: hanya tanggal dan jumlah kunjungan.
 */
import { tanggalMakassar, rentangHari } from './tanggal.js'

/** Satu hash: nama field = tanggal WITA, nilai = jumlah kunjungan. */
export const KUNCI = 'kunjungan:harian'
const BATAS_MS = 4000

type Perintah = (string | number)[]
interface Balasan {
  result?: unknown
  error?: string
}

function konfigurasi() {
  // Integrasi Marketplace memakai salah satu dari dua pasang nama ini.
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) throw new Error('Variabel lingkungan Redis belum diatur')
  return { url: url.replace(/\/$/, ''), token }
}

async function kirim(jalur: string, isi: unknown): Promise<unknown> {
  const { url, token } = konfigurasi()
  const r = await fetch(url + jalur, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(isi),
    signal: AbortSignal.timeout(BATAS_MS),
  })
  if (!r.ok) throw new Error(`Redis HTTP ${r.status}`)
  return r.json()
}

function hasil(b: Balasan): unknown {
  if (!b || b.error !== undefined) throw new Error(`Redis: ${b?.error ?? 'balasan kosong'}`)
  return b.result
}

function bilangan(v: unknown): number {
  const n = Number(v)
  if (!Number.isSafeInteger(n) || n < 0) throw new Error(`Nilai tidak valid: ${String(v)}`)
  return n
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })

async function aman(kerja: () => Promise<unknown>): Promise<Response> {
  try {
    return json(await kerja())
  } catch (e) {
    console.error('Galat penghitung:', e)
    return json({ galat: 'Penghitung tidak tersedia' }, 503)
  }
}

/** Menambah hitungan hari ini tepat 1 dan mengembalikan total. */
export const tambahKunjungan = (sekarang: Date = new Date()) =>
  aman(async () => {
    // HINCRBY bersifat atomik, jadi kunjungan bersamaan tidak saling menimpa.
    const perintah: Perintah[] = [
      ['HINCRBY', KUNCI, tanggalMakassar(sekarang), 1],
      ['HVALS', KUNCI],
    ]
    const balasan = (await kirim('/multi-exec', perintah)) as Balasan[]
    if (!Array.isArray(balasan)) hasil(balasan)
    hasil(balasan[0])
    const nilai = hasil(balasan[1]) as unknown[]
    return { total: nilai.reduce<number>((n, v) => n + bilangan(v), 0) }
  })

/** Hanya membaca: total, hari ini, dan 30 hari terakhir. */
export const bacaStatistik = (sekarang: Date = new Date()) =>
  aman(async () => {
    // HGETALL lewat REST mengembalikan [field, nilai, field, nilai, ...].
    const datar = hasil((await kirim('', ['HGETALL', KUNCI])) as Balasan) as unknown[]
    const peta = new Map<string, number>()
    for (let i = 0; i + 1 < datar.length; i += 2) peta.set(String(datar[i]), bilangan(datar[i + 1]))
    const harian = rentangHari(sekarang, 30).map((tanggal) => ({ tanggal, jumlah: peta.get(tanggal) ?? 0 }))
    const total = [...peta.values()].reduce((a, b) => a + b, 0)
    return { total, hariIni: harian[harian.length - 1].jumlah, harian }
  })
