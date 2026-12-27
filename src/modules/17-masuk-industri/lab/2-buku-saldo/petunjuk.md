1. `Number` tepat hanya sampai 2^53. Untuk token 18 desimal, itu sekitar 0,009 token. Tipe apa yang tidak punya batas ini?
2. Alamat yang sama bisa ditulis dengan huruf besar campuran atau huruf kecil semua. Samakan di semua pintu masuk, termasuk `token` di constructor.
3. Di kertas, kirim 20 dari Ani ke Ani. Kapan saldo penerima dibaca, dan kapan saldo pengirim ditulis?
4. Nomor blok bukan identitas blok. Field mana yang membedakan blok 2a dan 2b?
5. `parentHash` menunjukkan letak blok baru. Ada tiga kemungkinan: induknya blok terakhirmu, induknya lebih lama di rantaimu, atau induknya tidak kamu kenal.
6. Untuk membatalkan blok, isinya harus masih kamu punya. Simpan blok yang diterapkan, lalu batalkan dari yang terbaru sampai induk blok baru menjadi yang terakhir.
7. Periksa dulu, ubah kemudian. Blok yang ditolak tidak boleh meninggalkan bekas.
8. Blok yang pernah dibatalkan bisa kembali. "Sudah pernah" harus berarti "ada di rantai yang sekarang".
