1. Aturan 1: tulis dulu di kertas untuk initcode kosong. Yang tersisa hanya biaya dasar transaksi, biaya membuat kontrak, dan `constructorGas`.
2. Aturan 1: `initcode[i]` menghasilkan satu byte (`bytes1`). Bandingkan dengan `0`, lalu tambahkan 4 atau 16. Satu kata adalah 32 byte, dan 33 byte dihitung dua kata.
3. Aturan 1: yang disimpan di chain adalah runtime, bukan initcode. 200 gas dikalikan `runtimeSize`.
4. Aturan 2: mulai dari batas yang paling kecil. Nilai yang tepat sama dengan batas masih muat.
5. Aturan 3: hitung dulu berapa item yang muat dalam satu transaksi, sesudah biaya tetapnya dikurangi. Baru hitung jumlah transaksinya, dibulatkan ke atas. `(a + b - 1) / b` adalah pembulatan ke atas.
