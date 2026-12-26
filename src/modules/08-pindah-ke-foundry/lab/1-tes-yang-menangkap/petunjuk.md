1. Tugas 1 butuh empat langkah: setor, kunci, majukan waktu, tarik. Waktu bukanya bisa dibaca dengan `jar.unlockAtOf(address(this))`. Jangan menghitungnya sendiri.
2. Tes tugas 2 harus gagal kalau `withdraw` berhasil. `try jar.withdraw(...) { ... } catch {}` memberi dua cabang. Catat di sebuah `bool` cabang mana yang dilewati, lalu periksa dengan `require` sesudahnya.
3. Kalau tugas 2 lulus di kontrak yang rusak, tanyakan: apakah `withdraw` gagal karena terkunci, atau karena celengannya kosong?
4. Untuk tugas 3, jangan menghitung bagian masing-masing. Tulis kalimatnya: saldo kontrak ini ditambah saldo Budi sama dengan `amount`. Pakai `amount` dan `bps` dari parameter, bukan angka pilihanmu.
