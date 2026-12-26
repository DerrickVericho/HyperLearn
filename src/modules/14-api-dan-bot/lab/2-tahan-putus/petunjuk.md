1. `Math.max(a, b)` cukup untuk nonce: pilih jam sekarang, atau nonce terakhir ditambah satu.
2. Satu pesanan bisa terisi berkali-kali, jadi `oid` bukan kunci fill. Gabungkan `time`, `coin`, dan `tid` menjadi satu string, lalu simpan di `Set`.
3. Update biasa tidak membawa `isSnapshot`. Kalau buku fill sudah menyaring yang kembar, kamu tidak perlu memeriksa field itu.
4. Sambungan baru tidak ingat apa-apa. Kirim semua langganan di setiap `saatBuka`.
5. Simpan titik awal celah saat sambungan putus, sebelum snapshot baru masuk. Hapus hanya setelah celahnya terisi, dan hanya kalau sambungan yang memintanya masih yang dipakai. `??=` mengisi variabel hanya kalau isinya masih `undefined`.
6. `startTime` bersifat inklusif. Mulai dari waktu terakhir, bukan waktu terakhir ditambah satu, karena beberapa fill bisa punya milidetik yang sama.
7. Kalau jawabannya 2000 baris, tanya lagi mulai dari waktu baris terakhir.
8. Jeda sambung ulang: 1, 2, 4 detik, dan seterusnya, paling lama 30 detik. Kembalikan ke awal di `saatBuka`.
9. Waktu habis bukan berarti gagal. Tanya status lewat `cloid`, lalu kirim ulang permintaan yang sama persis kalau pesanannya tidak dikenal.
