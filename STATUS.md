# Status

**Fase sekarang:** Fase 3 pembangunan, yaitu Tahap 2 di kurikulum (modul 7-10). Dikerjakan sampai modul 10, lalu berhenti.

**Berikutnya:** sisa Fase 3, lalu Fase 4 dan 5. Pengguna meminta semuanya dieksekusi, jadi `siap-dicoba` tidak menahan fase berikutnya.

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
| 10 | DeFi umum | 3 | diuji |
| 11 | HyperEVM | 4 | antre |
| 12 | Baca HyperCore | 4 | antre |
| 13 | Tulis ke HyperCore | 4 | antre |
| 14 | API dan bot | 4 | antre |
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
- Simulator baru meniru oracle (`0x807`) dan nomor blok L1 (`0x809`). Precompile lain dan CoreWriter ditambah saat modulnya dibuat.

## Titik lanjut (2026-12-26)

- **Kerjakan sampai Tahap 2 selesai** (permintaan pengguna, 2026-12-26): modul 9 dan 10. Sesudah itu berhenti, dan jangan mulai modul 11 sebelum pengguna meminta.
- **Modul 1:** siap dicoba. Temuan penguji sudah diperbaiki. Modul 13 nanti memuat bagian singkat CCTP.
- **Modul 5:** siap dicoba. Satu temuan kecil dibiarkan: `transfer` tanpa `returns (bool)` di lab 3 masih lulus tes.
- **Modul 6:** siap dicoba. Temuan penguji sudah diperbaiki.
- **Modul 3:** siap dicoba. Fase 2 selesai.
- **Modul 7:** siap dicoba. Temuan penguji sudah diperbaiki. Dibiarkan: bagian 3 memang paling panjang, dan beberapa blok kode perlu digeser di layar 375 piksel.
- **Modul 8:** siap dicoba. Temuan penguji sudah diperbaiki, tetapi perbaikannya tidak diuji ulang oleh penguji baru. Belum pernah dijalankan di laptop ini: pemasangan lewat foundryup, unduhan solc otomatis, dan `forge install` OpenZeppelin. Pengguna mengerjakannya di modul ini.
- **Modul 9:** siap dicoba. Diuji pemula, dan pemeriksa audit diperketat sesudahnya. Belum dicoba: `forge install` kedua pustaka, dan tantangan invariant tidak punya kunci jawaban.
- **Modul 10:** brief diterima, lab sudah ada. Visual dan pelajaran sedang dibuat. Portofolio 1 adalah pasar pinjaman terisolasi, dan kodenya ditulis pengguna. Jangan menaruh solusinya di repo.
- **Foundry untuk Claude:** pengguna mengizinkan unduhan ke folder sementara (2026-12-26). Tidak dipasang ke sistem. Pengguna memasangnya sendiri di modul 8. Kalau folder sementaranya hilang, minta izin lagi.
- **Untuk modul 12:** `forge test` yang mem-fork HyperEVM menjawab precompile baca (dicoba `0x807`). Fork anvil dan tes lokal tidak.
