1. Aturan 1: baca `TokenInfo` dari `0x80c`. HYPE dikecualikan lebih dulu, karena jawaban mainnet untuk HYPE tidak bisa dipakai di sini.
2. Aturan 2: buat dua cabang. Kalau `extra` negatif, ERC-20 punya lebih sedikit desimal daripada Core, jadi jumlahnya dikali. Untuk pangkatnya, ubah dulu tandanya, lalu `uint8(-extra)`.
3. Aturan 2: `uint64(x)` memotong angka yang terlalu besar tanpa error. `SafeCast.toUint64(x)` revert.
4. Aturan 3 adalah kebalikan aturan 2. Sisa muncul di cabang yang membagi.
5. Aturan 4: precompile yang gagal menghabiskan semua gas yang kamu beri. Tulis batasnya: `ORACLE_PX.staticcall{gas: READ_GAS}(...)`.
6. Aturan 4: `_read` dari lab 1 melakukan revert, jadi tidak bisa dipakai langsung di dalam loop ini. Panggil precompile-nya sendiri dan pakai `continue`, atau pakai `try this.perpPrice{gas: ...}(...)`.
