import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SlideView } from './components/SlideView'
import { Latihan } from './components/Latihan'
import { Cocokkan } from './components/Cocokkan'
import { KuisView } from './components/KuisView'
import { VideoView } from './components/VideoView'
import { Penghitung } from './components/Penghitung'
import { AWALAN_TUTORIAL } from './components/Tutorial'
import { daftarBagian, kuis } from './lib/materi'
import { muat, reset, simpan, type Progres } from './lib/progres'

const W = 1280
const H = 720

interface Item {
  bagian: number
  langkah: number
}

const urutan: Item[] = daftarBagian.flatMap((b, bi) => b.langkah.map((_, li): Item => ({ bagian: bi, langkah: li })))

function posisiAwal(p: Progres): number {
  const bi = daftarBagian.findIndex((b) => b.id === p.bagian)
  if (bi < 0) return 0
  const idx = urutan.findIndex((u) => u.bagian === bi && u.langkah === p.langkah)
  return idx < 0 ? 0 : idx
}

export default function App() {
  const [progres, setProgres] = useState<Progres>(() => muat())
  const [pos, setPos] = useState(() => posisiAwal(progres))
  const [skala, setSkala] = useState(1)
  const [lebar, setLebar] = useState(true)
  const [penuh, setPenuh] = useState(false)
  const [menu, setMenu] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const total = urutan.length
  const item = urutan[pos]
  const bagian = daftarBagian[item.bagian]
  const langkah = bagian.langkah[item.langkah]

  const ke = useCallback((n: number) => setPos(Math.max(0, Math.min(n, total - 1))), [total])
  const layarPenuh = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void root.current?.requestFullscreen()
  }, [])

  // Simpan progres setiap pindah langkah.
  useEffect(() => {
    setProgres((p) => {
      const baru: Progres = {
        ...p,
        bagian: bagian.id,
        langkah: item.langkah,
        selesai: [...new Set([...p.selesai, `${bagian.id}:${item.langkah}`])],
      }
      simpan(baru)
      return baru
    })
  }, [item, bagian.id])

  // Skala slide mengikuti ruang yang tersisa di atas bilah navigasi dan penghitung.
  useEffect(() => {
    const el = area.current
    if (!el) return
    const hitung = () => {
      // HP, termasuk posisi mendatar, memakai susunan vertikal agar teks tidak mengecil.
      setLebar(el.clientWidth >= 768 && el.clientHeight >= 420)
      setSkala(Math.min(el.clientWidth / W, el.clientHeight / H))
    }
    hitung()
    const pengamat = new ResizeObserver(hitung)
    pengamat.observe(el)
    const fs = () => setPenuh(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', fs)
    return () => {
      pengamat.disconnect()
      document.removeEventListener('fullscreenchange', fs)
    }
  }, [])

  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'SELECT' || tag === 'INPUT') return
      // Di kuis, panah dipakai untuk pindah soal (ditangani KuisView).
      if (langkah.tipe === 'kuis') {
        if (e.key === 'f' || e.key === 'F') layarPenuh()
        return
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') ke(pos + 1)
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') ke(pos - 1)
      else if (e.key === 'f' || e.key === 'F') layarPenuh()
    }
    window.addEventListener('keydown', tombol)
    return () => window.removeEventListener('keydown', tombol)
  }, [ke, pos, layarPenuh, langkah.tipe])

  const keBagian = useCallback(
    (id: string) => {
      const idx = urutan.findIndex((u) => daftarBagian[u.bagian].id === id)
      if (idx >= 0) ke(idx)
      setMenu(false)
    },
    [ke],
  )

  const setJawabanKuis = useCallback((j: (number | null)[]) => {
    setProgres((p) => {
      const baru = { ...p, kuis: j }
      simpan(baru)
      return baru
    })
  }, [])

  const hapusProgres = () => {
    reset()
    try {
      for (const j of ['identifikasi', 'mencocokkan', 'kuis']) localStorage.removeItem(AWALAN_TUTORIAL + j)
    } catch {
      /* abaikan */
    }
    window.location.reload()
  }

  const isi = useMemo(() => {
    const k = `${item.bagian}-${item.langkah}`
    switch (langkah.tipe) {
      case 'identifikasi':
        return <Latihan key={k} langkah={langkah} />
      case 'mencocokkan':
        return <Cocokkan key={k} langkah={langkah} />
      case 'video':
        return <VideoView key={k} langkah={langkah} />
      case 'kuis':
        return <KuisView key={k} kuis={kuis} jawaban={progres.kuis} setJawaban={setJawabanKuis} keBagian={keBagian} />
      default:
        return null
    }
  }, [item, langkah, progres.kuis, setJawabanKuis, keBagian])

  const btn = 'min-h-11 min-w-11 rounded bg-utama px-3 text-white disabled:opacity-50 sm:px-4'
  const bisaLayarPenuh = typeof document !== 'undefined' && !!document.fullscreenEnabled
  /** Di layar sempit tombol memakai simbol; nama lengkap tetap dibaca pembaca layar. */
  const label = (simbol: string, teks: string) => (
    <>
      <span aria-hidden className="text-xl leading-none sm:hidden">
        {simbol}
      </span>
      <span className="sr-only sm:not-sr-only">{teks}</span>
    </>
  )

  // Geser ke samping untuk pindah slide (HP). Latihan dan kuis tidak ikut agar seretan tidak memindahkan halaman.
  const sentuh = useRef<{ x: number; y: number } | null>(null)
  const geser = langkah.tipe === 'slide' || langkah.tipe === 'video'

  return (
    <div ref={root} className="relative flex h-dvh w-screen flex-col bg-latar">
      <div className="relative min-h-0 flex-1">
      <div
        ref={area}
        className="h-full overflow-auto"
        onTouchStart={(e) => {
          sentuh.current = geser && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
        }}
        onTouchEnd={(e) => {
          const awal = sentuh.current
          sentuh.current = null
          if (!awal || (window.visualViewport?.scale ?? 1) > 1.05) return
          const dx = e.changedTouches[0].clientX - awal.x
          const dy = e.changedTouches[0].clientY - awal.y
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) ke(pos + (dx < 0 ? 1 : -1))
        }}
      >
        {langkah.tipe === 'slide' ? (
          lebar ? (
            <div className="flex h-full items-center justify-center">
              <div style={{ width: W * skala, height: H * skala }} className="shadow">
                <div style={{ width: W, height: H, transform: `scale(${skala})`, transformOrigin: 'top left' }}>
                  <SlideView langkah={langkah} />
                </div>
              </div>
            </div>
          ) : (
            <SlideView langkah={langkah} alir />
          )
        ) : (
          isi
        )}
      </div>

      {menu && (
        <aside className="absolute inset-x-0 bottom-0 z-20 max-h-full overflow-auto border-t-4 border-utama bg-white p-4 shadow-lg" aria-label="Daftar isi">
          <ul className="space-y-2">
            {daftarBagian.map((b) => (
              <li key={b.id}>
                <button
                  className={`min-h-11 w-full rounded border-2 border-utama px-3 text-left ${b.id === bagian.id ? 'bg-lembut font-bold' : ''}`}
                  aria-current={b.id === bagian.id}
                  onClick={() => keBagian(b.id)}
                >
                  {b.judul}
                </button>
              </li>
            ))}
            <li>
              <button className="min-h-11 w-full rounded px-3 text-left underline" onClick={hapusProgres}>
                Reset progres
              </button>
            </li>
          </ul>
        </aside>
      )}
      </div>

      <nav className="flex items-center justify-center gap-1.5 border-t border-lembut px-2 py-2 sm:flex-wrap sm:gap-2" aria-label="Navigasi">
        <button className={btn} aria-expanded={menu} onClick={() => setMenu(!menu)}>
          {label('☰', 'Daftar isi')}
        </button>
        <button className={btn} disabled={pos === 0} onClick={() => ke(pos - 1)}>
          {label('‹', 'Sebelumnya')}
        </button>
        <span aria-live="polite" className="whitespace-nowrap px-1">
          <span className="sr-only">{bagian.judul}: </span>
          {pos + 1} / {total}
        </span>
        <button className={btn} disabled={pos === total - 1} onClick={() => ke(pos + 1)}>
          {label('›', 'Berikutnya')}
        </button>
        {bisaLayarPenuh && (
          <button className={btn} onClick={layarPenuh} aria-pressed={penuh}>
            {label('⛶', penuh ? 'Keluar layar penuh' : 'Layar penuh (F)')}
          </button>
        )}
      </nav>
      <Penghitung />
    </div>
  )
}
