# Rencana: web belajar Hyperliquid sampai siap kerja di web3

Status: dipakai sejak 25 Desember 2026. Progres pembangunan ada di [STATUS.md](STATUS.md).

## 1. Tujuan

**Untuk siapa:** satu orang, yaitu kamu. Sudah bisa Python, FastAPI, dan AI. Paham istilah perps tingkat dasar-menengah. Belum kuat di teknis staking. Solidity dari nol.

**Berhasil artinya:** kamu bisa melamar kerja web3 dengan portofolio yang kamu tulis sendiri dan bisa kamu jelaskan saat wawancara. Web ini tidak bisa menjamin diterima kerja. Yang bisa dijamin adalah bukti kemampuannya ada.

**Dianggap gagal kalau:**

- Webnya bagus, tetapi kamu cuma menonton dan tidak menulis kode.
- AI yang menulis kode portofoliomu.
- Kamu hanya bisa Hyperliquid dan tidak paham EVM secara umum.

**Tidak dibuat:** login, hosting publik, tampilan HP, leaderboard, sertifikat.

## 2. Apa yang diminta lowongan

Posting yang dibaca pada 25 Desember 2026. Sampelnya kecil, jadi ini petunjuk arah, bukan statistik.
Pada 27 Desember 2026 dua posting pertama sudah tutup, dan yang ketiga tidak pasti. Daftar yang lebih baru, 22 posting, ada di `src/modules/17-masuk-industri/brief.md`.

| Posting | Yang diminta | Dampak ke kurikulum |
|---|---|---|
| [Junior Smart Contract Developer, Chronicle Labs](https://cryptocurrencyjobs.co/engineering/chronicle-labs-smart-contract-developer/) (sudah ditutup) | Solidity, cara kerja dalam EVM, Foundry, fuzzing stateless/stateful, formal verification, pola pikir keamanan | Modul EVM dan testing harus dalam |
| [Senior Backend, integrasi Hyperliquid](https://freehire.me/jobs/senior-backend-engineer-hyperliquid-startup-talents-6ln5wgxa) (EMEA) | TypeScript, builder codes, HIP-3, precompile, HyperEVM, order book. Pengalaman kerja Hyperliquid tidak wajib, tetapi portofolio dinilai | Perlu TypeScript dan proyek integrasi |
| [Backend Engineer, Hyperliquid Labs](https://freehire.me/jobs/backend-engineer-hyperliquid-labs-rdkgpboo) (kantor Singapura) | Rust, systems engineering, tingkat competitive programming | Jalur terpisah, di luar rencana ini |

Kesimpulan:

1. **Python saja tidak cukup.** Posisi integrasi di atas meminta TypeScript, jadi TypeScript masuk kurikulum.
2. **Hyperliquid adalah spesialisasi, bukan satu-satunya bekal.** Fondasi EVM dan DeFi umum tetap wajib supaya pilihan kerjamu luas.
3. **Lowongan junior sering tetap meminta pengalaman.** Portofolio publik adalah cara menutup celah itu.
4. **Latar Python dan AI tetap keunggulan** untuk bot, data, dan otomasi. Hyperliquid punya Python SDK resmi.

## 3. Kurikulum

Pola setiap modul: **lihat, tebak, tulis, jalankan, rusak.** Modul ditutup dengan "jelaskan dengan kata-katamu sendiri", memakai pertanyaan gaya wawancara.

### Tahap 1: Fondasi

| # | Modul | Isi | Interaktif atau hasil |
|---|---|---|---|
| 1 | Peta Hyperliquid | Transaksi, gas, HyperBFT, HyperCore, HyperEVM | Klik satu aksi, lihat bagian mana yang bekerja |
| 2 | Order book dan perps | Ringkas untuk yang sudah kamu tahu. Fokus ke ALO/GTC/IOC, urutan aksi dalam blok, mark vs oracle, likuidasi | Simulator order book dan likuidasi, bisa memakai data HYPE asli |
| 3 | Staking dan HIP | Delegasi, kunci 1 hari, antrean 7 hari, vault, HIP-1 sampai HIP-4 | Simulasi keluar dari staking dan pemotongan stake operator HIP-3 |
| 4 | Solidity untuk orang Python | Tipe, state, function, visibility, mapping, struct, error | `HypeJar` v1. Kode Python dan Solidity berdampingan |
| 5 | HYPE masuk dan keluar | payable, receive, call, event, WHYPE | `HypeJar` v2 menyimpan HYPE di simulator |
| 6 | Token dan komposisi | interface, inheritance, ERC-20, ERC-4626, OpenZeppelin | Share untuk penabung |

### Tahap 2: Setara engineer EVM

| # | Modul | Isi | Interaktif atau hasil |
|---|---|---|---|
| 7 | Isi perut EVM | Opcode, stack, memory, storage layout, calldata, gas, delegatecall, proxy | Penelusur opcode langkah demi langkah |
| 8 | Pindah ke Foundry | forge, cast, anvil, test, fuzz, invariant, fork test | Mulai bekerja di laptop dan Git |
| 9 | Keamanan | Reentrancy, akses, pembulatan, manipulasi oracle, inflasi share | Bobol kontrakmu, tulis laporan temuan, lalu tambal |
| 10 | DeFi umum | AMM, lending, oracle, likuidasi | Buat AMM kecil. **Portofolio 1: kontrak dengan fuzz dan invariant test** |

### Tahap 3: Spesialis Hyperliquid

| # | Modul | Isi | Interaktif atau hasil |
|---|---|---|---|
| 11 | HyperEVM | Chain 999/998, Cancun, dua jenis blok, deploy | Lihat kontrak masuk blok kecil atau besar |
| 12 | Baca HyperCore | Read precompile, konversi desimal, kasus gagal | Panggil oracle asli, ubah hex jadi harga |
| 13 | Tulis ke HyperCore | CoreWriter, encoding, delay, aksi gagal, transfer Core dan EVM | Penyusun payload byte demi byte |
| 14 | API dan bot | Info/exchange endpoint, websocket, signing, builder codes. Python dulu, lalu TypeScript | **Portofolio 2: layanan integrasi Hyperliquid dalam TypeScript** |

### Tahap 4: Siap kerja

| # | Modul | Isi | Hasil |
|---|---|---|---|
| 15 | Frontend dApp | React, viem, wallet, status transaksi | Tampilan untuk vault |
| 16 | Proyek akhir | Deposit, share, oracle, order lewat CoreWriter, penanganan aksi gagal | **Portofolio 3: `HypeVault`**, dengan tes, dokumentasi, dan analisis risiko |
| 17 | Masuk industri | README, kontribusi open source, latihan wawancara dan take-home, CV | Simulasi wawancara dengan agent dan minimal satu kontribusi publik |

## 4. Pendekatan teknis

| Pilihan | Untung rugi | Keputusan |
|---|---|---|
| **Browser lalu Foundry** | Visual di awal, tools kerja nyata sejak modul 8 | **Dipilih** |
| Semua di browser | Paling visual, tetapi tidak membiasakan kerja nyata | Ditolak |
| Foundry dari awal | Paling mirip kerja nyata, tetapi eksekusi kode sulit divisualkan | Ditolak |

Keputusan rancangan (usulan saya):

- **Situs lokal**: Astro dengan komponen React, dijalankan di laptop. Desktop saja. Progress di localStorage dengan tombol ekspor.
- **Compiler**: solc 0.8.39 di web worker, `evmVersion: cancun`.
- **EVM**: `@ethereumjs/evm` dengan `customPrecompiles` untuk meniru HyperCore.
- **Tes**: fungsi `test...` dalam Solidity biasa yang gagal lewat revert. File yang sama bisa jalan di browser dan `forge test`.
- **Penelusur kode**: event langkah dari EVM, dipetakan ke baris kode lewat source map dan storage layout dari solc.
- **Struktur**: satu folder per modul berisi pelajaran, lab, dan simulasi.
- **Data asli**: RPC dan info API dibaca langsung dari browser.

## 5. Cara membangun

Subagents, tech stack, definition of done, dan fase ada di [blueprint-proyek.md](blueprint-proyek.md).

## 6. Temuan yang memengaruhi desain

Dicek langsung ke jaringan pada 25 Desember 2026:

- CoreWriter punya bytecode di mainnet dan testnet, walau sebagian sumber masih menulis "testnet only".
- Precompile oracle (`0x807`) dan nomor blok L1 (`0x809`) menjawab di kedua jaringan.
- RPC resmi dan info API bisa dipanggil dari browser.
- Biaya read precompile terukur 1000 + 33 × (input + output) byte lewat `eth_call`, sama di kedua jaringan. Docs menulis 2000 + 65 × (input + output). Bahan bagus untuk modul 12.
- solc 0.8.39 dan `@ethereumjs/evm` berjalan bersama di browser: compile pertama 0,65 detik, berikutnya 0,06 detik.

Dari dokumentasi dan sumber paket:

- Faucet USDC resmi mensyaratkan alamat yang pernah deposit di mainnet. Faucet HYPE pihak ketiga umumnya juga meminta saldo mainnet. Testnet jadi opsional.
- Solidity 0.9.0 sudah rilis, tetapi hyper-evm-lib (`^0.8.0`) dan OpenZeppelin (`^0.8.20`) belum menerimanya.
- Aksi CoreWriter tertunda sampai beberapa detik dan bisa gagal terpisah dari transaksi EVM. Akun harus sudah ada di HyperCore sebelum blok dibuat.
- Foundry sekarang bisa dipasang langsung dari PowerShell. WSL tidak wajib.

Belum dicek:

- Panduan merek dagang Hyperliquid belum dibaca. Web memakai identitas visual sendiri.

## 7. Batasan

- Bukan saran trading atau investasi.
- Web tidak pernah meminta seed phrase atau private key.
- Mainnet hanya untuk membaca. Transaksi hanya di simulator dan testnet.

## 8. Sumber

- [HyperEVM](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm), [dual-block](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm/dual-block-architecture), [interaksi HyperCore](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm/interacting-with-hypercore), [urutan waktu](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm/interaction-timings), [transfer Core dan EVM](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers)
- [Order book](https://hyperliquid.gitbook.io/hyperliquid-docs/hypercore/order-book), [likuidasi](https://hyperliquid.gitbook.io/hyperliquid-docs/trading/liquidations), [funding](https://hyperliquid.gitbook.io/hyperliquid-docs/trading/funding), [staking](https://hyperliquid.gitbook.io/hyperliquid-docs/hypercore/staking), [HIP](https://hyperliquid.gitbook.io/hyperliquid-docs/hyperliquid-improvement-proposals-hips), [builder codes](https://hyperliquid.gitbook.io/hyperliquid-docs/trading/builder-codes)
- [Faucet testnet](https://hyperliquid.gitbook.io/hyperliquid-docs/onboarding/testnet-faucet), [tools HyperEVM](https://hyperliquid.gitbook.io/hyperliquid-docs/builder-tools/hyperevm-tools)
- [hyper-evm-lib](https://github.com/hyperliquid-dev/hyper-evm-lib), [solc-js](https://github.com/argotorg/solc-js), [EthereumJS EVM](https://github.com/ethereumjs/ethereumjs-monorepo/tree/master/packages/evm), [instalasi Foundry](https://github.com/foundry-rs/book/blob/master/src/pages/introduction/installation.md), [perubahan Solidity 0.9.0](https://docs.soliditylang.org/en/latest/090-breaking-changes.html)
