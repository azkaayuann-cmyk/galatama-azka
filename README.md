# GALATAMA AZKA

Website galatama live dengan:
- Klasemen 20 peserta dibagi 10 kiri dan 10 kanan.
- Podium juara 1, 2, 3.
- Input username Roblox dan display name terpisah.
- Pencarian profil Roblox publik dan avatar.
- Timer turnamen.
- Scanner OCR dari layar yang dibagikan browser.
- Overlay browser source di `/overlay` untuk OBS / TikTok Live Studio.

## Jalankan di laptop Windows
1. Install Node.js versi LTS (18 atau lebih baru).
2. Ekstrak folder project.
3. Buka folder `galatama-azka`, klik address bar File Explorer, ketik `cmd`, tekan Enter.
4. Jalankan:
   ```bash
   npm install
   npm start
   ```
5. Buka `http://localhost:3000`.

## Cara auto point
1. Buka website di Chrome/Edge.
2. Klik **Bagikan Layar**, pilih jendela Roblox (atau layar yang chat-nya terlihat), lalu Share.
3. Klik **Mulai Baca Chat**.
4. Pastikan chat Fish It terlihat dan ukuran teks cukup besar.
5. Tambahkan peserta dengan username akun dan display name yang benar.
6. Scanner mendeteksi baris dengan pola `nama obtained a ...`. Poin rarity bisa diubah di bagian Nilai Tangkapan. Untuk ikan yang nama chat-nya tidak menyebut kata Secret/Forgotten, isi daftar nama ikan Secret dan Forgotten (satu nama per baris) agar scanner tahu kategorinya. Pemeriksaan Forgotten didahulukan bila nama ada di kedua daftar.

PENTING: OCR hanya membaca teks yang terlihat di layar. Ini bukan koneksi langsung ke server Roblox. Chat yang tertutup, terlalu kecil, blur, atau tidak terbaca OCR bisa terlewat. Pastikan format chat cocok dan uji beberapa tangkapan dulu. Deteksi nama dicocokkan ke username atau display name yang didaftarkan. Hindari share seluruh desktop jika ada informasi pribadi yang terlihat.

## Overlay OBS / TikTok Live Studio
- URL overlay: `https://DOMAIN-ANDA/overlay`
- OBS: Sources → + → Browser → masukkan URL → atur lebar 1000 dan tinggi 700 (sesuaikan).
- TikTok Live Studio: tambah Browser/URL source (jika tersedia pada versi aplikasi) lalu tempel URL overlay.
- Overlay transparan di luar panel, menampilkan podium dan 20 peserta.

## Deploy ke Render
1. Buat akun GitHub, buat repository baru, upload seluruh isi folder project ini.
2. Buka Render, pilih New → Web Service, hubungkan repository.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Deploy, lalu buka URL `.onrender.com` yang diberikan.
6. Overlay: tambahkan `/overlay` di akhir URL.

Catatan penyimpanan: versi dasar ini menyimpan state ke `data.json`. Pada layanan hosting tanpa persistent disk, file dapat hilang saat instance restart atau deploy. Untuk turnamen yang datanya harus awet, pasang persistent disk atau database eksternal sebelum acara besar. Jangan membagikan akses admin ke publik; versi awal ini belum memakai login/password admin.

## Memunculkan avatar peserta yang sudah terdaftar
Setelah memperbarui ke versi ini, buka control room lalu tekan tombol refresh profil (atau jalankan endpoint `/api/refresh-avatars` melalui POST). Untuk peserta baru, lakukan Cari Profil Roblox sebelum Tambah Peserta agar avatar tersimpan.
