1. `x.toFixed(8)` memberi string dengan tepat 8 desimal, tanpa eksponen. Ubah lagi ke angka untuk melihat apakah nilainya bergeser.
2. Untuk field opsional, sebarkan objek: `...(p.cloid ? { c: p.cloid } : {})`. Field yang tidak dipakai jadi tidak ada, bukan kosong.
3. Kepala msgpack: string pendek `0xa0 + panjang`, array pendek `0x90 + panjang`, objek pendek `0x80 + jumlah kunci`. String 32 sampai 255 byte memakai `0xd9` lalu satu byte panjang. Array berisi 16 ke atas memakai `0xdc` lalu dua byte panjang.
4. Bilangan 0 sampai 127 cukup satu byte. Di atasnya: `0xcc` + 1 byte, `0xcd` + 2 byte, `0xce` + 4 byte, `0xcf` + 8 byte. Pilih yang terpendek.
5. Untuk array dan objek, panggil `msgpack` lagi pada isinya, lalu gabungkan dengan `concat`.
6. Urutan hash: msgpack, nonce 8 byte, penanda vault (`00`, atau `01` + alamat), lalu `00` + 8 byte kalau ada `expiresAfter`.
7. `parseSignature` memberi `yParity` 0 atau 1. Hyperliquid meminta `v` 27 atau 28.
