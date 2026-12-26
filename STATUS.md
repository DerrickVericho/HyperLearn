# Status

**Fase sekarang:** Fase 4 pembangunan, yaitu Tahap 3 di kurikulum (modul 11-14). Fase 3 selesai dibangun.

**Berikutnya:** modul 13 dan 14, sesudah pengguna memintanya. Lalu Fase 5, yaitu Tahap 4 (modul 15-17). `siap-dicoba` tidak menahan fase berikutnya.

## Modul

Status: `antre`, `brief`, `dibuat`, `diuji`, `siap-dicoba`, `selesai`, `terhambat`. Syarat pindah ada di `blueprint-proyek.md` bagian 4.

| # | Modul | Fase | Status |
|---|---|---|---|
| 1 | Peta Hyperliquid | 2 | siap-dicoba |
| 2 | Order book dan perps | 1 | siap-dicoba |
| 3 | Staking dan HIP | 2 | siap-dicoba |
| 4 | Solidity untuk orang Python | 1 | siap-dicoba |
| 5 | HYPE masuk dan keluar | 2 | siap-dicoba |
| 6 | Token dan komposisi | 2 | siap-dicoba |
| 7 | Isi perut EVM | 3 | siap-dicoba |
| 8 | Pindah ke Foundry | 3 | siap-dicoba |
| 9 | Keamanan | 3 | siap-dicoba |
| 10 | DeFi umum | 3 | siap-dicoba |
| 11 | HyperEVM | 4 | siap-dicoba |
| 12 | Baca HyperCore | 4 | siap-dicoba |
| 13 | Tulis ke HyperCore | 4 | siap-dicoba |
| 14 | API dan bot | 4 | dibuat |
| 15 | Frontend dApp | 5 | antre |
| 16 | Proyek akhir | 5 | antre |
| 17 | Masuk industri | 5 | antre |

## Keputusan

| Tanggal | Keputusan | Alasan |
|---|---|---|
| 2026-12-25 | Lab di browser, lalu Foundry mulai modul 8 | Pilihan pengguna |
| 2026-12-25 | Biaya precompile di simulator memakai hasil ukur, bukan rumus docs | Hasil di mainnet dan testnet sama, dan setengah dari rumus docs |
| 2026-12-25 | Semua fase dieksekusi tanpa gerbang persetujuan per fase | Permintaan pengguna |
| 2026-12-25 | Tes halaman memakai Edge bawaan Windows | Tidak perlu mengunduh browser |
| 2026-12-26 | Dependency baru: `@openzeppelin/contracts` 5.6.1 | Modul 6 mengajarkan membaca dan memperluas kode standar industri. Menyalinnya manual membuat versinya tidak terlacak |
| 2026-12-26 | Foundry dikunci di 1.11.0 | Angka gas, pengecilan masukan, dan dukungan precompile berbeda antarversi |
| 2026-12-26 | Satu sesi per modul, `penulis-modul` dipecah jadi `periset-modul` dan `penulis-pelajaran`, tiga agent lain memakai Sonnet, tiga plugin dimatikan di project ini, connector claude.ai hanya mati di sesi terminal | Pemakaian token terlalu besar. Aplikasi desktop mengabaikan setelan connector dari project. Mutu penguji dengan Sonnet dinilai di modul pertama yang memakainya |

## Belum beres

- `npm audit` melaporkan 9 kerentanan di paket turunan (alat baris perintah solc dan alat build). Perbaikan otomatisnya menurunkan solc ke 0.8.36. Web hanya jalan lokal, jadi dibiarkan dan dicek lagi tiap fase.
- Mesin lab meniru semua read precompile (`0x800` sampai `0x814`) dan memasang CoreWriter asli. Aksi CoreWriter hanya menerbitkan event, tidak mengubah saldo.

## Titik lanjut (2026-12-26)

- **Berhenti sesudah modul 12** (permintaan pengguna, 2026-12-27). Jangan mulai modul 13 sebelum diminta.
- **Modul 11:** siap dicoba. Temuan penguji sudah diperbaiki, tetapi perbaikannya tidak diuji ulang oleh penguji baru. Belum dicoba: langkah testnet (ditandai opsional), `forge install`, browser selain Edge, dan pembaca layar.
- **Modul 12:** siap dicoba. Temuan penguji sudah diperbaiki, tetapi perbaikannya tidak diuji ulang oleh penguji baru. Belum dicoba: `forge install`, browser selain Edge, dan pembaca layar.
- **Modul 13:** risetnya sudah selesai dan belum ditinjau lead. Brief, dua draf lab, dan draf tes fork sudah ada di `src/modules/13-tulis-ke-hypercore/`. Langkah berikutnya: lead meninjau `brief.md`. Tiga tautan developers.circle.com tidak bisa dibuka dari komputer ini pada 2026-12-27, jadi periksa lagi.
- **Modul 1:** siap dicoba. Temuan penguji sudah diperbaiki. Modul 13 nanti memuat bagian singkat CCTP.
- **Modul 5:** siap dicoba. Satu temuan kecil dibiarkan: `transfer` tanpa `returns (bool)` di lab 3 masih lulus tes.
- **Modul 6:** siap dicoba. Temuan penguji sudah diperbaiki.
- **Modul 3:** siap dicoba. Fase 2 selesai.
- **Modul 7:** siap dicoba. Temuan penguji sudah diperbaiki. Dibiarkan: bagian 3 memang paling panjang, dan beberapa blok kode perlu digeser di layar 375 piksel.
- **Modul 8:** siap dicoba. Temuan penguji sudah diperbaiki, tetapi perbaikannya tidak diuji ulang oleh penguji baru. Belum pernah dijalankan di laptop ini: pemasangan lewat foundryup, unduhan solc otomatis, dan `forge install` OpenZeppelin. Pengguna mengerjakannya di modul ini.
- **Modul 9:** siap dicoba. Diuji pemula, dan pemeriksa audit diperketat sesudahnya. Belum dicoba: `forge install` kedua pustaka, dan tantangan invariant tidak punya kunci jawaban.
- **Modul 10:** siap dicoba. Temuan penguji sudah diperbaiki, tetapi perbaikannya tidak diuji ulang oleh penguji baru. Portofolio 1 adalah pasar pinjaman terisolasi, dan kodenya ditulis pengguna. Jangan menaruh solusinya di repo. Bukti Tahap 2 menunggu repo itu. Belum dicoba: workflow CI di GitHub, `forge install`, dan `git clone --recurse-submodules`.
- **Foundry untuk Claude:** pengguna mengizinkan unduhan ke folder sementara (2026-12-26). Tidak dipasang ke sistem. Pengguna memasangnya sendiri di modul 8. Kalau folder sementaranya hilang, minta izin lagi.
- **Untuk agent:** `forge init` tanpa `--offline` mengunduh forge-std dari GitHub. Selalu pakai `--offline`.
- **Untuk modul 12:** `forge test` yang mem-fork HyperEVM menjawab precompile baca (dicoba `0x807`). Fork anvil dan tes lokal tidak.
