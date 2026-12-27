1. Tulis `bolehKirim` dulu. Fungsi itu dipakai lagi di `berikutnya`.
2. `Number('0x3e6')` sudah membaca heksadesimal.
3. Galat bisa berlapis. Pakai `while (g)`, periksa `code`, lalu pindah ke `cause`.
4. Tangani `kirim` paling awal, karena hanya kejadian itu yang membawa `id` baru.
5. Sesudahnya buang semua kejadian yang `id`-nya tidak cocok: `if (!('id' in k) || k.id !== e.id) return k;`
6. Di `receipt`, periksa `diganti` sebelum `status`. Receipt pengganti bisa `success`.
