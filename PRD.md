# PRD Web Pengajaran Interaktif

Nov 29, 2026 · @mey

> Salinan teks dari `PRD Web Pengajaran Interaktif.pdf` (6 halaman). Dua catatan di bagian "Keputusan pemateri/pemilik" ditambahkan setelah tinjauan 29 Nov 2026.

## Ringkasan produk
Produk ini adalah web pelajaran interaktif Vaskularisasi Aa. Systema Nervosum Centrale (pemateri: Christine Neidy Siwy). Urutan dan gaya visualnya mengikuti PDF 60 halaman, ditambah latihan yang bisa diklik, 10 soal kuis bernilai, dan penghitung akses.

## Tujuan
- Mahasiswa aktif menjawab dan mencoba, bukan hanya membaca slide.
- Mahasiswa langsung mendapat umpan balik atas jawabannya.
- Dosen bisa menambah atau mengubah materi tanpa mengubah kode tampilan.

## Pengguna (asumsi)
- Mahasiswa: belajar lewat HP atau laptop, tanpa membuat akun.
- Dosen: menampilkan materi lewat proyektor.

Di luar cakupan versi 1: login, database selain untuk penghitung akses, rekap nilai kelas, dan pembayaran.

## Materi sumber
Sumber tunggal adalah vaskularisasi_arteri.pdf (60 halaman, rasio 16:9), disimpan sebagai `materi/sumber.pdf`. Web mengikuti urutan berikut.

| Bagian | Halaman PDF | Bentuk di web |
|---|---|---|
| Judul dan sasaran pembelajaran | 1–2 | Sampul dan 6 sasaran |
| Pendahuluan | 3 | Slide materi |
| Gambaran umum sistem arteri | 4–5 | Slide dengan gambar bisa diperbesar |
| A. carotis interna, ACA, MCA, PCA | 6–14 | Slide materi; mencocokkan dari tabel halaman 13 |
| Circulus arteriosus cerebri | 15–18 | Slide; latihan 13 label |
| Vertebrobasilar dan cerebellum | 19–24 | Slide; latihan 3 label |
| Truncus encephali | 25–29 | Slide; mencocokkan; latihan 5 label; video |
| Medulla spinalis | 30–35 | Slide; video; latihan 4 label |
| Terminologi anatomi | 36 | Galeri istilah berlabel |
| Kuis | 37–57 | 10 soal dengan pembahasan |
| Evaluasi dan penutup | 58–60 | Interpretasi skor dan terima kasih |

Aturan konversi:
- Salin teks apa adanya dan pertahankan istilah Latin. Jangan menambah fakta baru.
- Ekstrak gambar dari PDF dan pertahankan keterangan sumber yang tampak pada gambar.
- Video halaman 29: Neuroscientifically Challenged. Video halaman 33: AnatomyZone. Sertakan sitasi seperti di PDF.

## Koreksi yang perlu disetujui pemateri
Kunci jawaban soal 2 harus diperiksa sebelum web dipakai mahasiswa. Claude Code tidak boleh mengubah materi di bawah ini tanpa persetujuan.

| Halaman PDF | Temuan | Usulan |
|---|---|---|
| 41 | Kunci soal 2 tertulis c, padahal penjelasannya mendukung b | Ganti kunci ke b |
| 40 | Opsi d terpotong di tepi bawah | Pemateri melengkapi teks opsi |
| 11 | Slide PCA berjudul daftar "Wilayah vaskularisasi dari MCA" | Ganti MCA menjadi PCA |
| 30 | Butir "dua pertiga anterior" pada ASA tertulis dua kali | Hapus satu |
| 7 | Tertulis "oklus" | "oklusi" |
| 15 | Tertulis "rterletak" | "terletak" |
| 4, 5, 25, 26, 32 | Judul atau teks bertumpuk atau terpotong pada hasil render PDF | Tata ulang teks di web |
| 17–35 | Gambar latihan kecil (lebar sekitar 390–760 px), bisa buram di proyektor | Minta berkas gambar asli |

## Alur belajar dan fitur
Alur utama mahasiswa:
1. Membuka sampul, membaca sasaran, lalu memilih bagian dari daftar isi.
2. Mempelajari slide sesuai urutan PDF.
3. Mengerjakan latihan identifikasi anatomi di akhir bagian.
4. Mengerjakan 10 soal kuis.
5. Melihat skor, interpretasi, dan bagian yang perlu diulang.

| Fitur | Perilaku | Prioritas |
|---|---|---|
| Pemutar slide | Tombol, geser, dan keyboard; nomor slide; daftar isi | Wajib |
| Latihan identifikasi | Ketuk titik, pilih nama dari daftar acak, cek, ulangi, atau lihat jawaban | Wajib |
| Kuis | Satu soal per layar; jawaban dikunci; penjelasan langsung muncul; soal 7–10 bergambar | Wajib |
| Skor | 10 poin per soal; interpretasi sesuai halaman 59 | Wajib |
| Mencocokkan | ACA, MCA, PCA dengan wilayah dan gejala; truncus dengan arteri | Wajib |
| Video | Tertanam di slide, dengan tautan cadangan | Wajib |
| Progres | Tersimpan di browser; bisa direset | Wajib |
| Penghitung akses | Jumlah kunjungan tampil di web | Wajib |
| Mode presentasi | Layar penuh; jawaban tersembunyi sampai dibuka | Sebaiknya |

Interpretasi skor: 90–100 mempertahankan dan memperdalam; 80–89 mengulang bagian yang kurang; 70–79 memperkuat terminologi dan wilayah vaskularisasi; di bawah 70 mempelajari ulang materi dan latihan.

## Penghitung akses
- Setiap halaman menampilkan "Diakses N kali" di bagian bawah. Halaman `/statistik` menampilkan total, hari ini, dan grafik 30 hari terakhir. Asumsinya, angka ini boleh dilihat semua pengunjung.
- Satu kunjungan dihitung sekali per sesi tab browser. Muat ulang tidak menambah angka; tab baru dihitung lagi.
- Angka ini menunjukkan jumlah kunjungan, bukan jumlah orang.
- `POST /api/kunjungan` menambah hitungan; `GET /api/statistik` hanya membaca.
- Data disimpan di Cloudflare D1: tabel `kunjungan(tanggal TEXT PRIMARY KEY, jumlah INTEGER)`. Penambahan memakai satu perintah SQL upsert.
- Tanggal mengikuti zona waktu Asia/Makassar.
- Tidak menyimpan alamat IP atau data pribadi.
- Jika API gagal, penghitung disembunyikan dan materi tetap berjalan.
- Angka bersifat perkiraan karena permintaan otomatis yang disengaja masih bisa menambahnya.

## Desain dan teknis
### Desain mengikuti materi
- Warna utama merah tua `#8D1C1C`, merah muda `#FFD3CC`, latar putih.
- Judul memakai Bakbak One. Isi memakai Lato sebagai pengganti Gill Sans, kecuali tersedia lisensi web Gill Sans.
- Buat ulang ornamen chevron, kisi tanda plus, dan segitiga sudut.
- Laptop dan proyektor memakai slide 16:9. HP memakai susunan vertikal tanpa mengecilkan teks.
- Teks isi minimal 16 px, tombol minimal 44 px, kontras WCAG AA.
- Benar atau salah ditandai ikon dan teks, bukan warna saja.

### Teknis
- React, TypeScript, Vite, dan Tailwind CSS.
- Materi berada di `src/content/*.json` dan divalidasi dengan Zod.
- Progres belajar disimpan di `localStorage`.
- Hosting di Cloudflare Workers (aset statis) dengan D1 untuk penghitung.
- Pengujian memakai Vitest.
- Permintaan aset statis gratis dan tidak dibatasi. Pada paket gratis, kueri D1 gagal jika batas harian terlampaui hingga reset pukul 00.00 UTC (08.00 WITA).

### Contoh struktur data
```json
{
  "id": "circulus-arteriosus",
  "judul": "Circulus Arteriosus Cerebri",
  "langkah": [
    { "tipe": "slide", "halaman": 15, "isi": "...", "gambar": [] },
    { "tipe": "identifikasi", "halamanSoal": 17, "halamanJawaban": 18,
      "gambar": "/img/h17.png",
      "titik": [{ "nomor": 1, "x": 0.5, "y": 0.1, "jawaban": "A. communicans anterior" }] }
  ]
}
```
Nilai x dan y pada contoh hanya ilustrasi; posisi sebenarnya ditentukan dari gambar.

## Tahapan dan kriteria selesai
1. Baca PDF, ekstrak gambar, laporkan daftar slide dan koreksi, lalu tunggu persetujuan.
2. Siapkan proyek, skema data, tema, dan satu bagian contoh.
3. Bangun pemutar slide, latihan identifikasi, mencocokkan, kuis, dan progres.
4. Konversi seluruh materi.
5. Bangun penghitung akses dan halaman statistik.
6. Tambahkan mode presentasi, uji, lalu unggah.

### Kriteria selesai
- Isi halaman 1–60 terwakili.
- 25 label latihan (13, 3, 5, 4) cocok dengan halaman jawaban.
- 10 soal kuis memakai kunci yang sudah disetujui pemateri.
- Interpretasi skor benar pada 90, 80, 70, dan 60.
- Sesi baru menambah hitungan tepat 1; muat ulang tidak menambah.
- Kunjungan bersamaan terhitung semua pada pengujian lokal.
- Materi tetap berjalan saat API penghitung dimatikan.
- Bisa dipakai dengan sentuhan, mouse, dan keyboard tanpa gulir horizontal pada lebar 360 px.
- `npm run build` dan `npm test` berhasil.
- README menjelaskan cara mengubah materi dan mengunggah web.

## Prompt untuk Claude Code
Baca PRD.md dan seluruh 60 halaman materi/sumber.pdf, termasuk tampilannya. Sebelum menulis kode, tampilkan daftar slide, daftar gambar yang berhasil diekstrak, jawaban 25 label latihan, kunci 10 soal kuis, dan semua koreksi di PRD. Tanyakan keputusan saya untuk tiap koreksi, lalu tunggu persetujuan. Setelah disetujui, kerjakan sesuai tahapan di PRD, satu tahap setiap kali. Uji penghitung akses secara lokal dengan Wrangler dan D1. Di akhir tiap tahap, jalankan build dan test, lalu laporkan hasilnya. Sebelum deploy, minta saya login ke Cloudflare dan konfirmasi. Jangan menambah atau mengubah materi tanpa persetujuan saya.

## Keputusan pemilik (29 Nov 2026)
- Hal. 11 MCA→PCA, hal. 30 hapus butir ganda, hal. 7 "oklusi", hal. 15 "terletak": disetujui.
- Hal. 40 opsi d soal 2: menunggu teks lengkap dari pemateri.
- Hal. 4, 5, 25, 26, 32: tata ulang tata letak tanpa mengubah isi teks.
- Gambar latihan dipakai apa adanya dulu; hal. 23, 24, 27, 28, 34, 35 dicatat butuh berkas asli.
- Kunci soal 2: **diganti ke b** (disetujui pemilik 29 Nov 2026), sesuai pembahasan halaman 41. Teks pembahasan tidak diubah.
- Berkas tambahan: `materi/sumber.pptx` (isi dan resolusi gambar identik dengan PDF).
- Tema warna diubah oleh pemilik (30 Nov 2026) mengikuti Style Guide biru: Blue #1153ED, Dark Blue #03369D, Light Blue #DFE9FF, Light #F2F4F7, Gray Light #DBE1E8, Gray #767A8C, Gray Dark #4B5666, Dark #131415. Menggantikan merah tua #8D1C1C dan merah muda #FFD3CC. Font tidak berubah.
- Hosting diubah oleh pemilik: **Vercel** (bukan Cloudflare). Penghitung akses memakai Vercel Functions dan Upstash Redis, menggantikan Workers dan D1. Ini menggantikan bagian "Penghitung akses" dan "Teknis" di atas yang menyebut Cloudflare, D1, tabel SQL, dan upsert; penambahan kini memakai `HINCRBY` (atomik) pada hash `kunjungan:harian`.
