1. Aturan 1: ubah semua harga ke skala 10^8 lebih dulu. Oracle mentah 500000 dikali 10^7, dan ask mentah 50010000 dikali 10^5.
2. Aturan 1: satu dolar penuh adalah 10^8 pada skala itu. Sisa pembagian (`%`) menunjukkan berapa yang harus dibuang.
3. Aturan 1: hitung ukuran dari batas harga, bukan dari oracle atau ask. Dengan begitu uangnya cukup walau order terisi di harga terburuk.
4. Aturan 1: 0,00001 UBTC adalah 1000 pada skala 10^8. Harga x ukuran berskala 10^16, jadi 10 USDC adalah 10 x 10^16.
5. Aturan 1: periksa minimum sesudah ukurannya dibulatkan, karena pembulatan bisa menurunkannya ke bawah 10 USDC.
6. Aturan 2: `sentAt` yang bukan nol berarti ada order yang belum jelas hasilnya. Waktu saja tidak menghapusnya.
7. Aturan 2: isi aksi 1 berurutan: asset, beli, batas harga, ukuran, reduce-only, jenis order (IOC bernomor 3), cloid. Kepalanya sama dengan yang kamu tulis di modul 13.
8. Aturan 3: baca saldo lebih dulu, baru lihat jam. Kalau USDC sudah turun, order terbukti terisi, selama apa pun itu terjadi.
9. Aturan 3: yang terpakai adalah selisih saldo, bukan anggaran. Order bisa terisi sebagian.
10. Aturan 3: jarak sehari dihitung dari saat order dikirim. Order yang tidak terisi tidak memakan jatah hari itu.
11. Aturan 4: `_read` sudah menolak jawaban yang gagal. Jangan menangkap penolakan itu lalu menggantinya dengan nol.
