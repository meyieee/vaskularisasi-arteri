import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { parseBagian } from './schema'

const load = (f: string) => JSON.parse(readFileSync(new URL(`../content/${f.startsWith('kuis') ? '' : 'bagian/'}${f}`, import.meta.url), 'utf8'))

describe('skema materi', () => {
  it('menerima semua berkas materi', () => {
    for (const f of ['circulus-arteriosus', 'vertebrobasilar-cerebellum', 'truncus-encephali', 'medulla-spinalis', 'arteri-cerebri'])
      expect(() => parseBagian(load(`${f}.json`)), f).not.toThrow()
  })
  it('menolak halaman di luar 1-60', () => {
    expect(() => parseBagian({ id: 'x', judul: 'x', langkah: [{ tipe: 'slide', halaman: 61 }] })).toThrow()
  })
  it('menolak titik di luar 0-1', () => {
    expect(() =>
      parseBagian({
        id: 'x',
        judul: 'x',
        langkah: [
          {
            tipe: 'identifikasi',
            halamanSoal: 17,
            halamanJawaban: 18,
            gambar: '/a.png',
            gambarJawaban: '/b.png',
            titik: [{ nomor: 1, x: 2, y: 0, jawaban: 'a' }],
          },
        ],
      }),
    ).toThrow()
  })
  it('menolak baris mencocokkan dengan jumlah jawaban salah', () => {
    expect(() =>
      parseBagian({
        id: 'x',
        judul: 'x',
        langkah: [
          { tipe: 'mencocokkan', halaman: 13, judul: 'x', kolom: ['a', 'b'], baris: [{ nama: 'p', jawaban: ['1'] }, { nama: 'q', jawaban: ['1', '2'] }] },
        ],
      }),
    ).toThrow()
  })
  it('koreksi yang disetujui terpasang', () => {
    const t = JSON.stringify(load('circulus-arteriosus.json'))
    expect(t).not.toContain('rterletak')
    expect(t).toContain('terletak')
  })
})
