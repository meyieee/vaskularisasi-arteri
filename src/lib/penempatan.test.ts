import { describe, expect, it } from 'vitest'
import { acak, lepas, nomorKeping, taruh } from './penempatan'

describe('penempatan seret-dan-lepas', () => {
  it('dari bank ke titik kosong', () => {
    expect(taruh({}, 3, 1)).toEqual({ 1: 3 })
  })
  it('dari bank ke titik terisi: isi lama kembali ke bank', () => {
    const p = taruh({ 1: 3 }, 4, 1)
    expect(p).toEqual({ 1: 4 })
    expect(nomorKeping(p, 3)).toBeUndefined()
  })
  it('pindah antar titik dan bertukar', () => {
    expect(taruh({ 1: 3 }, 3, 2)).toEqual({ 2: 3 })
    expect(taruh({ 1: 3, 2: 4 }, 3, 2)).toEqual({ 1: 4, 2: 3 })
  })
  it('satu keping tidak pernah berada di dua titik', () => {
    let p = {}
    for (const [id, n] of [[1, 1], [2, 2], [1, 2], [2, 3], [1, 3]]) p = taruh(p, id, n)
    const nilai = Object.values(p)
    expect(new Set(nilai).size).toBe(nilai.length)
  })
  it('titik terkunci tidak berubah', () => {
    const kunci = (n: number) => n === 1
    const p = { 1: 3, 2: 4 }
    expect(taruh(p, 4, 1, kunci)).toBe(p)
    expect(taruh(p, 3, 2, kunci)).toBe(p)
    expect(lepas(p, 1, kunci)).toBe(p)
    expect(lepas(p, 2, kunci)).toEqual({ 1: 3 })
  })
  it('acak mempertahankan semua anggota termasuk nama ganda', () => {
    expect(acak(['a', 'a', 'b', 'c']).sort()).toEqual(['a', 'a', 'b', 'c'])
  })
})
