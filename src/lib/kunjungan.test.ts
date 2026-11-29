import { describe, expect, it } from 'vitest'
import { catatKunjungan } from './kunjungan'
import { rentangHari, tanggalMakassar } from '../../worker/tanggal'
import { tangani, type Env } from '../../worker/tangani'

const sesiBaru = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

const server = () => {
  const panggilan: string[] = []
  let total = 0
  const ambil = (async (url: string, init?: RequestInit) => {
    panggilan.push(`${init?.method ?? 'GET'} ${url}`)
    if (init?.method === 'POST') total++
    return new Response(JSON.stringify(url === '/api/statistik' ? { total, hariIni: total, harian: [] } : { total }))
  }) as typeof fetch
  return { ambil, panggilan, total: () => total }
}

describe('penghitung di peramban', () => {
  it('sesi baru menambah tepat 1; muat ulang hanya membaca; tab baru dihitung lagi', async () => {
    const s = server()
    const tab = sesiBaru()
    expect(await catatKunjungan({ ambil: s.ambil, sesi: tab })).toBe(1)
    expect(await catatKunjungan({ ambil: s.ambil, sesi: tab })).toBe(1)
    expect(s.panggilan).toEqual(['POST /api/kunjungan', 'GET /api/statistik'])
    expect(await catatKunjungan({ ambil: s.ambil, sesi: sesiBaru() })).toBe(2)
  })
  it('API mati: null, dan boleh dicoba lagi', async () => {
    const tab = sesiBaru()
    const mati = (async () => {
      throw new Error('offline')
    }) as typeof fetch
    expect(await catatKunjungan({ ambil: mati, sesi: tab })).toBeNull()
    const s = server()
    expect(await catatKunjungan({ ambil: s.ambil, sesi: tab })).toBe(1)
  })
  it('jawaban galat atau tidak valid dianggap gagal', async () => {
    for (const r of [new Response('x', { status: 503 }), new Response('<html>'), new Response('{"total":"7"}')]) {
      const ambil = (async () => r) as typeof fetch
      expect(await catatKunjungan({ ambil, sesi: sesiBaru() })).toBeNull()
    }
  })
  it('tanpa penyimpanan sesi hanya membaca', async () => {
    const s = server()
    await catatKunjungan({ ambil: s.ambil, sesi: null })
    expect(s.total()).toBe(0)
  })
})

describe('tanggal Asia/Makassar', () => {
  it('berganti hari pada 16.00 UTC', () => {
    expect(tanggalMakassar(new Date('2026-11-29T15:59:59Z'))).toBe('2026-11-29')
    expect(tanggalMakassar(new Date('2026-11-29T16:00:00Z'))).toBe('2026-11-30')
  })
  it('30 hari berurutan melewati batas bulan', () => {
    const h = rentangHari(new Date('2026-12-05T02:00:00Z'), 30)
    expect(h).toHaveLength(30)
    expect(new Set(h).size).toBe(30)
    expect(h[0]).toBe('2026-11-06')
    expect(h[29]).toBe('2026-12-05')
  })
})

describe('worker', () => {
  const rusak: Env = {
    DB: {
      prepare() {
        throw new Error('batas D1 terlampaui')
      },
    },
    ASSETS: { fetch: async () => new Response('aset') },
  }
  const minta = (path: string, method = 'GET') => tangani(new Request(`http://x${path}`, { method }), rusak)

  it('D1 gagal menjadi 503, aset tetap dilayani', async () => {
    const asli = console.error
    console.error = () => {}
    expect((await minta('/api/statistik')).status).toBe(503)
    expect((await minta('/api/kunjungan', 'POST')).status).toBe(503)
    console.error = asli
    expect(await (await minta('/')).text()).toBe('aset')
  })
  it('metode dan jalur salah ditolak', async () => {
    expect((await minta('/api/kunjungan')).status).toBe(405)
    expect((await minta('/api/statistik', 'POST')).status).toBe(405)
    expect((await minta('/api/lain')).status).toBe(404)
  })
})
