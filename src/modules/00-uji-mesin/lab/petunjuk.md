1. `staticcall` mengembalikan dua nilai: berhasil atau tidak, dan data mentahnya.
2. Susun input dengan `abi.encode(aset)`, lalu baca hasilnya dengan `abi.decode`.
3. Apa yang terjadi kalau nilai berhasilnya `false`? Fungsi harus revert, bukan mengembalikan 0.
