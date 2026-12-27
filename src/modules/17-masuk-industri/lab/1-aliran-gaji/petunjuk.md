1. Mulai dari laporan yang angkanya bisa dihitung. Berapa `100_000_000 / 2_592_000` di Solidity? Kalikan hasilnya dengan 2.592.000, lalu bandingkan dengan laporan 1.
2. Pembagian membuang sisa. Tunda pembagian sampai langkah terakhir.
3. `earned` melewati tiga masa: sebelum mulai, selama berjalan, dan sesudah selesai. Tulis jawaban tiap masa di kertas sebelum menulis rumusnya.
4. Laporan 2 dan 3 berasal dari fungsi yang sama. Kalau kamu menambal `claim`, periksa lagi apa yang dilihat halaman yang memanggil `earned`.
5. Saat batal, `total` terbagi dua: hak pekerja sampai detik ini, dan sisanya. Fungsi mana yang sudah menghitung bagian pertama?
6. Sesudah batal, apa yang masih tersimpan di `streams[id]`? Di kertas, panggil `cancel` sekali lagi, lalu `claim` sebulan kemudian.
7. Aliran juga bisa dibatalkan sebelum mulai. Ulangi hitunganmu untuk waktu sebelum `start`.
8. Baca `open` sebagai orang yang salah mengetik tanggal. Nilai apa yang membuat `earned` selalu gagal, atau membuat aliran langsung lunas? Mulai di masa lampau bukan salah ketik, karena kantor memakainya.
