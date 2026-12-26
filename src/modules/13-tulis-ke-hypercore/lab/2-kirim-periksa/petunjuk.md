1. Mulai dari `_start`: tolak kalau masih ada kiriman, kalau jumlahnya nol, atau kalau akun Core belum ada. Sesudah itu simpan jenis, jumlah, saldo bukti, dan waktunya.
2. Saldo bukti adalah saldo yang hanya berubah kalau kirimanmu berhasil. Spot bisa ditambah siapa saja, sedangkan `undelegated` hanya berubah oleh aksi kontrak ini.
3. Aturan 1: 1 satuan Core sama dengan 10^10 wei EVM. Jumlah yang tidak habis dibagi akan kehilangan sisanya.
4. Aturan 1: untuk bridge, spot saja tidak cukup sebagai bukti, karena antrean staking juga cair ke spot. `_coreTotal()` tidak berubah saat antrean cair.
5. Aturan 2: `total` di `0x801` masih memuat `hold`, yaitu bagian yang tertahan order. Yang bisa dipakai hanya selisihnya.
6. Aturan 3: periksa bukti lebih dulu, baru waktu. Aksi yang berhasil tetap berhasil walaupun baru diperiksa besok.
7. Aturan 3: waktu habis berarti gagal untuk stake dan unstake, karena uangnya tidak pernah pindah. Pada bridge uangnya sudah meninggalkan EVM, jadi statusnya tetap menunggu.
8. Aturan 4: hanya bridge yang membuat uang tidak terlihat di kedua sisi. Tambahkan jumlahnya selama `_arrived` masih false, jangan selama `pending` masih ada.
