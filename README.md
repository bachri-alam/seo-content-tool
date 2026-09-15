# SEO Content Intelligence

Tool riset SEO sekaligus generator konten. Alurnya:

**keyword → SERP → scrape 10 kompetitor → klasifikasi tipe konten → skor kecocokan → keputusan kamu → brief → outline → draft → konten final.**

Setiap orang membuat akun sendiri dan memasang API key-nya sendiri. Riset satu akun tidak pernah terlihat oleh akun lain. Antarmukanya tersedia dalam bahasa Inggris dan Indonesia.

---

## Yang membuat tool ini berbeda

**Skor kecocokan dihitung, bukan dikarang AI.** Sepuluh hasil teratas Google diberi bobot menurut peringkatnya (20, 17.5, 15, 12.5, 10, 7.5, 6.25, 5, 3.75, 2.5). Peringkat yang tipe kontennya cocok dengan rencana kamu menambah bobotnya, yang tidak cocok mengurangi. Hasilnya berkisar -100 sampai +100. Rumus ini dikunci oleh tes dan tidak boleh diubah.

**Ada gerbang keputusan.** Riset selalu berhenti setelah skor keluar dan menunggu kamu menekan lanjut. Tool ini tidak pernah menulis konten diam-diam atas nama kamu.

**Kamu memilih sedalam apa hasilnya.** Brief saja, brief plus outline, sampai draft, atau lengkap dengan pemeriksaan SEO dan pemolesan akhir. Pekerjaan yang sudah selesai di tingkat dangkal bisa dilanjutkan ke tingkat berikutnya tanpa mengulang riset.

**Semua hasil bisa kamu sunting.** Brief, outline, draft dan konten final punya editor sendiri. Outline yang kamu perbaiki sendiri itulah yang dipakai saat menulis draft.

---

## Menjalankan di komputer sendiri

Butuh Node 22. Di folder ini cukup ketik `nvm use`, versinya sudah dicatat di `.nvmrc`.

```bash
npm install
npm run dev
```

Buka http://localhost:3000, buat akun, lalu isi dua API key di halaman Settings.

Tanpa `DATABASE_URL`, aplikasi menjalankan Postgres bawaan yang tersimpan di folder `data/`, jadi tidak ada yang perlu dipasang lebih dulu. Folder itu diabaikan git karena berisi akun dan API key.

Satu hal yang harus disetel: `APP_SECRET`, yaitu teks acak panjang yang dipakai mengenkripsi API key semua pengguna. Buat file `.env.local` berisi:

```
APP_SECRET=tempel_teks_acak_panjang_di_sini
```

File itu diabaikan git dan tidak pernah ikut terkirim.

---

## Dua API key yang dibutuhkan tiap pengguna

| Untuk apa | Dari mana | Biaya |
| --- | --- | --- |
| Membaca hasil Google | serper.dev | Gratis 2.500 pencarian |
| Menganalisis dan menulis | build.nvidia.com | Gratis dengan batas kecepatan |

Google tidak bisa dibaca langsung oleh program, karena itu perantara seperti Serper diperlukan. Halaman **Tutorial** di dalam aplikasi menjelaskan cara mengambil kedua kunci itu langkah demi langkah.

Dua catatan dari pemakaian nyata: model `moonshotai/kimi-k3` menulis lebih bagus tetapi sering antre karena dibatasi, sedangkan `nvidia/nemotron-3-super-120b-a12b` menjawab dalam hitungan detik. Bahasa Indonesia dari model gratis masih punya salah kata di sana-sini, jadi hasilnya wajib dibaca sebelum diterbitkan.

---

## Memasang online

Butuh server yang menyala terus, bukan serverless. Satu pekerjaan riset berjalan 15 sampai 40 menit dan diteruskan di dalam server setelah permintaan web dijawab, sedangkan platform serverless menghentikan prosesnya jauh sebelum itu selesai. Railway cocok untuk ini.

Yang harus disetel di sana:

- **`DATABASE_URL`** dari Postgres yang ditambahkan di proyek yang sama. Tanpa ini aplikasi menolak menyala, karena database bawaan akan terhapus setiap kali versi baru dipasang.
- **`APP_SECRET`**, teks acak panjang.
- **Jumlah salinan server: 1.** Pembatas percobaan login dan detak jantung pekerjaan sama-sama hidup di dalam proses, jadi dua salinan akan saling merusak.
- **`MOCK_AI` tidak boleh ada.** Kalau ada, aplikasi menjawab dengan teks contoh, bukan hasil sungguhan.

---

## Perintah

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Menjalankan di komputer sendiri |
| `npm test` | Menjalankan seluruh tes |
| `npm run lint` | Memeriksa gaya penulisan kode |
| `npx tsc --noEmit` | Memeriksa tipe |
| `MOCK_AI=1 npm run dev` | Menjalankan tanpa memanggil AI sungguhan, untuk mengerjakan tampilan |

---

## Keamanan

API key disimpan terenkripsi dengan AES-256-GCM dan diikat pada pemiliknya, sehingga baris milik satu akun tidak bisa dipakai akun lain meski isinya disalin. Kata sandi disimpan sebagai hasil scrypt. Sesi disimpan sebagai sidik jarinya, bukan nilainya. Kepemilikan pekerjaan diperiksa di dalam query database, jadi membuka riset milik orang lain dan membuka riset yang tidak ada sama-sama menjawab "tidak ditemukan".

Tidak ada API key yang pernah masuk ke kode atau ke browser.
