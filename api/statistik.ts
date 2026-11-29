import { bacaStatistik } from '../server/penghitung.js'

export function GET(_permintaan: Request) {
  return bacaStatistik()
}
