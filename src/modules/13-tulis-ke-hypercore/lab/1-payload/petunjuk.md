1. Aturan 1: `abi.encodePacked` menulis setiap nilai sesuai lebar tipenya. `uint8` menjadi 1 byte dan `uint24` menjadi 3 byte, dengan byte terbesar di depan.
2. Aturan 2, 3, 5, dan 7: field sesudah kepala memakai `abi.encode`, jadi setiap nilai mengisi 32 byte. Urutannya harus sama dengan tabel aksi.
3. Aturan 2: 1 USDC adalah 100000000 di spot dan 1000000 di perp. Bandingkan jumlah nolnya.
4. Aturan 4: order spot HYPE di mainnet memakai asset ID 10107, dan index spotnya 107. Pakai fungsi ini juga di aturan 5 dan 7.
5. Aturan 6: ukuran dengan `szDecimals` 3 boleh punya 3 desimal. Dalam satuan 10^8, artinya lima digit terakhirnya harus nol. Sisa pembagian (`%`) bisa memeriksanya.
6. Aturan 6: periksa harga dalam urutan ini: nol, harga bulat, jumlah desimal, lalu angka penting. Harga bulat selalu boleh, jadi fungsi bisa selesai di sana.
7. Aturan 6: untuk menghitung angka penting, buang dulu semua nol di ekor dengan membagi 10. Sisanya paling besar 99999.
8. Aturan 7: `price8` dan `size8` sudah memakai skala yang diminta aksi 1. Yang perlu diubah hanya tipenya, dan `SafeCast.toUint64` revert kalau angkanya tidak muat.
9. Aturan 7: `uint8(Tif.Alo)` bernilai 0, sedangkan HyperCore memberi Alo nomor 1.
