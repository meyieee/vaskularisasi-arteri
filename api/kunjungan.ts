import { tambahKunjungan } from '../server/penghitung.js'

// Hanya POST yang diekspor; metode lain ditolak otomatis oleh Vercel.
export function POST(_permintaan: Request) {
  return tambahKunjungan()
}
