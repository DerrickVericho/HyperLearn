1. Aturan 2: UBTC yang di jalan sudah tidak ada di EVM dan belum terlihat di Core. `expected` adalah saldo Core sesudah semuanya tiba. Kapan kamu memakai saldo Core, dan kapan memakai `expected`?
2. Aturan 2: `ubtc.balanceOf` memakai 8 desimal, sedangkan saldo Core dan `expected` memakai 10. Samakan dulu sebelum menjumlah.
3. Aturan 1: bayangkan 2 UBTC dikirim, lalu 1 UBTC lagi. Kalau yang pertama belum tiba, `expected` bertambah. Kalau sudah tiba, `expected` yang lama tidak berguna lagi, dan dasarnya adalah saldo Core sekarang.
4. Aturan 1: orang lain bisa mengirim UBTC ke akun Core kontrak ini. Karena itu saldo bisa melebihi `expected`, bukan hanya tepat sama.
5. Aturan 3: ada tiga keadaan: tidak ada kiriman, kiriman masih di jalan, dan kiriman sudah tiba. Hanya keadaan terakhir yang mengubah catatan. Jangan revert di keadaan kedua.
6. Aturan 4: kalikan harga oracle dengan 100 supaya skalanya sama dengan `bbo`. Sesudah itu jumlah x harga / 10^5 menjadi dolar 8 desimal.
7. Aturan 4: `Math.mulDiv` membulatkan ke bawah. Dengan argumen keempat `Math.Rounding.Ceil`, ia membulatkan ke atas.
8. Aturan 4: periksa oracle, bid, dan ask sebelum menghitung. Buku tanpa penjual mengembalikan ask 0, dan itu bukan harga.
9. Aturan 5 dan 6: tanyakan siapa yang rugi kalau angkanya meleset. Pinjaman baru harus aman di nilai terburuk. Penghentian baru boleh terjadi kalau nilai terbaik pun tidak cukup.
