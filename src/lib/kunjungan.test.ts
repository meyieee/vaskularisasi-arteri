import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { catatKunjungan } from './kunjungan'
import { rentangHari, tanggalMakassar } from '../../server/tanggal'
import { POST } from '../../api/kunjungan'
import { GET } from '../../api/statistik'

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

/** Tiruan REST Upstash: hanya perintah yang dipakai penghitung. Bukan Redis sungguhan. */
function redisTiruan() {
  const hash = new Map<string, number>()
  const jalankan = ([perintah, , field, n]: (string | number)[]) => {
    if (perintah === 'HINCRBY') {
      hash.set(String(field), (hash.get(String(field)) ?? 0) + Number(n))
      return { result: hash.get(String(field)) }
    }
    if (perintah === 'HVALS') return { result: [...hash.values()].map(String) }
    if (perintah === 'HGETALL') return { result: [...hash].flatMap(([k, v]) => [k, String(v)]) }
    return { error: 'ERR perintah tidak dikenal' }
  }
  const permintaan: { url: string; token: string }[] = []
  const ambil = async (url: string, init: RequestInit) => {
    permintaan.push({ url, token: new Headers(init.headers).get('authorization') ?? '' })
    const isi = JSON.parse(String(init.body))
    return new Response(JSON.stringify(url.endsWith('/multi-exec') ? isi.map(jalankan) : jalankan(isi)))
  }
  return { ambil, hash, permintaan }
}

describe('fungsi Vercel /api', () => {
  const req = () => new Request('http://x/api')
  let redis: ReturnType<typeof redisTiruan>

  beforeEach(() => {
    redis = redisTiruan()
    vi.stubGlobal('fetch', redis.ambil)
    vi.stubEnv('KV_REST_API_URL', 'https://contoh.upstash.io/')
    vi.stubEnv('KV_REST_API_TOKEN', 'rahasia')
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('POST menambah tepat 1 dan GET hanya membaca', async () => {
    expect(await (await POST(req())).json()).toEqual({ total: 1 })
    await GET(req())
    const s = await (await GET(req())).json()
    expect(s.total).toBe(1)
    expect(s.hariIni).toBe(1)
    expect(s.harian).toHaveLength(30)
    expect(redis.permintaan[0]).toEqual({ url: 'https://contoh.upstash.io/multi-exec', token: 'Bearer rahasia' })
  })
  it('kunjungan bersamaan terhitung semua', async () => {
    await Promise.all(Array.from({ length: 100 }, () => POST(req())))
    expect((await (await GET(req())).json()).total).toBe(100)
  })
  it('total mencakup hari di luar 30 hari', async () => {
    redis.hash.set('2020-01-01', 5)
    await POST(req())
    const s = await (await GET(req())).json()
    expect(s.total).toBe(6)
    expect(s.hariIni).toBe(1)
  })
  it('respons tidak di-cache', async () => {
    expect((await GET(req())).headers.get('cache-control')).toBe('no-store')
  })
  it('tanpa konfigurasi atau Redis gagal menjadi 503', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', async () => new Response('x', { status: 401 }))
    expect((await POST(req())).status).toBe(503)
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ error: 'ERR' })))
    expect((await POST(req())).status).toBe(503)
    expect((await GET(req())).status).toBe(503)
    vi.stubEnv('KV_REST_API_URL', undefined)
    vi.stubEnv('KV_REST_API_TOKEN', undefined)
    vi.stubEnv('UPSTASH_REDIS_REST_URL', undefined)
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', undefined)
    expect((await GET(req())).status).toBe(503)
  })
})
