1. Mulai dari baris error yang sudah ada. `JumlahNol` mencontohkan error tanpa argumen, dan `BukanPemilik` mencontohkan error dengan argumen.
2. Setiap penolakan punya bentuk yang sama: `if (kondisi yang salah) revert NamaError(...);`. Kerjakan semua pemeriksaan sebelum mengubah angka.
3. Isi modifier berjalan sebelum isi fungsi, yang disisipkan di tempat `_;`. Modifier baru berpengaruh kalau namanya ditulis di baris deklarasi fungsi, setelah kata `external`.
4. Saat menarik, simpan dulu saldo penabung ke variabel lokal. Pakai variabel itu untuk membandingkan dan untuk mengisi argumen pertama `SaldoKurang`. Menarik tepat seluruh saldo itu sah.
5. Penarikan yang lolos pemeriksaan mengurangi dua catatan, kebalikan dari setoran. Penarikan tidak perlu memeriksa `dijeda`, karena simpanan orang tidak boleh terkunci.
