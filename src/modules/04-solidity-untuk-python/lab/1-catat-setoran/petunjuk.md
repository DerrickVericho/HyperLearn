1. Bayangkan versi Python-nya. `constructor` berperan seperti `__init__`, dan variabel state seperti atribut `self`, hanya saja tanpa menulis `self`.
2. Kontrak tidak perlu bertanya siapa yang memanggil. Alamat pemanggil langsung selalu tersedia di `msg.sender`, termasuk di dalam `constructor`.
3. Kalau nilainya hilang setelah fungsi selesai, periksa apakah kamu menulis tipe di depan namanya. Tipe di depan nama membuat variabel lokal baru, bukan mengisi state.
4. Mapping dipakai seperti `defaultdict(int)`: tulis kuncinya di dalam kurung siku. Kunci yang belum ada bernilai 0, jadi bisa langsung ditambah dengan `+=`.
5. Di `setor`, kunci mapping adalah alamat pemanggil. Di `saldoDari`, kuncinya adalah argumen `penabung`. Peringatan compiler Unused function parameter berarti ada argumen yang belum dipakai.
