const format = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Makassar',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Tanggal YYYY-MM-DD menurut zona waktu Asia/Makassar (WITA). */
export const tanggalMakassar = (waktu: Date): string => format.format(waktu)

/** `jumlah` tanggal berurutan yang berakhir pada hari ini (WITA), dari yang terlama. */
export function rentangHari(waktu: Date, jumlah: number): string[] {
  // WITA tidak memakai waktu musim panas, jadi satu hari selalu 24 jam.
  return Array.from({ length: jumlah }, (_, i) => tanggalMakassar(new Date(waktu.getTime() - (jumlah - 1 - i) * 86_400_000)))
}
