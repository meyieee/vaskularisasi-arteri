import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { daftarBagian, urutan } from './materi'
import type { Langkah } from './schema'

const halamanLangkah = (l: Langkah): number[] => {
  switch (l.tipe) {
    case 'slide':
    case 'mencocokkan':
    case 'video':
      return [l.halaman]
    case 'identifikasi':
      return [l.halamanSoal]
    case 'kuis':
      return Array.from({ length: l.halamanAkhir - l.halamanMulai + 1 }, (_, i) => l.halamanMulai + i)
  }
}

const datar = daftarBagian.flatMap((b) => b.langkah)
const urut = datar.flatMap(halamanLangkah)

describe('konversi materi 60 halaman', () => {
  it('bagian berurutan sesuai PRD', () => {
    expect(daftarBagian.map((b) => b.id)).toEqual(urutan)
  })
  it('halaman 1-60 terwakili semuanya', () => {
    const ada = new Set(urut)
    const hilang = Array.from({ length: 60 }, (_, i) => i + 1).filter((h) => !ada.has(h))
    expect(hilang).toEqual([])
  })
  it('urutan halaman tidak pernah mundur', () => {
    for (let i = 1; i < urut.length; i++) expect(urut[i], `langkah ke-${i}`).toBeGreaterThanOrEqual(urut[i - 1])
  })
  it('tidak ada slide yang ganda', () => {
    const slide = datar.filter((l) => l.tipe === 'slide').map((l) => (l.tipe === 'slide' ? l.halaman : 0))
    expect(new Set(slide).size).toBe(slide.length)
  })
  it('setiap latihan diikuti slide jawabannya', () => {
    const pasangan = datar.flatMap((l, i) => {
      if (l.tipe !== 'identifikasi') return []
      const b = datar[i + 1]
      return [[l.halamanSoal, b?.tipe === 'slide' ? b.halaman : 0, b?.tipe === 'slide' ? b.gambar[0]?.src : '']]
    })
    expect(pasangan).toEqual([
      [17, 18, '/img/h18.png'],
      [23, 24, '/img/h24.png'],
      [27, 28, '/img/h28.png'],
      [34, 35, '/img/h35.png'],
    ])
  })
  it('semua berkas gambar ada', () => {
    const src: string[] = []
    for (const l of datar) {
      if (l.tipe === 'slide') src.push(...l.gambar.map((g) => g.src))
      if (l.tipe === 'identifikasi') src.push(l.gambar)
      if (l.tipe === 'video' && l.poster) src.push(l.poster)
    }
    const tak = src.filter((s) => !existsSync(new URL(`../../public${s}`, import.meta.url)))
    expect(tak).toEqual([])
  })
  it('video hal. 29 dan 33 dengan sitasi PDF', () => {
    const v = datar.filter((l) => l.tipe === 'video')
    expect(v.map((x) => (x.tipe === 'video' ? [x.halaman, x.youtubeId] : []))).toEqual([
      [29, 'uMMMqkVZAhk'],
      [33, 'lEoinU_M-_Q'],
    ])
    expect(v[0].tipe === 'video' && v[0].sitasi).toContain('Neuroscientifically Challenged')
    expect(v[1].tipe === 'video' && v[1].sitasi).toContain('AnatomyZone')
  })
  it('koreksi yang disetujui terpasang di slide', () => {
    const teks = JSON.stringify(daftarBagian)
    expect(teks).not.toContain('oklus ACA')
    expect(teks).toContain('oklusi ACA')
    expect(teks).not.toContain('rterletak')
    expect(teks).not.toContain('Wilayah vaskularisasi dari MCA:**')
    expect((teks.match(/Wilayah vaskularisasi dari PCA:/g) ?? []).length).toBe(1)
    expect((teks.match(/Menyuplai sekitar dua pertiga anterior medulla spinalis/g) ?? []).length).toBe(1)
  })
})
