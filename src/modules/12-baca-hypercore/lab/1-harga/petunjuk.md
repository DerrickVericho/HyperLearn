1. Aturan 1: input precompile adalah `abi.encode(id)`, 32 byte tanpa selector. `staticcall` memberi dua nilai, `(bool, bytes memory)`. Periksa yang pertama dulu, lalu panjang yang kedua. `answer` sudah dideklarasikan di `returns`, jadi isi saja: `(success, answer) = ...`. Menulis `bytes memory answer` lagi membuat variabel baru, dan yang dikembalikan tetap kosong.
2. Aturan 1: jangan memeriksa `precompile.code.length`. Precompile tidak punya bytecode, jadi hasilnya selalu 0.
3. Aturan 2: tulis dulu harga BTC di kertas. `494620` dibagi 10^(6 - 5) memberi 49.462,0. Kontrak ini memakai 8 desimal, jadi kalikan 10^8. Gabungkan kedua pangkat itu menjadi satu perkalian, tanpa pembagian.
4. Aturan 2: `szDecimals` berbeda untuk tiap aset. Baca dari `0x80a` dengan `abi.decode(jawaban, (PerpAssetInfo))`.
5. Aturan 3: jalannya tiga langkah. `0x808` memberi harga mentah, `0x80b` memberi nomor token dasar di `tokens[0]`, dan `0x80c` memberi `szDecimals` token itu. Rumus spot memakai 8, bukan 6.
6. Aturan 4: periksa harga mentah, sebelum dikalikan.
