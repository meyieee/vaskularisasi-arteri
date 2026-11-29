import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

/** Tujuan lepas: nomor titik, bank (kembalikan), atau tidak ada. */
export type Tujuan = number | 'bank' | null

export interface Seretan {
  id: number
  teks: string
  x: number
  y: number
  tujuan: Tujuan
}

const AMBANG = 8 // px sebelum ketukan dianggap seretan
const JARAK_TANGKAP = 36 // px dari tepi titik

/** Cari tujuan di bawah penunjuk; bila meleset sedikit, ambil titik terdekat. */
export function cariTujuan(x: number, y: number): Tujuan {
  const di = document.elementFromPoint(x, y)
  const kena = di?.closest<HTMLElement>('[data-slot]')
  if (kena) return Number(kena.dataset.slot)
  if (di?.closest('[data-bank]')) return 'bank'
  if (!di?.closest('[data-gambar]')) return null
  let dekat: { n: number; j: number } | null = null
  for (const el of document.querySelectorAll<HTMLElement>('[data-slot]')) {
    const r = el.getBoundingClientRect()
    const j = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom))
    if (j <= JARAK_TANGKAP && (!dekat || j < dekat.j)) dekat = { n: Number(el.dataset.slot), j }
  }
  return dekat?.n ?? null
}

/** Geser wadah gambar yang diperbesar saat seretan mendekati tepinya. */
function gulirOtomatis(x: number, y: number) {
  const wadah = document.querySelector<HTMLElement>('[data-gulir]')
  if (!wadah) return
  const r = wadah.getBoundingClientRect()
  if (x < r.left || x > r.right || y < r.top || y > r.bottom) return
  const tepi = 40
  wadah.scrollBy(x < r.left + tepi ? -14 : x > r.right - tepi ? 14 : 0, y < r.top + tepi ? -14 : y > r.bottom - tepi ? 14 : 0)
}

/**
 * Seret-dan-lepas berbasis Pointer Events, jadi bekerja dengan sentuhan, mouse, dan pena.
 * Ketukan biasa tetap menjadi klik.
 */
export function useSeret(onLepas: (id: number, tujuan: Tujuan) => void) {
  const [seretan, setSeretan] = useState<Seretan | null>(null)
  const baruMenyeret = useRef(false)
  const bersihkan = useRef<() => void>(() => {})
  const lepasRef = useRef(onLepas)
  lepasRef.current = onLepas

  useEffect(() => () => bersihkan.current(), [])

  const mulai = useCallback((e: ReactPointerEvent, id: number, teks: string) => {
    if (e.button !== 0) return
    bersihkan.current()
    const awal = { x: e.clientX, y: e.clientY, p: e.pointerId }
    let aktif = false

    const gerak = (ev: PointerEvent) => {
      if (ev.pointerId !== awal.p) return
      if (!aktif && Math.hypot(ev.clientX - awal.x, ev.clientY - awal.y) < AMBANG) return
      aktif = true
      ev.preventDefault()
      gulirOtomatis(ev.clientX, ev.clientY)
      setSeretan({ id, teks, x: ev.clientX, y: ev.clientY, tujuan: cariTujuan(ev.clientX, ev.clientY) })
    }
    const selesai = (ev: PointerEvent) => {
      if (ev.pointerId !== awal.p) return
      const batal = ev.type === 'pointercancel'
      bersihkan.current()
      if (!aktif) return
      // Abaikan klik yang menyusul seretan.
      baruMenyeret.current = true
      setTimeout(() => (baruMenyeret.current = false), 0)
      if (!batal) lepasRef.current(id, cariTujuan(ev.clientX, ev.clientY))
    }
    bersihkan.current = () => {
      window.removeEventListener('pointermove', gerak)
      window.removeEventListener('pointerup', selesai)
      window.removeEventListener('pointercancel', selesai)
      setSeretan(null)
    }
    window.addEventListener('pointermove', gerak, { passive: false })
    window.addEventListener('pointerup', selesai)
    window.addEventListener('pointercancel', selesai)
  }, [])

  const klik = useCallback((aksi: () => void) => () => {
    if (!baruMenyeret.current) aksi()
  }, [])

  return { seretan, mulai, klik }
}
