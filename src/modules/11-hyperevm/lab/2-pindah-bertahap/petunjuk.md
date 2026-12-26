1. Aturan 1: baca `next` ke variabel lokal `from`. Anggota yang dipindah adalah `from`, `from + 1`, dan seterusnya. Tulis `next` dan `totalPoints` sekali saja, sesudah loop.
2. Aturan 2: hitung dulu berapa yang tersisa, yaitu `memberCount - from`. Ambil yang lebih kecil antara angka itu dan `maxItems`. Jangan menghitung `from + maxItems`, karena bisa meluap.
3. Aturan 3: `gasleft()` memberi gas yang tersisa saat itu. Taruh di syarat loop: `while (masih ada && gasleft() > CADANGAN)`.
4. Aturan 3: `CADANGAN` harus cukup untuk satu anggota lagi (sekitar 27.000 gas) dan untuk menulis `next`, `totalPoints`, dan event sesudah loop (sekitar 47.000 gas di panggilan pertama). Beri sedikit ruang.
5. Aturan 4: kalau sesudah loop tidak ada satu pun yang pindah, jangan diam. Skrip yang mengulang sampai selesai akan berputar selamanya.
