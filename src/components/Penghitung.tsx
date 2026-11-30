import { useEffect, useState } from 'react'
import { kunjunganHalaman } from '../lib/kunjungan'

/** "Diakses N kali" di bagian bawah halaman. Tidak tampil sama sekali bila API gagal. */
export function Penghitung({ tautan = true }: { tautan?: boolean }) {
  const [total, setTotal] = useState<number | null>(null)

  useEffect(() => {
    let aktif = true
    void kunjunganHalaman().then((n) => {
      if (aktif) setTotal(n)
    })
    return () => {
      aktif = false
    }
  }, [])

  if (total === null) return null
  const teks = `Diakses ${total.toLocaleString('id-ID')} kali`
  return (
    <footer className="flex justify-center border-t border-lembut bg-white px-2 text-base">
      {tautan ? (
        // Dibuka di tab yang sama agar melihat statistik tidak terhitung sebagai kunjungan baru.
        <a href="/statistik" className="flex min-h-11 items-center underline">
          {teks}
        </a>
      ) : (
        <p className="flex min-h-11 items-center">{teks}</p>
      )}
    </footer>
  )
}
