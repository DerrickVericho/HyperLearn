# Status

**Fase sekarang:** Fase 5 selesai dibangun, yaitu Tahap 4 di kurikulum (modul 15-17). Ke-17 modul siap dicoba.

**Berikutnya:** pengguna belajar dari modul 1 dan menulis tiga portofolio. Claude memperbaiki yang membingungkan dan me-review kodenya. Modul menjadi `selesai` sesudah pengguna mencobanya.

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
| 14 | API dan bot | 4 | siap-dicoba |
| 15 | Frontend dApp | 5 | siap-dicoba |
| 16 | Proyek akhir | 5 | siap-dicoba |
| 17 | Masuk industri | 5 | siap-dicoba |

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
| 2026-12-27 | Lab TypeScript jalan di browser tanpa dependency baru: `typescript` dan `viem` sudah terpasang, dan penyorot sintaksnya ditulis sendiri | Modul 14 dan 15 memerlukan lab TypeScript |
| 2026-12-27 | Agent `pewawancara` hanya boleh membaca, dan LULUS berarti 12 dari 18 dengan tiga kriteria wajib, dua kali berturut-turut | Penguasaan kode, keamanan, dan kejujuran tidak bisa ditutup nilai lain |
| 2026-12-27 | Batas waktu tiap tes Vitest dinaikkan ke 30 detik, dan folder `lab` serta `proyek` tidak ikut diperiksa tipenya oleh Astro | Kompilasi Solidity pertama bisa lebih dari 5 detik saat laptop sibuk. Lab diperiksa mesin lab, dan `vault-ui` punya pemeriksaannya sendiri |
| 2026-12-27 | Pesanan testnet di modul 14 opsional. Portofolio 2 bisa dibuktikan dengan data mainnet yang hanya dibaca | Dana testnet memerlukan akun yang sudah pernah deposit di mainnet |
| 2026-12-27 | Web juga diterbitkan ke GitHub Pages, publik, otomatis tiap push ke `main` | Permintaan pengguna, supaya bisa dibuka tanpa laptop ini. Progres tetap tersimpan di browser masing-masing |

## Belum beres

- `npm audit` melaporkan 9 kerentanan di paket turunan (alat baris perintah solc dan alat build). Perbaikan otomatisnya menurunkan solc ke 0.8.36. Yang diterbitkan hanya hasil build statis, jadi dibiarkan dan dicek lagi tiap fase. Terakhir dicek 2026-12-27, masih sama.
- Mesin lab meniru semua read precompile (`0x800` sampai `0x814`) dan memasang CoreWriter asli. Aksi CoreWriter hanya menerbitkan event, tidak mengubah saldo.

## Titik lanjut (2026-12-27)

- **Modul 11:** siap dicoba. Temuan penguji sudah diperbaiki, tetapi perbaikannya tidak diuji ulang oleh penguji baru. Belum dicoba: langkah testnet (ditandai opsional), `forge install`, browser selain Edge, dan pembaca layar.
- **Modul 12:** siap dicoba. Temuan penguji sudah diperbaiki, tetapi perbaikannya tidak diuji ulang oleh penguji baru. Belum dicoba: `forge install`, browser selain Edge, dan pembaca layar.
- **Modul 13:** siap dicoba. Temuan penguji sudah diperbaiki, tetapi perbaikannya tidak diuji ulang oleh penguji baru. Belum dicoba: langkah testnet, browser selain Edge, dan pembaca layar. Tiga tautan developers.circle.com tidak bisa dibuka dari komputer ini, jadi pelajarannya menulis "menurut docs Circle".
- **Modul 14:** siap dicoba. Temuan penguji sudah diperbaiki, tetapi perbaikannya tidak diuji ulang oleh penguji baru. Contoh SDK Python di bagian 11 belum pernah dijalankan, karena paketnya perlu diunduh. Belum dicoba juga: langkah testnet, `npm install` di folder Portofolio 2, browser selain Edge, dan pembaca layar. Portofolio 2 adalah `hl-gateway`, dan kodenya ditulis pengguna. Jangan menaruh solusinya di repo. Bukti Tahap 3 menunggu repo itu.
- **Modul 15:** siap dicoba. Temuan penguji sudah diperbaiki, tetapi perbaikannya tidak diuji ulang oleh penguji baru. Belum dicoba: tugas 2 dan 4 proyek, `npm install` di `vault-ui`, dompet sungguhan, kode wagmi, browser selain Edge, dan pembaca layar.
- **Modul 16:** siap dicoba. Temuan penguji sudah diperbaiki, tetapi perbaikannya tidak diuji ulang oleh penguji baru. `FakeCore` diperketat (9.000 gas untuk `receive()`, aturan 5 angka penting) dan dijalankan lagi dengan prototipe. Belum dicoba: perintah penyiapan repo di komputer bersih, browser selain Edge, dan pembaca layar. Portofolio 3 adalah `hype-vault`, dan kodenya ditulis pengguna. Jangan menaruh solusinya di repo.
- **Modul 17:** siap dicoba. Temuan penguji sudah diperbaiki, tetapi perbaikannya tidak diuji ulang oleh penguji baru. Agent `pewawancara` sudah menjalani satu wawancara penuh dengan repo karangan, lalu aturan tekanannya diperketat tanpa dicoba lagi. Belum dicoba: repo sebesar portofolio, fork dan PR sungguhan, browser selain Edge, dan pembaca layar. Lowongan dibaca 2026-12-27 dan bisa sudah tutup.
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
