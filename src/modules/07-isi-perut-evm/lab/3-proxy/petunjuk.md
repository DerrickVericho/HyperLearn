1. Kerjakan berurutan. Tes pertama baru lulus sesudah TODO 1, 2, dan 3 selesai, karena `fallback` meneruskan ke alamat yang dicatat `_pasang`. Di dalam `assembly`, `sload(slot)` membaca dan `sstore(slot, isi)` menulis. Nilai diberikan dengan `:=`, tanpa titik koma.
2. Kalau semua tes gagal dengan `MulaiGagal()`, `_baca` atau `_tulis` menyentuh slot yang salah. Slot 0 sudah dipakai `pemilik` milik celengan.
3. Di `_pasang`, alamat tanpa kode punya `logika.code.length == 0`. `delegatecall` ke alamat seperti itu dianggap berhasil, jadi harus ditolak di sini. Sesudah itu catat alamatnya dengan `_tulis`.
4. `fallback() external payable` dijalankan kalau tidak ada fungsi yang cocok dengan selector. Isinya satu baris, dan sama dengan isi `receive()`. Tanpa `payable`, setoran HYPE ditolak.
5. Di `naikkan`, bandingkan `msg.sender` dengan isi `SLOT_ADMIN`, lalu panggil `_pasang`.
6. Untuk TODO 5, tulis dua daftar nomor slot, satu untuk V1 dan satu untuk V2. Setiap variabel lama harus punya nomor dan letak yang sama di keduanya. Nama tidak berpengaruh, hanya urutan dan tipenya.
7. Variabel baru aman di belakang semua variabel lama. Mapping juga memakan satu nomor slot, jadi menyisipkan variabel sebelum `saldoDari` membuat semua saldo terlihat 0.
8. Jawaban penuh TODO 1 dan 3: `assembly { isi := sload(slot) }`, `assembly { sstore(slot, isi) }`, dan `fallback() external payable { _teruskan(_baca(SLOT_LOGIKA)); }`.
9. Jawaban penuh TODO 2 dan 4. Isi `naikkan`: `if (msg.sender != _baca(SLOT_ADMIN)) revert BukanAdmin(msg.sender);` `_pasang(logikaBaru);`. Isi `_pasang`: `if (logika.code.length == 0) revert TanpaKode(logika);` `_tulis(SLOT_LOGIKA, logika);` `emit Upgraded(logika);`.
10. Jawaban penuh TODO 5, urutan variabel V2: `pemilik`, `totalSimpanan`, `saldoDari`, `batasSetoran`, `dijeda`.
