1. `Math.sqrt` sudah diimpor. Aturan 1 hanya berlaku saat `totalSupply() == 0`, jadi mulai dari cabang itu.
2. Simpan `totalSupply()` ke variabel sebelum memanggil `_mint` atau `_burn`, karena keduanya mengubah angkanya.
3. Aturan 2: CLUB yang dibayar adalah `hypeIn * clubReserve / hypeReserve`, dibulatkan ke atas. `Math.mulDiv` punya pilihan `Math.Rounding.Ceil`.
4. Aturan 3: porsi yang keluar adalah `shares * cadangan / total share`, untuk masing-masing token.
5. Urutannya sama di kedua fungsi: hitung semua angka, periksa batasnya, ubah cadangan dan share, lalu pindahkan token.
