export interface Progres {
  bagian: string
  langkah: number
  selesai: string[]
  kuis: (number | null)[]
}

const KUNCI = 'vaskularisasi-progres-v1'

export const awal = (): Progres => ({ bagian: '', langkah: 0, selesai: [], kuis: Array(10).fill(null) })

export function muat(simpan: Pick<Storage, 'getItem'> | null = peramban()): Progres {
  try {
    const raw = simpan?.getItem(KUNCI)
    if (!raw) return awal()
    const p = JSON.parse(raw) as Partial<Progres>
    const kuis = Array.isArray(p.kuis) && p.kuis.length === 10 ? p.kuis.map((v) => (typeof v === 'number' ? v : null)) : awal().kuis
    return {
      bagian: typeof p.bagian === 'string' ? p.bagian : '',
      langkah: Number.isInteger(p.langkah) && (p.langkah as number) >= 0 ? (p.langkah as number) : 0,
      selesai: Array.isArray(p.selesai) ? p.selesai.filter((x) => typeof x === 'string') : [],
      kuis,
    }
  } catch {
    return awal()
  }
}

export function simpan(p: Progres, tempat: Pick<Storage, 'setItem'> | null = peramban()) {
  try {
    tempat?.setItem(KUNCI, JSON.stringify(p))
  } catch {
    /* penyimpanan penuh atau diblokir: progres tidak tersimpan, materi tetap jalan */
  }
}

export function reset(tempat: Pick<Storage, 'removeItem'> | null = peramban()) {
  try {
    tempat?.removeItem(KUNCI)
  } catch {
    /* abaikan */
  }
}

function peramban(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}
