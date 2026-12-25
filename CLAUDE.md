# HyperLearn

Web lokal untuk belajar Hyperliquid, HyperEVM, dan Solidity sampai siap kerja di web3. Penggunanya satu orang. Jawab dalam bahasa Indonesia.

Baca `STATUS.md` di awal sesi. Kurikulum: `rencana-belajar-hyperliquid.md`. Cara kerja, alur subagent, dan definition of done: `blueprint-proyek.md`.

## Perintah

- `npm run dev`: buka web di http://localhost:4321
- `npm run cek`: semua pemeriksaan. Wajib lulus sebelum modul ditandai `diuji` atau di-commit.

## Struktur

- `src/mesin/`: compiler (solc di web worker), EVM dengan HyperCore tiruan, penjalan tes. Hanya lead yang mengubah.
- `src/komponen/`, `src/gaya/token.css`, `src/tata-letak/`: bagian bersama. Hanya lead yang mengubah.
- `src/modules/NN-nama/`: satu folder per modul. Contoh bentuknya `00-uji-mesin`.

## Aturan

- Kode tiga proyek portofolio ditulis pengguna. Claude hanya bertanya, memberi petunjuk, dan me-review.
- Setiap angka tentang Hyperliquid punya sumber dan tanggal di `brief.md`.
- Solidity dikunci di 0.8.39 dengan target Cancun. TypeScript di versi 6 karena `@astrojs/check` belum menerima versi 7.
- Mainnet hanya untuk membaca. Jangan pernah meminta private key atau seed phrase.
- Tanpa dependency baru kecuali benar-benar perlu, dan catat alasannya di `STATUS.md`.
- Pengguna meminta semua fase dieksekusi berurutan tanpa menunggu persetujuan per fase (2026-12-25). Tetap berhenti kalau ada status `terhambat`.
