import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { bagianUlang, cekLatihan, cekMencocokkan, hitungSkor, interpretasi, opsiLatihan } from './logika'
import { parseBagian, parseKuis, type Identifikasi, type Mencocokkan } from './schema'
import { awal, muat, reset, simpan } from './progres'

const load = (f: string) => JSON.parse(readFileSync(new URL(`../content/${f.startsWith('kuis') ? '' : 'bagian/'}${f}`, import.meta.url), 'utf8'))
const kuis = parseKuis(load('kuis.json'))
const latihan = (f: string) => parseBagian(load(f)).langkah.find((l) => l.tipe === 'identifikasi') as Identifikasi

describe('latihan identifikasi', () => {
  it('jumlah label 13, 3, 5, 4 = 25', () => {
    const n = ['circulus-arteriosus', 'vertebrobasilar-cerebellum', 'truncus-encephali', 'medulla-spinalis'].map(
      (f) => latihan(`${f}.json`).titik.length,
    )
    expect(n).toEqual([13, 3, 5, 4])
  })
  it('jawaban circulus sesuai halaman 18', () => {
    expect(latihan('circulus-arteriosus.json').titik.map((t) => t.jawaban)).toEqual([
      'A. communicans anterior',
      'A. cerebri anterior (ACA)',
      'A. cerebri anterior (ACA)',
      'A. carotis interna',
      'A. carotis interna',
      'A. cerebri media (MCA)',
      'A. cerebri media (MCA)',
      'A. communicans posterior',
      'A. communicans posterior',
      'A. cerebri posterior (PCA)',
      'A. cerebri posterior (PCA)',
      'A. basilaris',
      'Aa. vertebrales',
    ])
  })
  it('opsi unik dan lengkap, cek benar/salah', () => {
    const l = latihan('circulus-arteriosus.json')
    expect(opsiLatihan(l).sort()).toEqual([...new Set(l.titik.map((t) => t.jawaban))].sort())
    const betul = Object.fromEntries(l.titik.map((t) => [t.nomor, t.jawaban]))
    expect(Object.values(cekLatihan(l, betul)).every(Boolean)).toBe(true)
    expect(cekLatihan(l, { ...betul, 1: 'A. basilaris' })[1]).toBe(false)
  })
  it('medulla: label 1 menunjuk dua titik', () => {
    expect(latihan('medulla-spinalis.json').titik[0].lainnya).toHaveLength(1)
  })
})

describe('mencocokkan', () => {
  it('menilai per sel', () => {
    const l = parseBagian(load('arteri-cerebri.json')).langkah.find((x) => x.tipe === 'mencocokkan') as Mencocokkan
    const betul = Object.fromEntries(l.baris.flatMap((b) => b.jawaban.map((j, k) => [`${b.nama}|${k}`, j])))
    expect(Object.values(cekMencocokkan(l, betul)).every(Boolean)).toBe(true)
    expect(cekMencocokkan(l, { ...betul, 'ACA|1': 'Gangguan lapang pandang' })['ACA|1']).toBe(false)
  })
})

describe('kuis', () => {
  it('10 soal dengan kunci yang disetujui', () => {
    expect(kuis.soal.map((s) => 'abcde'[s.kunci])).toEqual(['b', 'b', 'c', 'c', 'c', 'b', 'd', 'c', 'b', 'c'])
  })
  it('soal 2 tidak mengubah teks pembahasan PDF', () => {
    expect(kuis.soal[1].pembahasan).toContain('A. communicans anterior menghubungkan kedua ACA.')
  })
  it('soal 7-10 bergambar', () => {
    kuis.soal.slice(6).forEach((s) => expect(s.gambar && s.gambarPembahasan).toBeTruthy())
  })
  it('skor 10 poin per soal', () => {
    const semua = kuis.soal.map((s) => s.kunci)
    expect(hitungSkor(semua, kuis)).toBe(100)
    expect(hitungSkor(Array(10).fill(null), kuis)).toBe(0)
    expect(hitungSkor([...semua.slice(0, 9), null], kuis)).toBe(90)
  })
  it('interpretasi pada 100, 90, 80, 70, 60', () => {
    expect(interpretasi(100)).toMatch(/^Mempertahankan/)
    expect(interpretasi(90)).toMatch(/^Mempertahankan/)
    expect(interpretasi(80)).toMatch(/^Mengulang bagian/)
    expect(interpretasi(70)).toMatch(/^Memperkuat/)
    expect(interpretasi(60)).toMatch(/^Mempelajari kembali/)
  })
  it('bagian ulang unik dan berurutan', () => {
    const semua = kuis.soal.map((s) => s.kunci)
    expect(bagianUlang(semua, kuis)).toEqual([])
    expect(bagianUlang(Array(10).fill(null), kuis)).toEqual([
      'gambaran-umum',
      'circulus-arteriosus',
      'vertebrobasilar-cerebellum',
      'arteri-cerebri',
    ])
  })
})

describe('progres', () => {
  const fake = () => {
    const m = new Map<string, string>()
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    }
  }
  it('simpan, muat, dan reset', () => {
    const s = fake()
    const p = { ...awal(), bagian: 'circulus-arteriosus', langkah: 2, selesai: ['a:0'], kuis: [1, null, null, null, null, null, null, null, null, null] }
    simpan(p, s)
    expect(muat(s)).toEqual(p)
    reset(s)
    expect(muat(s)).toEqual(awal())
  })
  it('tahan data rusak dan penyimpanan yang gagal', () => {
    const rusak = { getItem: () => '{bukan json', setItem: () => {}, removeItem: () => {} }
    expect(muat(rusak)).toEqual(awal())
    const gagal = { setItem: () => { throw new Error('penuh') } }
    expect(() => simpan(awal(), gagal)).not.toThrow()
    expect(muat(null)).toEqual(awal())
  })
})
