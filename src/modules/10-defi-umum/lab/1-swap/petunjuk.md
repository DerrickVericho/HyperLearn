1. Aturan 1: turunkan dulu di kertas. `(x + masuk) * (y - keluar) = x * y`, dengan `x` cadangan token yang masuk dan `y` cadangan token yang keluar. Cari `keluar`.
2. Aturan 1: fee dipotong dari token masuk, jadi ganti `masuk` dengan `masuk x 0,997`. Solidity tidak punya pecahan. Kalikan pembilang dan penyebut dengan 1000, dan bagi paling akhir.
3. Aturan 2: tulis cabang CLUB masuk sampai selesai, lalu salin untuk HYPE masuk dengan kedua cadangan bertukar tempat. Token lain ditolak.
4. Urutannya seperti di modul 9: periksa, catat, kirim. Cadangan token masuk bertambah sebesar `amountIn` penuh, termasuk fee.
5. Aturan 3 dan 4: nilai yang tepat di batas masih diterima. Periksa apakah kamu memakai `<` atau `<=`, dan `>` atau `>=`.
