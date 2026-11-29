// Uji integrasi lokal: Wrangler + D1 sungguhan (database sementara, tidak menyentuh data dev).
// Jalankan setelah `npm run build`:  npm run test:penghitung
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const PORT = 8799
const DASAR = `http://127.0.0.1:${PORT}`
const wrangler = join('node_modules', 'wrangler', 'bin', 'wrangler.js')
const data = mkdtempSync(join(tmpdir(), 'd1-uji-'))
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }
const d1 = (...argumen) => {
  const r = spawnSync(process.execPath, [wrangler, 'd1', ...argumen, '--local', '--persist-to', data], { env, encoding: 'utf8' })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  return r.stdout
}

let server
let log = ''
const lulus = (nama) => console.log(`  ✓ ${nama}`)
try {
  d1('migrations', 'apply', 'kunjungan')
  lulus('migrasi D1 diterapkan')

  server = spawn(process.execPath, [wrangler, 'dev', '--port', String(PORT), '--ip', '127.0.0.1', '--persist-to', data], { env })
  server.stdout.on('data', (d) => (log += d))
  server.stderr.on('data', (d) => (log += d))
  const mulai = Date.now()
  for (;;) {
    try {
      if ((await fetch(`${DASAR}/api/statistik`)).ok) break
    } catch {
      /* belum siap */
    }
    if (Date.now() - mulai > 60_000) throw new Error('wrangler dev tidak siap dalam 60 detik\n' + log)
    await new Promise((r) => setTimeout(r, 500))
  }

  const statistik = async () => (await fetch(`${DASAR}/api/statistik`)).json()
  const tambah = () => fetch(`${DASAR}/api/kunjungan`, { method: 'POST' })

  let s = await statistik()
  assert.equal(s.total, 0)
  assert.equal(s.harian.length, 30)
  lulus('database kosong: total 0, 30 hari')

  assert.equal((await (await tambah()).json()).total, 1)
  lulus('satu POST menambah tepat 1')

  await statistik()
  assert.equal((await statistik()).total, 1)
  lulus('GET hanya membaca')

  const jawaban = await Promise.all(Array.from({ length: 200 }, tambah))
  assert.ok(jawaban.every((r) => r.ok), 'ada POST yang gagal')
  s = await statistik()
  assert.equal(s.total, 201)
  assert.equal(s.hariIni, 201)
  assert.equal(s.harian.at(-1).jumlah, 201)
  lulus('200 kunjungan bersamaan terhitung semua (total 201)')

  const makassar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(new Date())
  assert.equal(s.harian.at(-1).tanggal, makassar)
  lulus(`tanggal hari ini mengikuti Asia/Makassar (${makassar})`)

  for (const jalur of ['/', '/statistik']) {
    const r = await fetch(DASAR + jalur, { headers: { 'sec-fetch-mode': 'navigate' } })
    assert.equal(r.status, 200, jalur)
    assert.match(await r.text(), /<div id="root">/)
  }
  lulus('halaman materi dan /statistik dilayani')

  console.log('Semua uji penghitung lulus.')
} catch (e) {
  console.error(e)
  process.exitCode = 1
} finally {
  if (server?.pid) {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(server.pid), '/t', '/f'])
    else server.kill()
  }
  try {
    rmSync(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 })
  } catch {
    console.warn(`Folder sementara belum terhapus: ${data}`)
  }
}
