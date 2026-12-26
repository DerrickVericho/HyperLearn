1. Tulis dulu nomor slot setiap variabel `Arsip` di kertas. Tiga variabel pertama muat di satu slot, jadi `_total` ada di slot 1, bukan slot 3. Mapping dan array dinamis masing-masing memakan satu nomor slot walaupun isinya ada di tempat lain.
2. Di TODO 1, ubah `isi` menjadi angka dengan `uint256(isi)`. Variabel pertama ada di 160 bit paling kanan. Untuk mengambil yang berikutnya, geser ke kanan sebanyak bit yang sudah terpakai, misalnya `angka >> 160`. Mengubah ke tipe yang lebih kecil, seperti `uint64(...)`, membuang bit di sebelah kirinya.
3. Pergeseran dihitung dalam bit, bukan byte. `address` 160 bit, `uint64` 64 bit, jadi `aktif` dimulai dari bit 224.
4. Letak isi mapping adalah `keccak256(abi.encode(kunci, nomorSlot))`. Kuncinya di depan. `abi.encodePacked` memberi hasil lain karena alamat tidak diisi sampai 32 byte.
5. Array dinamis tidak mencampur nomor urut ke dalam hash. Hash nomor slotnya saja, lalu tambahkan nomor urutnya. Untuk menambah, ubah dulu `bytes32` menjadi `uint256`.
6. Di TODO 4, cari letak struct seperti isi mapping biasa. `saldo` ada di sana, dan `target` ada di slot sesudahnya. Satu slot berarti tambah 1, bukan tambah 32.
7. Jawaban penuh TODO 1: `uint256 angka = uint256(isi);` `pemilik = address(uint160(angka));` `dibukaPada = uint64(angka >> 160);` `aktif = uint8(angka >> 224) == 1;`.
8. Jawaban penuh TODO 2 sampai 4: `return keccak256(abi.encode(penabung, 2));`, `return bytes32(uint256(keccak256(abi.encode(3))) + nomor);`, dan `return bytes32(uint256(keccak256(abi.encode(penabung, 4))) + 1);`.
