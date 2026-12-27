# HyperLearn

Web lokal untuk belajar Hyperliquid, HyperEVM, dan Solidity sampai siap kerja di web3. Penggunanya satu orang. Jawab dalam bahasa Indonesia.

Baca `STATUS.md` di awal sesi. Kurikulum: `rencana-belajar-hyperliquid.md`. Cara kerja, alur subagent, dan definition of done: `blueprint-proyek.md`.

## Perintah

- `npm run dev`: buka web di http://localhost:4321
- Setiap push ke `main` menerbitkan web ke https://derrickvericho.github.io/HyperLearn/ (publik) lewat `.github/workflows/deploy.yml`.
- `npm run cek`: semua pemeriksaan. Wajib lulus sebelum modul ditandai `diuji` atau di-commit.

## Struktur

- `src/mesin/`: compiler (solc di web worker), EVM dengan HyperCore tiruan, penjalan tes, dan lab TypeScript. Hanya lead yang mengubah.
- `src/komponen/`, `src/gaya/token.css`, `src/tata-letak/`: bagian bersama. Hanya lead yang mengubah.
- `src/modules/NN-nama/`: satu folder per modul. Contoh bentuknya `00-uji-mesin`.

## Komponen untuk pelajaran.mdx

Impor dari `../../komponen/`. Selalu pakai `client:only="react"`, karena klik sebelum hidrasi akan hilang. Contoh pemakaian semuanya ada di `src/modules/00-uji-mesin/pelajaran.mdx`.

- `<Lab id awal tes petunjuk />`: editor dan tes. File `.sol` dan `petunjuk.md` diimpor dengan `?raw`. `id` harus unik, misalnya `04-solidity-untuk-python:1`. Lab TypeScript memakai `bahasa="ts"`, dengan `.ts` sebagai ganti `.sol`.
- `<Penjelajah kode kontrak args? tampilkanSlot? utama? berisiJawaban? potret? />`: deploy kontrak contoh, panggil fungsinya sebagai Ani, Budi, atau Citra, lihat storage, saldo, dan event. Isian angka menerima `2 ether` dan `7 days`. Tombol kirim HYPE langsung muncul kalau ada `receive()`, dan tombol majukan waktu kalau kode memakai `block.timestamp`. `utama={['setor']}` menampilkan fungsi itu saja dan melipat sisanya. `berisiJawaban` melipat kode yang memuat jawaban lab. `potret` membuat precompile menjawab dengan rekaman mainnet.
- `<Penelusur kode kontrak panggilan={[{ fungsi, args?, dari?, tebak? }]} siapkan? args? abiDari? tanpaSumber? ringkas? />`: jalankan panggilan opcode demi opcode, dengan kode, stack, memory, storage, dan gas. Optimizer-nya menyala (`runs` 200), sedangkan Lab dan Penjelajah tidak. `tebak` menahan tombol maju sebelum kartu yang disebut di `sebelum`. `ringkas` melipat pencocokan selector.
- `<Kuis soal={[{ tanya, pilihan: [{ teks, benar?, alasan }] }]} />`: pilihan ganda. Juga dipakai untuk "tebak dulu".
- `<Wawancara id tanya poin />`: pertanyaan terbuka. Poin jawaban terbuka setelah pelajar menulis.
- Dua blok kode bersebelahan: bungkus dengan `<div class="berdampingan">`, dengan baris kosong sebelum dan sesudah tiap blok kode.
- Tautan ke modul lain ditulis relatif, misalnya `[modul 11](../11-hyperevm/)`, karena di GitHub Pages situsnya ada di `/HyperLearn/`.
- Kotak "sudah paham" dan tautan modul berikutnya ditambahkan otomatis.

Lab bisa satu (`lab/tes.sol`) atau bertahap (`lab/1-nama/tes.sol`). Setiap folder lab berisi `awal.sol`, `solusi.sol`, `tes.sol`, `petunjuk.md`, dan minimal satu `salah-*.sol`.

## Mesin untuk `tes.ts`

Lab TypeScript selalu di subfolder (`lab/1-nama/tes.ts`) dengan isi yang sama, berakhiran `.ts`. `tes.ts` mengimpor kode pelajar dari `'./lab'` dan mengekspor `test_...()`, sinkron atau async, yang melempar `Error`. Kode diperiksa tipenya (`strict`), dimuat ulang untuk tiap tes, dan dihentikan sesudah 10 detik. Yang bisa diimpor hanya bagian `viem` dan `viem/accounts` yang tertulis di `src/mesin/viem-mini.txt`. Tidak ada `fetch` atau `WebSocket`, jadi `tes.ts` membuat tiruannya. Contohnya di `src/modules/00-uji-mesin/lab/ts/`.

## Mesin untuk `tes.sol`

Cheatcode Foundry yang tersedia: `vm.warp`, `vm.recordLogs`, `vm.getRecordedLogs`, serta `vm.mockCall`, `vm.mockCallRevert`, dan `vm.clearMockedCalls` untuk precompile `0x800` sampai `0x814` saja. Precompile yang gagal menghabiskan semua gas yang diberikan, seperti di mainnet. CoreWriter asli terpasang, tetapi aksinya hanya menerbitkan event. Waktu mulai 1798156800 (2026-12-25 00:00 UTC). WHYPE asli terpasang di `0x5555555555555555555555555555555555555555`. `import {...} from "@openzeppelin/contracts/..."` bisa dipakai di lab dan Penjelajah untuk folder `access`, `interfaces`, `token`, dan `utils`. Contoh pemakaiannya ada di `tes/mesin.test.ts`.

## Hemat konteks

Setiap giliran membaca ulang seluruh konteks, jadi isi yang besar dibayar berkali-kali.

- Cari dengan `grep -n`, lalu baca bagian yang perlu saja. Jangan membaca ulang file yang masih ada di konteks.
- Saat mengerjakan satu modul, jalankan tes modul itu saja: `npx vitest run tes/lab- -t "NN-nama"` untuk lab (Solidity dan TypeScript), `npx vitest run src/modules/NN-nama` untuk visual. `npm run cek` cukup sekali di akhir.
- Keluaran panjang disimpan ke file di scratchpad, lalu ambil bagian yang gagal.
- Gabungkan perintah yang tidak saling bergantung dalam satu giliran.
- Lead memeriksa laporan dan `git diff --stat` dulu, bukan membaca ulang semua hasil subagent.

## Aturan

- Kode tiga proyek portofolio ditulis pengguna. Claude hanya bertanya, memberi petunjuk, dan me-review.
- Setiap angka tentang Hyperliquid punya sumber dan tanggal di `brief.md`.
- Solidity dikunci di 0.8.39 dengan target Cancun, OpenZeppelin di 5.6.1. TypeScript di versi 6 karena `@astrojs/check` belum menerima versi 7.
- Mainnet hanya untuk membaca. Jangan pernah meminta private key atau seed phrase.
- Tanpa dependency baru kecuali benar-benar perlu, dan catat alasannya di `STATUS.md`.
- Pengguna meminta semua fase dieksekusi berurutan tanpa menunggu persetujuan per fase (2026-12-25). Tetap berhenti kalau ada status `terhambat`.
