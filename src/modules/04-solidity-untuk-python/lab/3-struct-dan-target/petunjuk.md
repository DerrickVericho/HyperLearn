1. Bandingkan `saldoDari` di sini dengan lab 2. Dari luar fungsinya sama, tetapi sekarang saldo menjadi salah satu field struct. Field lain dibaca dan ditulis dengan cara yang sama, memakai titik.
2. Kalau target tidak tersimpan padahal tidak ada error, periksa apakah kamu mengubah salinan. Variabel struct `memory` adalah salinan, sedangkan `storage` menunjuk data aslinya. Ubah satu field saja, jangan mengganti seluruh struct.
3. Saldo 0 punya dua arti: belum pernah menyetor, atau sudah menarik semuanya. Struct punya field lain yang bisa membedakan keduanya.
4. Pendaftaran terdiri dari dua langkah di dalam satu `if`: menandai penabung sebagai terdaftar, lalu menambahkan alamatnya ke array dengan `push`.
5. Untuk `_bps`, tangani dulu `keseluruhan` yang bernilai 0. Setelah itu ingat bahwa pembagian `uint256` membuang pecahan, jadi 1 / 3 menjadi 0. Kalikan dengan `BPS` sebelum membagi.
