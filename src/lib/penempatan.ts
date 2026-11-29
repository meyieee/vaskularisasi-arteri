/** Logika seret-dan-lepas latihan identifikasi. Tiap keping nama dipakai satu kali. */

/** nomor titik -> id keping */
export type Penempatan = Record<number, number>

export const nomorKeping = (p: Penempatan, id: number): number | undefined =>
  Object.keys(p)
    .map(Number)
    .find((n) => p[n] === id)

/**
 * Menaruh keping `id` di titik `nomor`.
 * Dari titik lain: dipindah, dan isi titik tujuan bertukar ke tempat asal.
 * Dari bank: isi lama titik tujuan kembali ke bank.
 * Titik terkunci (sudah benar) tidak bisa diubah.
 */
export function taruh(p: Penempatan, id: number, nomor: number, terkunci: (n: number) => boolean = () => false): Penempatan {
  const asal = nomorKeping(p, id)
  if (asal === nomor || terkunci(nomor) || (asal !== undefined && terkunci(asal))) return p
  const baru = { ...p }
  const lama = baru[nomor]
  if (asal !== undefined) {
    if (lama === undefined) delete baru[asal]
    else baru[asal] = lama
  }
  baru[nomor] = id
  return baru
}

/** Mengembalikan isi titik ke bank. */
export function lepas(p: Penempatan, nomor: number, terkunci: (n: number) => boolean = () => false): Penempatan {
  if (p[nomor] === undefined || terkunci(nomor)) return p
  const baru = { ...p }
  delete baru[nomor]
  return baru
}

export function acak<T>(daftar: T[], r: () => number = Math.random): T[] {
  const a = [...daftar]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
