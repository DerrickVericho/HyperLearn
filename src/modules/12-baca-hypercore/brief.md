# Brief modul 12: Baca HyperCore

Modul 11 memperkenalkan HyperEVM. Di modul ini pelajar membaca harga dan data HyperCore dari kontrak, lalu mengubah angka mentahnya menjadi harga dan jumlah yang benar. Kesulitannya ada di tiga tempat: nomor aset yang salah, desimal yang salah, dan panggilan yang gagal dengan cara yang tidak biasa. Dua kesalahan pertama tetap memberi angka, tanpa galat. Menulis ke HyperCore ada di modul 13.

`HL/` = https://hyperliquid.gitbook.io/hyperliquid-docs/

## Tujuan

Setelah modul ini pelajar bisa:

1. Memanggil oracle HyperCore dari Python dan dari Solidity, lalu membaca hex jawabannya tanpa pustaka.
2. Mengubah harga perp dan spot mentah menjadi harga berdesimal tetap, dengan `szDecimals` yang dibaca dari chain.
3. Membedakan index perp, index spot, nomor token, dan asset ID, dan tahu precompile mana meminta yang mana.
4. Menangani tiga keadaan secara terpisah: panggilan gagal, berhasil tanpa isi, dan harga nol. Pelajar juga bisa membatasi gas supaya satu aset buruk tidak menghabiskan semuanya.
5. Mengubah jumlah token antara satuan Core dan ERC-20, termasuk kasus HYPE dan token dengan selisih desimal negatif.
6. Menjelaskan kapan harga itu diambil, dan memilih oracle, mark, spot, atau bbo untuk satu keperluan dengan alasan.
7. Menguji pembaca HyperCore dengan tiruan dan dengan fork, serta tahu kesalahan mana yang hanya tertangkap fork.

**Hasil nyatanya:** kontrak `CoreReader` yang lulus tes di web, lalu dijalankan pelajar terhadap mainnet lewat fork.

| Di luar cakupan | Tempatnya |
|---|---|
| CoreWriter, transfer Core dan EVM, aksi gagal | modul 13. Di sini cukup disebut bahwa aksi belum terlihat di blok yang sama |
| Info API, exchange API, websocket | modul 14. Di sini cukup disebut sebagai cara lain membaca data yang sama |
| Dua jenis blok, chain ID, deploy | modul 11 |
| TWAP, manipulasi harga pool, heartbeat Chainlink | modul 9 dan 10, dirujuk saja |
| Saran membeli, menjual, atau memakai leverage | tidak dibahas |

## Keputusan rancangan

| Keputusan | Alasan |
|---|---|
| Mulai dari skrip Python 20 baris ke RPC asli | Pelajar fasih Python. Ia melihat bahwa jawabannya hanya 32 byte sebelum bertemu sintaks Solidity |
| Harga keluar dengan 8 desimal | Sama dengan feed BTC/USD Chainlink di modul 10, dan perkaliannya selalu bulat (`2 + szDecimals` atau `szDecimals`), jadi tidak ada pembulatan |
| Dua lab: harga, lalu jumlah token dan banyak harga | Desimal harga dan desimal jumlah adalah dua aturan yang berbeda. Digabung, pelajar akan mencampurnya |
| Tiga galat berbeda di lab 1 | Gagal berarti nomor aset salah. Kosong berarti jaringan atau alamat salah. Nol berarti aset tidak punya harga. Penyebab dan perbaikannya berbeda |
| Satu visual, `HexKeHarga`, dengan data rekaman dan tombol panggilan asli | Halaman bisa dipelajari tanpa internet. Kejadian gagal dan gas sudah ditunjukkan Penjelajah |
| Tidak memasang hyper-evm-lib di lab | Pelajar menulis yang dibungkus pustaka itu. Pustakanya disebut di bagian 11 sebagai pilihan kerja nyata |
| Alamat contoh memakai kontrak sistem atau tidak ada sama sekali | Tidak menampilkan akun orang |

## Fakta

"RPC" berarti `eth_call` ke `https://rpc.hyperliquid.xyz/evm` (mainnet) dan `https://rpc.hyperliquid-testnet.xyz/evm` (testnet). "Info API" berarti `https://api.hyperliquid.xyz/info`.

### Cara kerja read precompile

| Fakta | Sumber | Dicek |
|---|---|---|
| Read precompile ada di alamat mulai `0x0000000000000000000000000000000000000800`. Dipanggil dengan `staticcall`, input ABI tanpa selector | HL/for-developers/hyperevm/interacting-with-hypercore dan `L1Read.sol` di lampirannya | 2026-12-27 |
| Docs menulis "the testnet EVM provides read precompiles". Mainnet juga menjawab ke-21 alamatnya | HL/for-developers/hyperevm/interacting-with-hypercore, docs, lalu RPC | 2026-12-27 |
| `L1Read.sol` memuat 21 precompile, `0x800` sampai `0x814`. `0x815`, `0x816`, dan `0x8ff` kosong: panggilan berhasil dengan 0 byte | HL/for-developers/hyperevm/interacting-with-hypercore, L1Read.sol, RPC kedua jaringan | 2026-12-27 |
| `eth_getCode` untuk alamat precompile memberi `0x`. Karena itu pemeriksaan `code.length > 0` selalu menolak precompile yang sehat | Diuji: modul 8, RPC | 2026-12-25 |
| Input yang ditolak (aset atau token tidak ada, input kurang dari 32 byte, angka di atas `uint32`) membuat panggilan gagal, 0 byte, dan **semua gas yang diberikan habis**. Dengan `gas: 50000`, yang terpakai 50.000 | HL/for-developers/hyperevm/interacting-with-hypercore, docs, diukur lewat RPC kedua jaringan | 2026-12-27 |
| Lewat RPC langsung, kegagalan itu tampil sebagai `{"code":-32003,"message":"EVM error: PrecompileError"}` | Diuji: RPC | 2026-12-27 |
| Input kepanjangan diterima: 33 dan 64 byte tetap memberi harga BTC. Byte ekstra diabaikan, tetapi gasnya dihitung. `0x809` juga menerima data | Diuji: RPC mainnet | 2026-12-27 |
| Akun yang belum pernah ada tidak membuat gagal: `coreUserExists` 0, `withdrawable` 0, `spotBalance` 0, `position` 0 dengan `leverage` 20 | Diuji: RPC mainnet, akun tanpa riwayat | 2026-12-27 |
| Biaya terukur `1000 + 33 x (byte input + byte output)`. Cukup tepat di angka itu, gagal dengan 1 gas kurang. Diuji pada 12 precompile di kedua jaringan. Docs menulis `2000 + 65 x (input + output)` | Diuji: RPC dengan batas gas di `staticcall`, docs yang sama | 2026-12-27 |
| Alamat precompile selalu hangat, jadi `staticcall`-nya 100 gas. Alamat kosong `0x815` dingin, 2.600 gas | Diuji: RPC | 2026-12-27 |

### Tiga nomor yang tidak boleh tertukar

| Fakta | Sumber | Dicek |
|---|---|---|
| HYPE di mainnet: perp 159, token 150, pasangan spot HYPE/USDC 107, asset ID spot 10107. Di testnet: perp 135, token 1105, spot 1035 | HL/for-developers/api/asset-ids, info API `meta` dan `spotMeta` | 2026-12-27 |
| Spot 150 adalah USDE, bukan HYPE. `spotPx(150)` = `999800` = 0,9998 dolar | Diuji: RPC mainnet | 2026-12-27 |
| Harga perp dan `perpAssetInfo` memakai **index perp**. Untuk perp HIP-3 indexnya `dex x 10000 + urutan`, tanpa tambahan 100000 yang ada di asset ID | Diuji: RPC: `oraclePx(10107)` = 37,979 cocok dengan `xyz:SOXL`, `oraclePx(110000)` gagal | 2026-12-27 |
| `bbo` memakai **asset ID**: 10107 berarti HYPE/USDC, dan 110000 berarti `xyz:XYZ100` | Diuji: RPC | 2026-12-27 |
| Jadi `oraclePx(10107)` = `379790` (saham SOXL) dan `bbo(10107)` = `69822000, 69823000` (HYPE). Dua-duanya berhasil | Diuji: RPC mainnet blok 54957651 | 2026-12-27 |
| Perp 0 di testnet adalah SOL. `oraclePx(0)` = `602450`. Dengan rumus BTC hasilnya 60.245, padahal BTC 49.450,5 pada saat yang sama. Angka salahnya terlihat wajar | Diuji: RPC testnet blok 73304974 | 2026-12-27 |

### Desimal

| Fakta | Sumber | Dicek |
|---|---|---|
| Harga perp dibagi `10^(6 - szDecimals)`, harga spot dibagi `10^(8 - szDecimals token dasar)` | HL/for-developers/hyperevm/interacting-with-hypercore, cocok dengan info API | 2026-12-27 |
| Harga paling banyak 5 angka penting, dan paling banyak `6 - szDecimals` (perp) atau `8 - szDecimals` (spot) desimal | HL/for-developers/api/tick-and-lot-size | 2026-12-27 |
| `evmExtraWeiDecimals` = desimal ERC-20 dikurangi `weiDecimals`, antara -2 dan 18. Sisa yang tidak bulat saat pindah ke Core dibakar | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers | 2026-12-27 |
| **HYPE di mainnet:** `tokenInfo(150)` memberi `evmContract` nol dan `evmExtraWeiDecimals` **0**, padahal HYPE di EVM 18 desimal dan di Core 8, jadi selisih sebenarnya 10. Testnet memberi 10. hyper-evm-lib menulis 10 langsung di kode | Diuji: RPC kedua jaringan, `HLConversions.sol` | 2026-12-27 |
| `evmContract` milik USDC (token 0) adalah `0x6b9e773128f453f5c2c60935ee2de2cbc5390a24`, kontrak deposit, bukan ERC-20 USDC. USDC-nya `0xb88339CB7199b77E23DB6E890353E22632Ba630f` | Diuji: RPC, `HLConstants.sol` | 2026-12-27 |
| Harga oracle dan spot token yang sama bisa punya `szDecimals` berbeda: SOL perp 2, USOL spot 3 | Diuji: RPC | 2026-12-27 |

### Waktu

| Fakta | Sumber | Dicek |
|---|---|---|
| "The values are guaranteed to match the latest HyperCore state at the time the EVM block is constructed." | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-27 |
| Pada blok L1 yang memuat blok EVM, urutannya: blok L1 dibangun, blok EVM dibangun, transfer EVM ke Core diproses, lalu aksi CoreWriter diproses | HL/for-developers/hyperevm/interaction-timings | 2026-12-27 |
| Maka semua transaksi dalam satu blok EVM melihat harga yang sama, dan aksi CoreWriter dari blok itu belum terlihat. README hyper-evm-lib menulis hal yang sama | Turunan: kesimpulan dari dua baris di atas, README | 2026-12-27 |
| `eth_call` selalu membaca state HyperCore terbaru. Nomor blok lama tidak dipakai, dan `0x809` naik di dalam satu blok EVM yang sama (54957682: 1272268495 sampai 1272268505) | Diuji: RPC mainnet | 2026-12-27 |
| Nomor blok L1 naik sekitar 13 per detik | Diuji: RPC mainnet, 16 sampel dalam 22 detik | 2026-12-27 |
| Oracle dan mark diperbarui kira-kira tiap 3 detik | HL/trading/robust-price-indices, terlihat juga di sampel RPC | 2026-12-27 |

### Arti tiap harga

| Fakta | Sumber | Dicek |
|---|---|---|
| Oracle: median berbobot dari harga spot beberapa bursa, dihitung tiap validator, lalu digabung menurut stake. Dipakai untuk funding | HL/hypercore/oracle | 2026-12-27 |
| Mark: median dari tiga harga (oracle ditambah rata-rata selisih, buku perp Hyperliquid, dan perp di bursa lain). Dipakai untuk margin dan likuidasi | HL/trading/robust-price-indices | 2026-12-27 |
| Oracle untuk aset yang likuiditas spot utamanya di luar Hyperliquid (contoh docs: BTC) tidak memakai harga spot Hyperliquid. Untuk aset yang likuiditas utamanya di Hyperliquid (contoh docs: HYPE), sumber luar tidak dipakai sampai likuiditasnya cukup. Oracle dengan kurang dari 3 sumber ditambah harga perp luar berbobot 1 | HL/hypercore/oracle | 2026-12-27 |
| `spotPx` sama dengan `markPx` spot di info API, bukan harga tengah. HYPE/USDT0 tetap 69,974 selama tiga pembacaan, sementara harga tengahnya 69,8585 | Diuji: RPC dan info API `spotMetaAndAssetCtxs` | 2026-12-27 |
| Tidak ada precompile yang memberi tahu kapan harga terakhir diperbarui | HL/for-developers/hyperevm/interacting-with-hypercore, L1Read.sol | 2026-12-27 |

### Alat uji

| Fakta | Sumber | Dicek |
|---|---|---|
| `forge test --fork-url` 1.11.0 meneruskan seluruh `0x800` sampai `0x8ff` ke RPC, selalu blok terbaru. Dua belas precompile dicoba dan semuanya menjawab dengan gas yang benar | https://github.com/foundry-rs/foundry/pull/19241, dijalankan | 2026-12-27 |
| Batas permintaan RPC menghentikan tes fork dengan `database error ... HTTP error 429`. Kontrak tidak melihatnya sebagai panggilan gagal | https://github.com/foundry-rs/foundry/pull/19241, sumber Foundry `hyperevm.rs`, dan diuji dengan proxy lokal yang menjawab 429 | 2026-12-27 |
| Tanpa fork, `staticcall` ke `0x807` berhasil dengan 0 byte | Diuji: forge 1.11.0, dijalankan | 2026-12-27 |
| `vm.mockCall(alamat, data, jawaban)` berjalan di alamat precompile. Data yang tidak ditiru memberi jawaban 0 byte. Sesudah `mockCall`, `code.length` alamat itu menjadi 1 | Diuji: dijalankan | 2026-12-27 |
| `vm.mockCallRevert(alamat, data, "")` membuat panggilan gagal, tetapi hanya memakai sekitar 450 gas, tidak menghabiskan semuanya | Diuji: dijalankan | 2026-12-27 |
| `vm.etch(alamat, hex"fe")` meniru precompile yang gagal dan menghabiskan gas (50.000 dari 50.000) | Diuji: dijalankan | 2026-12-27 |
| Simulator hyper-evm-lib memasang kontrak tiruan di `0x800` sampai `0x813` dengan `vm.etch`, menyimpan saldo dan harga, dan menjalankan aksi CoreWriter saat `CoreSimulatorLib.nextBlock()`. Data yang tidak diisi diambil lewat `vm.rpc` | https://github.com/hyperliquid-dev/hyper-evm-lib, sumbernya, dibaca saja | 2026-12-27 |
| Simulator itu mendaftarkan perp HYPE di index 150 saat luring, padahal di mainnet 159 | https://github.com/hyperliquid-dev/hyper-evm-lib, `CoreSimulatorLib.sol` | 2026-12-27 |
| RPC kedua jaringan mengirim `access-control-allow-origin: *` untuk `OPTIONS` dan `POST`, jadi bisa dipanggil dari browser | Diuji: header HTTP | 2026-12-27 |
| Batas RPC resmi 100 permintaan per menit per IP | HL/for-developers/api/rate-limits-and-user-limits | 2026-12-27 |

## Angka rujukan

Gas terukur (tanpa 100 gas `STATICCALL`):

| Precompile | Input | Output | Gas |
|---|---|---|---|
| `0x809` | 0 | 32 | 2.056 |
| `0x806`, `0x807`, `0x808`, `0x810` | 32 | 32 | 3.112 |
| `0x80e` | 32 | 64 | 4.168 |
| `0x814` | 32 | 96 | 5.224 |
| `0x801` | 64 | 96 | 6.280 |
| `0x800` | 64 | 160 | 8.392 |
| `0x80b` (`@107`) | 32 | 192 | 8.392 |
| `0x80a` (BTC) | 32 | 256 | 10.504 |
| `0x80c` (HYPE mainnet) | 32 | 512 | 18.952 |
| `0x80c` (HYPE testnet, lebih banyak pasangan) | 32 | 1.152 | 40.072 |

### Daftar lengkap

Tipe dari `L1Read.sol`. Kolom satuan dicocokkan dengan info API, kecuali yang ditandai "docs saja".

| Alamat | Fungsi | Output | Satuan |
|---|---|---|---|
| `0x800` | `position(address, uint16 perp)` | `int64 szi, uint64 entryNtl, int64 isolatedRawUsd, uint32 leverage, bool isIsolated` | `szi` / 10^szDecimals, `entryNtl` / 10^6 |
| `0x801` | `spotBalance(address, uint64 token)` | `uint64 total, uint64 hold, uint64 entryNtl` | `total` / 10^weiDecimals, `entryNtl` / 10^8 |
| `0x802` | `userVaultEquity(address user, address vault)` | `uint64 equity, uint64 lockedUntilTimestamp` | docs saja. Alamat yang bukan vault membuat gagal |
| `0x803` | `withdrawable(address)` | `uint64` | / 10^6 dolar |
| `0x804` | `delegations(address)` | array `address validator, uint64 amount, uint64 lockedUntilTimestamp` | HYPE / 10^8, waktu milidetik |
| `0x805` | `delegatorSummary(address)` | `uint64 delegated, undelegated, totalPendingWithdrawal, nPendingWithdrawals` | HYPE / 10^8 |
| `0x806` | `markPx(uint32 perp)` | `uint64` | / 10^(6 - szDecimals) |
| `0x807` | `oraclePx(uint32 perp)` | `uint64` | / 10^(6 - szDecimals) |
| `0x808` | `spotPx(uint32 spot)` | `uint64` | / 10^(8 - szDecimals token dasar) |
| `0x809` | `l1BlockNumber()` | `uint64` | nomor blok HyperCore |
| `0x80a` | `perpAssetInfo(uint32 perp)` | `string coin, uint32 marginTableId, uint8 szDecimals, uint8 maxLeverage, bool onlyIsolated` | |
| `0x80b` | `spotInfo(uint32 spot)` | `string name, uint64[2] tokens` | `tokens[0]` dasar, `tokens[1]` quote |
| `0x80c` | `tokenInfo(uint32 token)` | `string name, uint64[] spots, uint64 deployerTradingFeeShare, address deployer, address evmContract, uint8 szDecimals, uint8 weiDecimals, int8 evmExtraWeiDecimals` | |
| `0x80d` | `tokenSupply(uint32 token)` | `uint64 maxSupply, totalSupply, circulatingSupply, futureEmissions`, lalu array `address user, uint64 balance` | / 10^weiDecimals |
| `0x80e` | `bbo(uint32 asset)` | `uint64 bid, uint64 ask` | sama dengan harga perp atau spot |
| `0x80f` | `accountMarginSummary(uint32 dex, address user)` | `int64 accountValue, uint64 marginUsed, uint64 ntlPos, int64 rawUsd` | / 10^6 dolar |
| `0x810` | `coreUserExists(address)` | `bool` | |
| `0x811` | `borrowLendUserState(address, uint64 token)` | dua pasang `uint64 basis, uint64 value` | docs saja. Gagal untuk semua akun yang dicoba |
| `0x812` | `borrowLendReserveState(uint64 token)` | `uint64 borrowYearlyRateBps, supplyYearlyRateBps, balance, utilizationBps, oraclePx, ltvBps, totalSupplied, totalBorrowed` | gagal kalau token tidak punya pasar pinjaman |
| `0x813` | `position2(address, uint32 perp)` | sama dengan `0x800` | untuk index perp di atas 65.535 |
| `0x814` | `outcomeStatus(uint32 outcome)` | `uint8 status, uint64 settledValue, uint32 question` | status 0 tidak ada, 1 aktif, 2 selesai, 3 selesai dan dipangkas |

hyper-evm-lib di branch `main` belum memuat `0x814`, dan tidak menyediakan pembungkus untuk `0x800` (ia memakai `0x813`). Sumber: https://github.com/hyperliquid-dev/hyper-evm-lib, 2026-12-27.

Potret mainnet, blok EVM 54957651, blok L1 1272268068, 2026-12-26 19:39:48 UTC:

| Perp | Index | szDecimals | Oracle mentah | Oracle | Mark mentah | Mark | BBO mentah |
|---|---|---|---|---|---|---|---|
| BTC | 0 | 5 | 494620 | 49.462,0 | 494440 | 49.444,0 | 494430, 494440 |
| ETH | 1 | 4 | 158011 | 1.580,11 | 157940 | 1.579,40 | 157930, 157940 |
| SOL | 5 | 2 | 602650 | 60,265 | 602430 | 60,243 | 602430, 602440 |
| DOGE | 12 | 0 | 49195 | 0,049195 | 49166 | 0,049166 | 49172, 49175 |
| kPEPE (1.000 PEPE) | 15 | 0 | 3875 | 0,003875 | 3871 | 0,003871 | 3870, 3871 |
| HYPE | 159 | 2 | 698235 | 69,8235 | 698180 | 69,818 | 698180, 698190 |

| Spot | Index | Token dasar | szDecimals | weiDecimals | extra | spotPx mentah | Harga | BBO mentah |
|---|---|---|---|---|---|---|---|---|
| PURR/USDC | 0 | 1 | 0 | 5 | 13 | 7591700 | 0,075917 | 7591700, 7600400 |
| HYPE/USDC | 107 | 150 | 2 | 8 | 0 (nyatanya 10) | 69822000 | 69,822 | 69822000, 69823000 |
| UBTC/USDC | 142 | 197 | 5 | 10 | -2 | 49427000 | 49.427 | 49427000, 49428000 |
| USDE/USDC | 150 | 235 | 2 | 8 | 10 | 999800 | 0,9998 | 999800, 1000000 |
| UETH/USDC | 151 | 221 | 4 | 9 | 9 | 15792000 | 1.579,2 | 15791000, 15792000 |
| USOL/USDC | 156 | 254 | 3 | 8 | 1 | 6022100 | 60,221 | 6021700, 6022100 |
| USDT0/USDC | 166 | 268 | 2 | 8 | -2 | 999360 | 0,99936 | 999360, 999420 |
| HYPE/USDT0 | 207 | 150 | 2 | 8 | 0 (nyatanya 10) | 69974000 | 69,974 USDT0 | 69719000, 69998000 |

Hasil menjalankan draf proyek lewat fork (forge 1.11.0, 2026-12-27):

| Yang dijalankan | Hasil |
|---|---|
| Solusi, fork mainnet sekitar blok 54958212 | 4 dari 4 tes lulus |
| Kerangka yang dibagikan | 1 lulus, 3 dilewati |
| `perp-pakai-rumus-spot` / `spot-pakai-rumus-perp` / `desimal-btc` / `cek-kode` | 2 / 1 / 1 / 2 tes gagal |
| Solusi, fork testnet blok 73305484 | 3 gagal, 1 lulus. Pesan pertama `SOL != BTC` |
| Tes perp 99999 | memakai sekitar 1,04 miliar gas, yaitu batas tes forge, karena precompile menghabiskan gas |

## Urutan pelajaran

| # | Bagian | Gagasan utama |
|---|---|---|
| 1 | Panggil oracle dari Python | `eth_call` ke `0x…0807` dengan 32 byte nol memberi 32 byte. Angkanya `494620`, bukan harga. Tebak dulu berapa harganya |
| 2 | Precompile: alamat tanpa kontrak | Node yang menjawab, bukan bytecode. Input tanpa selector, beda dari modul 7. `code.length` 0. Tabel tujuh precompile yang dipakai di modul ini, daftar lengkap dilipat |
| 3 | Dari hex ke harga | `6 - szDecimals` untuk perp, `8 - szDecimals` token dasar untuk spot. Visual `HexKeHarga` |
| 4 | Empat nomor untuk satu aset | HYPE adalah perp 159, token 150, spot 107, dan asset ID 10107. Nomor yang salah sering tetap menjawab |
| 5 | Memanggilnya dari Solidity | `staticcall` tingkat rendah, `(bool, bytes)`, Penjelajah. Tiga keadaan: gagal, kosong, nol. Yang gagal menghabiskan gas |
| 6 | Jawaban berisi struct | `perpAssetInfo` dan `tokenInfo` di-decode sebagai struct. **Lab 1** |
| 7 | Kapan harga itu diambil | Harga dibekukan saat blok EVM dibangun. Semua transaksi di blok itu melihat angka yang sama |
| 8 | Harga mana untuk apa | Oracle, mark, spot, dan bbo menjawab pertanyaan berbeda. Menurut docs, sumber oracle HYPE berbeda dari BTC |
| 9 | Jumlah token punya desimal sendiri | `weiDecimals` ditambah `evmExtraWeiDecimals`. Pengecualian HYPE. Sisa yang hilang |
| 10 | Membaca banyak aset sekaligus | Batas gas per panggilan dan aturan 63/64. **Lab 2** |
| 11 | Menguji pembaca HyperCore | Tiruan menguji logika. Fork menguji anggapan tentang chain. **Proyek fork** |
| 12 | Wawancara | |

Bagian 7, 8, dan 11 singkat, masing-masing paling banyak sekitar 250 kata. Setiap bagian dibuka dengan masalah, bukan definisi.

## Istilah dan sintaks saat pertama muncul

| Istilah | Penjelasan | Bagian |
|---|---|---|
| precompile | Alamat yang dijawab langsung oleh program node, tidak punya bytecode. Ethereum memakainya untuk operasi kriptografi. HyperEVM memakainya juga untuk membaca HyperCore | 2 |
| `address(0x807)` | Angka diubah menjadi alamat 20 byte, sama dengan `0x0000…0807` | 2 |
| `szDecimals` | Jumlah desimal terkecil untuk ukuran pesanan aset itu. Hyperliquid juga memakainya untuk menentukan skala harga | 3 |
| oracle / mark | Oracle: harga acuan dari validator. Mark: harga yang dipakai Hyperliquid untuk margin dan likuidasi | 3, rinci di 8 |
| index perp, index spot, nomor token, asset ID | Lihat contoh hitungan bagian 4 | 4 |
| HIP-3 | Perp yang dibuat pihak luar di Hyperliquid, dengan nomor dex sendiri | 4 |
| `staticcall` | Panggilan baca saja. Mengembalikan `(bool success, bytes memory answer)` dan tidak meneruskan galat sendiri | 5 |
| `{gas: 50_000}` | Batas gas untuk satu panggilan. Garis bawah di angka hanya pemisah | 5 |
| `internal` pada fungsi, `_read` | Hanya bisa dipanggil dari dalam kontrak | 6 |
| `abi.decode(answer, (PerpAssetInfo))` | Membaca bytes menurut bentuk struct. Struct yang memuat `string` diawali satu kata offset `0x20`, jadi tidak sama dengan men-decode isinya satu per satu | 6 |
| `uint64[2]` dan `uint64[]` | Panjang tetap, ditulis langsung. Panjang bebas, diawali offset dan panjang | 6 |
| `weiDecimals` | Desimal jumlah token di HyperCore | 9 |
| `evmExtraWeiDecimals`, `int8` | Desimal ERC-20 dikurangi `weiDecimals`. Bisa negatif, jadi tipenya bertanda | 9 |
| `uint8(-extra)` | Balik tandanya dulu, baru ubah tipenya. `uint8(extra)` dengan `extra = -2` menghasilkan 254, tanpa galat | 9 |
| `SafeCast.toUint64` | Revert kalau angkanya tidak muat. `uint64(x)` memotong diam-diam | 9 |
| dust | Sisa yang tidak cukup untuk satu satuan tujuan | 9 |
| `continue` | Lanjut ke putaran berikutnya, sama dengan Python | 10 |
| `vm.mockCall`, `vm.mockCallRevert`, `vm.etch` | Memalsukan jawaban, memalsukan kegagalan, dan memasang bytecode di satu alamat | 11 |
| `assertApproxEqRel(a, b, 0.02e18)` | Lulus kalau selisihnya paling banyak 2%. `1e18` berarti 100% | 11 |

## Contoh hitungan per bagian

### Bagian 1: skrip

Sudah dijalankan ke mainnet pada 2026-12-27 dan mencetak `494960 5 49496.0`. Tampilkan keluaran ini, dengan catatan bahwa hasil pelajar akan berbeda. Baris `info` dan `sz_decimals` baru dijelaskan di bagian 3, jadi di bagian 1 pakai versi yang berhenti di `print(raw)`.

```python
import json, urllib.request

RPC = "https://rpc.hyperliquid.xyz/evm"

def read(precompile: int, index: int) -> bytes:
    call = {"to": f"0x{precompile:040x}", "data": f"0x{index:064x}"}
    body = {"jsonrpc": "2.0", "id": 1, "method": "eth_call", "params": [call, "latest"]}
    req = urllib.request.Request(RPC, json.dumps(body).encode(), {"Content-Type": "application/json"})
    answer = json.load(urllib.request.urlopen(req, timeout=10))
    if "error" in answer:
        raise RuntimeError(answer["error"]["message"])
    return bytes.fromhex(answer["result"][2:])

raw = int.from_bytes(read(0x807, 0), "big")
info = read(0x80a, 0)
sz_decimals = int.from_bytes(info[96:128], "big")
print(raw, sz_decimals, raw / 10 ** (6 - sz_decimals))
```

`read(0x807, 99999)` memberi `RuntimeError: EVM error: PrecompileError`.

### Bagian 2: input dengan dan tanpa selector

| | Fungsi biasa `oraclePx(0)` | Precompile |
|---|---|---|
| Byte yang dikirim | 4 byte selector + 32 byte = 36 | 32 |
| Di Solidity | `abi.encodeCall` atau `abi.encodeWithSelector` | `abi.encode(uint32(0))` |

`abi.encodePacked(uint32(0))` hanya 4 byte, jadi precompile gagal. Dengan selector di depan, angka yang terbaca bukan 0 dan jauh di atas `uint32`, jadi juga gagal.

Tabel singkat bagian 2 memuat `0x806`, `0x807`, `0x808`, `0x80a`, `0x80b`, `0x80c`, dan `0x80e`. Sisanya, dari tabel "Daftar lengkap", masuk `<details>`.

### Bagian 3: harga

Pakai potret di Fakta. Contoh yang dikerjakan penuh adalah BTC: `0x078c1c` = 494620, `szDecimals` 5, `494620 / 10^(6-5)` = 49.462,0. Contoh spot: HYPE 107, `0x04296630` = 69822000, `69822000 / 10^(8-2)` = 69,822.

Dalam satuan 8 desimal: perp `mentah x 10^(2 + szDecimals)`, spot `mentah x 10^szDecimals`. BTC `494620 x 10^7` = 4.946.200.000.000.

### Bagian 4: nomor

| Precompile | Nomor yang diminta | HYPE mainnet |
|---|---|---|
| `0x806`, `0x807`, `0x80a` | index perp | 159 |
| `0x808`, `0x80b` | index spot | 107 |
| `0x80c`, `0x801` | nomor token | 150 |
| `0x80e` | asset ID | 159 untuk perp, 10107 untuk spot |

Tiga jebakan yang ditunjukkan dengan angka:

| Kode | Yang dikira | Yang didapat |
|---|---|---|
| `spotPx(150)` | HYPE | USDE, 999800 = 0,9998 |
| `oraclePx(10107)` | HYPE spot | saham SOXL di dex HIP-3, 379790 = 37,979 |
| `oraclePx(0)` di testnet | BTC | SOL, 602450. Dengan rumus BTC hasilnya 60.245, dan itu terlihat wajar |

Kesimpulannya: baca `coin` dari `0x80a` saat deploy atau di tes, jangan mengandalkan nomor dari jaringan lain.

### Bagian 5: tiga keadaan

| Keadaan | Contoh | `success` | Panjang | Gas dari batas 50.000 | Artinya |
|---|---|---|---|---|---|
| Gagal | `oraclePx(99999)` | false | 0 | 50.000 | nomor aset atau bentuk input salah |
| Kosong | alamat `0x815`, atau `0x807` di jaringan yang bukan HyperEVM | true | 0 | kecil | tidak ada yang menjawab |
| Nol | aset tanpa harga | true | 32 | 3.112 | berhasil, tetapi angkanya tidak boleh dipakai |

Tulis jujur: `abi.decode` dari bytes kosong memang revert, tetapi tanpa sebab. Galat sendiri memberi tahu apa yang salah. `interface` Solidity tidak bisa dipakai, karena compiler selalu menambahkan selector.

### Bagian 6: isi `perpAssetInfo(0)`

Delapan kata, 256 byte:

| Kata | Isi | Arti |
|---|---|---|
| 0 | `0x20` | struct mulai di byte 32 |
| 1 | `0xa0` | `coin` mulai 160 byte sesudah awal struct |
| 2 | `0x38` | marginTableId 56 |
| 3 | `0x05` | szDecimals 5 |
| 4 | `0x28` | maxLeverage 40 |
| 5 | `0x00` | onlyIsolated false |
| 6 | `0x03` | panjang `coin` |
| 7 | `425443…` | "BTC" |

Ini menjelaskan `info[96:128]` di skrip bagian 1.

### Bagian 7: waktu

Urutan dalam blok L1 yang memuat blok EVM: blok L1, blok EVM, transfer EVM ke Core, aksi CoreWriter. Contoh dengan angka karangan, beri label "contoh": saat blok EVM 1000 dibangun oracle BTC 49.462. Transaksi pertama dan terakhir di blok 1000 sama-sama membaca 49.462. Pesanan yang dikirim lewat CoreWriter di blok 1000 belum terlihat di blok 1000.

Tiga akibat:

1. Transaksi yang kamu simulasikan pada 49.462 bisa dieksekusi pada harga lain. Pakai batas harga atau batas selisih dari pemanggil, seperti `minAmountOut` di modul 10.
2. Tidak ada `updatedAt` seperti di Chainlink. `0x809` naik terus walaupun harga satu aset tidak berubah, jadi tidak bisa dipakai sebagai umur harga.
3. `eth_call` ke blok lama tetap memberi harga sekarang. Harga lama tidak bisa dibaca ulang lewat RPC ini.

### Bagian 8: harga mana

| Harga | Menjawab | Kekuatan | Kelemahan |
|---|---|---|---|
| Oracle `0x807` | berapa harga acuan aset ini | dari banyak bursa, digabung validator, tidak memakai pasar Hyperliquid untuk aset seperti BTC | diperbarui sekitar 3 detik sekali. Untuk HYPE, bursa luar tidak dipakai sampai likuiditasnya cukup |
| Mark `0x806` | pada harga berapa Hyperliquid menghitung margin posisi | median tiga masukan. Pakai ini kalau kontrak perlu meniru likuidasi Hyperliquid | bisa berbeda dari harga spot token yang kamu simpan |
| Spot `0x808` | harga terakhir pasangan spot ini | untuk token yang tidak punya perp | pasar tipis bisa digeser, dan harganya bisa diam. HYPE/USDT0 69,974 saat harga tengahnya 69,8585, selisih 0,17% |
| BBO `0x80e` | pada harga berapa orang bersedia membeli dan menjual sekarang | menunjukkan lebar pasar | hanya puncak buku, tanpa jumlah. Pesanannya bisa ditarik |

Hubungkan ke modul 9 dan 10: harga HyperCore tidak bisa digeser di dalam transaksi EVM yang membacanya, jadi serangan flash loan ke pool tidak berlaku langsung. Pesanan di pasar tipis sebelum blok EVM masih bisa menggesernya. Kalimat kedua adalah kesimpulan dari urutan blok, bukan kutipan docs.

Latihan berpikir (jangan beri satu jawaban benar): pasar pinjaman menerima UBTC sebagai jaminan. Oracle BTC tidak akan turun kalau UBTC lepas dari BTC. `spotPx` UBTC akan turun, tetapi pasarnya lebih kecil. Pilihan umum: pakai yang lebih rendah, dan berhenti kalau selisihnya melewati batas.

### Bagian 9: jumlah

`desimal ERC-20 = weiDecimals + evmExtraWeiDecimals`.

| Token | weiDecimals | extra | ERC-20 | Contoh |
|---|---|---|---|---|
| HYPE | 8 | 10, walaupun mainnet menjawab 0 | 18 | 1,234567891234567891 HYPE = 1234567891234567891 di EVM = 123456789 di Core, sisa 1234567891 |
| UETH | 9 | 9 | 18 | 2 UETH = 2 x 10^18 = 2.000.000.000 di Core |
| USOL | 8 | 1 | 9 | 1234567895 di EVM = 123456789 di Core, sisa 5 |
| UBTC | 10 | -2 | 8 | 0,5 UBTC = 50.000.000 di EVM = 5.000.000.000 di Core |
| USDT0 | 8 | -2 | 6 | 25 USDT0 = 25.000.000 di EVM = 2.500.000.000 di Core |

Arah sebaliknya, UBTC: 12345 satuan Core = 123 satuan EVM, sisa 45.

Memakai extra 0 untuk HYPE membuat 1 HYPE terbaca sebagai 10 miliar HYPE. Sisa saat pindah ke Core dibakar, jadi kontrak harus menghitungnya sebelum mengirim (dipakai lagi di modul 13).

### Bagian 10: gas

Satu harga perp butuh `3.112 + 10.504` gas ditambah 2 x 100 untuk `STATICCALL`, yaitu 13.816, belum termasuk kode kontraknya. Dengan rumus docs, bagian precompile-nya 6.160 + 20.720. Kontrak tidak boleh bergantung pada angka gas yang pas: beri batas longgar, di lab 50.000.

Tanpa batas, precompile yang gagal menerima 63/64 sisa gas dan menghabiskannya. Dengan sisa 3.000.000 (satu blok kecil), yang hilang 2.953.125 dan yang tersisa 46.875. Dengan batas, yang hilang 50.000.

## Penjelajah

Bagian 5. Kode di `contoh/PrecompileReader.sol`. Pakai `<Penjelajah kode={…} kontrak="PrecompileReader" potret client:only="react" />`. Prop `potret` membuat precompile menjawab dengan rekaman mainnet blok 54957651. Isian hanya menerima angka desimal.

| Langkah | Panggil | Hasil |
|---|---|---|
| 1 | `oraclePx(0)` | success true, 32 byte, 494620, gas 3721 |
| 2 | `oraclePx(159)` | 698235 |
| 3 | `spotPx(107)` | 69822000 |
| 4 | `spotPx(150)`, tebak dulu | 999800. Ini USDE |
| 5 | `oraclePx(10107)` lalu `bbo(10107)` | 379790, lalu 64 byte dan 69822000. Nomor sama, aset berbeda |
| 6 | `oraclePx(99999)`, tebak dulu | success false, 0 byte, gas 50540 |
| 7 | `emptyAddress(0)` | success **true**, 0 byte, gas 3040 |
| 8 | `codeLength()` | 0 |

Gas di sini mencakup biaya `STATICCALL` dan penyalinan memori dengan optimizer mati, jadi sedikit di atas tabel Fakta.

## Kuis

| # | Bagian | Pertanyaan | Benar | Salah dan alasannya |
|---|---|---|---|---|
| 1 | 1, tebak dulu | Jawabannya `494620`. Berapa harga BTC? | Belum bisa diketahui tanpa `szDecimals` | "494.620 dolar": mengabaikan skala. "49,4620 dolar": memakai 4 desimal seperti di banyak API |
| 2 | 2 | Mengapa `require(ORACLE_PX.code.length > 0)` salah? | Precompile tidak punya bytecode, jadi selalu menolak | "Karena boros gas": benar sedikit, tetapi bukan masalahnya. "Karena alamatnya tidak ada": alamatnya menjawab |
| 3 | 3 | ETH perp `158011`, `szDecimals` 4. Harganya? | 1.580,11 | 15.801,1: memakai `szDecimals` BTC. 15,8011: memakai rumus spot |
| 4 | 4 | `oraclePx(0)` di testnet dibaca dengan rumus BTC, hasilnya 60.245. Apa yang salah? | Perp 0 di testnet adalah SOL | "Harga testnet memang beda": BTC testnet 49.450,5 pada saat itu. "Precompile rusak": ia menjawab benar untuk aset yang diminta |
| 5 | 5 | Kontrak dites di forge lokal tanpa fork. `staticcall` ke `0x807` memberi `success = true`. Artinya? | Belum tentu ada jawaban. Periksa panjangnya | "Oracle berjalan": alamat kosong juga berhasil. "Harganya nol": nol berarti 32 byte berisi nol |
| 6 | 7 | Dua transaksi di blok EVM yang sama membaca oracle BTC. | Angkanya sama | "Yang kedua lebih baru": state dibekukan saat blok dibangun. "Tergantung gas": gas menentukan urutan, bukan harga |
| 7 | 8 | Mengapa oracle HYPE perlu dinilai berbeda dari oracle BTC? | Menurut docs, bursa luar tidak dipakai untuk HYPE sampai likuiditasnya cukup, jadi pasar Hyperliquid sendiri bisa menjadi sumbernya | "Karena desimalnya beda": tidak terkait. "Karena HYPE tidak punya perp": punya, index 159 |
| 8 | 9 | `tokenInfo(150)` di mainnet memberi `evmExtraWeiDecimals` 0. Berapa yang dipakai? | 10 | 0: membuat 1 HYPE terbaca 10 miliar. 18: itu desimal ERC-20, bukan selisihnya |
| 9 | 10 | Loop 10 aset tanpa batas gas, aset ke-3 tidak ada. Apa yang terjadi? | Hampir semua gas hilang di aset ke-3, dan loop kemungkinan gagal | "Aset ke-3 dilewati saja": gagal memang bisa ditangani, tetapi gasnya sudah habis. "Precompile mengembalikan sisa gas": galat precompile menghabiskan semuanya |
| 10 | 11 | Semua tes tiruan lulus, tetapi index HYPE salah. Tes mana yang menangkapnya? | Tes fork | "Fuzz": masukan acak tetap memakai tiruan yang sama. "Tes unit tambahan": kamu akan menulis index yang salah itu juga di tiruannya |

## Lab

Dua lab bertahap di `lab/1-harga` dan `lab/2-pindah`. Keduanya sudah ada, termasuk `petunjuk.md`. Id: `12-baca-hypercore:1` dan `12-baca-hypercore:2`.

### Lab 1: `CoreReader` (bagian 6)

**Diberikan:** struct `PerpAssetInfo`, `SpotInfo`, `TokenInfo`, lima alamat precompile, dan tiga galat.

**Ditulis pelajar:** `_read(address precompile, uint256 id) internal view returns (bytes memory)`, `perpPrice(uint32 perp) external view returns (uint256)`, `spotPrice(uint32 spot) external view returns (uint256)`.

**Aturan:**

1. `_read` memanggil dengan input 32 byte tanpa selector. Gagal: `ReadFailed(precompile, id)`. Berhasil dengan 0 byte: `EmptyAnswer(precompile, id)`.
2. Harga perp 8 desimal: mentah dari `0x807` x `10^(2 + szDecimals)`, dengan `szDecimals` dari `0x80a`.
3. Harga spot 8 desimal: mentah dari `0x808` x `10^szDecimals` milik token dasar. Token dasarnya `tokens[0]` dari `0x80b`, dan desimalnya dari `0x80c`.
4. Harga mentah nol: `NoPrice(id)`.

| Aset | Mentah | Hasil |
|---|---|---|
| BTC perp 0 | 494620 | 4.946.200.000.000 |
| ETH perp 1 | 158011 | 158.011.000.000 |
| SOL perp 5 | 602650 | 6.026.500.000 |
| DOGE perp 12 | 49195 | 4.919.500 |
| HYPE spot 107 | 69822000 | 6.982.200.000 |
| PURR spot 0 | 7591700 | 7.591.700 |
| UBTC spot 142 | 49427000 | 4.942.700.000.000 |
| USOL spot 156 | 6022100 | 6.022.100.000 |

**Tes berurutan (9):** `test_harga_perp_BTC`, `test_harga_perp_aset_lain`, `test_harga_spot_HYPE`, `test_harga_spot_aset_lain`, `test_harga_perp_nol_ditolak`, `test_harga_spot_nol_ditolak`, `test_precompile_gagal`, `test_precompile_kedua_gagal`, `test_jawaban_kosong`. `awal.sol` memberi 9 gagal.

| Salah | Tertangkap oleh |
|---|---|
| `cek-kode` (memeriksa `code.length`) | 8 tes, hanya di web |
| `pakai-selector`, `encode-packed` | 8 tes |
| `tanpa-cek-gagal` | `test_precompile_gagal`, `test_precompile_kedua_gagal` |
| `tanpa-cek-kosong` | `test_jawaban_kosong` |
| `desimal-btc` (5 ditulis langsung) | `test_harga_perp_aset_lain` (ETH 10x), `test_precompile_kedua_gagal` |
| `dipotong` (membagi sebelum mengali) | `test_harga_perp_aset_lain` (ETH menjadi 158.000.000.000) |
| `kali-terbalik`, `perp-pakai-rumus-spot` (100x) | kedua tes harga perp |
| `spot-pakai-rumus-perp`, `spot-pakai-info-perp`, `index-spot-jadi-token`, `token-quote` | kedua tes harga spot |
| `perp-nol` / `spot-nol` | tes nolnya masing-masing |

Ditambah sesudah uji pemula: `oracle-uint32` (harga_perp_aset_lain). `benar-dua-langkah` dan `benar-info-dulu` adalah cara tulis lain yang harus lulus.

### Lab 2: `CoreTreasury` (bagian 10)

**Diberikan:** struct, alamat, `HYPE_TOKEN = 150`, `READ_GAS = 50_000`, galat termasuk `NotLinked(uint32 token)`, impor `SafeCast`, serta `perpPrice` dan `_read` dari lab 1.

**Ditulis pelajar:** `extraDecimals`, `evmToCore`, `coreToEvm`, `perpPrices`. Tanda tangannya sudah ada di `awal.sol`.

**Aturan:**

1. `extraDecimals`: HYPE selalu 10. Token lain memakai `evmExtraWeiDecimals`. `evmContract` nol berarti `NotLinked(token)`.
2. `evmToCore`: extra positif dibagi dan sisanya dilaporkan sebagai `dust`, extra negatif dikali. Hasil yang tidak muat `uint64` harus revert.
3. `coreToEvm`: kebalikannya.
4. `perpPrices`: aset yang gagal, kosong, atau nol memberi `ok` false dan harga 0. Aset lain tetap terbaca. Setiap panggilan dibatasi `READ_GAS`.

Angkanya sama dengan contoh hitungan bagian 9. Batas atas HYPE: `type(uint64).max x 10^10` diterima, ditambah `10^10` ditolak.

**Tes berurutan (10):** `test_extra_HYPE`, `test_extra_token_lain`, `test_token_tanpa_ERC20_ditolak`, `test_evm_ke_core_extra_positif`, `test_evm_ke_core_extra_negatif`, `test_evm_ke_core_terlalu_besar`, `test_core_ke_evm`, `test_banyak_harga`, `test_aset_buruk_tidak_mematikan_yang_lain`, `test_nol_dan_kosong_bukan_harga`. `awal.sol` memberi 10 gagal.

| Salah | Tertangkap oleh |
|---|---|
| `extra-nol-lupa` | extra_positif, core_ke_evm |
| `info-tanpa-batas-gas`, `setengah-gas`, `info-gagal-tetap-ok` | aset_buruk |
| `hype-nol`, `hype-lupa` | extra_HYPE, extra_positif, terlalu_besar, core_ke_evm |
| `semua-18` | 6 tes |
| `tanpa-cek-tautan` | token_tanpa_ERC20 |
| `abaikan-negatif` | extra_negatif, terlalu_besar |
| `cast-tanda` (`uint8(extra)` untuk -2) | extra_negatif |
| `negatif-terbalik`, `sisa-core-nol` | core_ke_evm |
| `sisa-nol` | extra_positif |
| `potong-uint64` | terlalu_besar |
| `satu-gagal-semua-gagal`, `berhenti-di-yang-buruk` | aset_buruk, nol_dan_kosong |
| `tanpa-batas-gas`, `try-tanpa-batas-gas` | aset_buruk, hanya di web |
| `nol-dianggap-harga`, `kosong-bikin-revert` | nol_dan_kosong |

`benar-try` dan `benar-kurangi-sisa` harus lulus.

## Proyek: tes fork hanya-baca

Kerangka: `proyek/fork/CoreReader.fork.t.sol`. Solusinya di `jawaban/CoreReader.fork.t.sol`, tidak ditautkan dari pelajaran.

1. Buka proyek Foundry dari modul 8. Salin `CoreReader` yang lulus di lab 1 ke `src/CoreReader.sol`, dan kerangka ke `fork/`.
2. Di `foundry.toml` pastikan ada `[rpc_endpoints]` dengan `hyperevm = "https://rpc.hyperliquid.xyz/evm"` (sudah ada dari modul 8) dan `hyperevm_testnet = "https://rpc.hyperliquid-testnet.xyz/evm"`.
3. Jalankan dengan profil `fork`, karena profil bawaan modul 8 tidak melihat folder `fork/` dan menjawab "No tests found". Hasil awal: 1 lulus, 3 dilewati.

   ```powershell
   $env:FOUNDRY_PROFILE = 'fork'
   forge test --match-path "fork/CoreReader*" --fork-url hyperevm
   Remove-Item Env:FOUNDRY_PROFILE
   ```

4. Tulis tiga tes: oracle dan mark BTC berselisih paling banyak 2%, HYPE perp dan spot paling banyak 5%, dan perp 99999 ditolak dengan `ReadFailed(address(0x807), 99999)`.
5. Ubah satu rumus di `CoreReader` dan lihat tes mana yang gagal. Kembalikan.
6. Jalankan perintah yang sama dengan `--fork-url hyperevm_testnet`. Baca `SOL != BTC` dan jelaskan sebabnya.

Tulis di halaman: hanya membaca, tidak butuh wallet. Batasnya 100 permintaan per menit, jadi tanpa fuzz atau invariant. Kalau batas terlampaui, tes berhenti dengan `HTTP error 429`: tunggu satu menit sebelum menyalahkan kode. Selisih 2% dan 5% adalah batas buatan kita, dan pada hari pasar bergejolak tes bisa gagal tanpa ada yang salah.

Catatan saat menulis tes tiruan sendiri: tulis `bytes("")`, bukan `""`, untuk argumen `mockCall`, karena `""` ambigu di forge-std. Di forge lokal, data yang tidak ditiru berhasil dengan 0 byte. Di mesin web ia gagal. Karena itu tiru semua yang dibaca.

## Visual: `HexKeHarga`

Satu komponen di `visual/`, diimpor tanpa props, dipasang di bagian 3. Hitungan ada di fungsi murni terpisah, dan tabel di bawah menjadi tesnya.

**Pertanyaan:** bagaimana 32 byte ini menjadi harga, dan seberapa jauh melesetnya kalau satu langkah salah?

**Tampilan:** pemilih aset, lalu empat langkah dari atas ke bawah:

1. Hex 64 karakter. Nol di depan diredupkan, sisanya ditonjolkan.
2. Angka mentah.
3. Rumusnya dengan angka terisi, misalnya `494620 / 10^(6 - 5)`. `szDecimals` menyebut asalnya: `0x80a` untuk perp, `0x80c` untuk spot.
4. Harga, dan harga 8 desimal untuk Solidity.

Di bawahnya dua sakelar kesalahan: "pakai szDecimals 5 untuk semua" dan "tukar rumus perp dan spot". Harga yang salah tampil di samping yang benar beserta kelipatannya. Kalau sakelarnya tidak mengubah apa pun (BTC dengan szDecimals 5), tulis "kebetulan benar".

**Tertutup sampai pelajar menebak:** BTC terbuka sejak awal sebagai contoh. Untuk ETH, tampilkan hex, `158011`, dan `szDecimals` 4, lalu tanya harganya: 15.801,1 / **1.580,11** / 15,8011. Langkah 3 dan 4, aset lain, kedua sakelar, dan tombol panggilan asli baru terbuka sesudah menjawab. Jawaban salah diberi alasan yang sama dengan kuis 3.

| Aset | Akhir hex | Mentah | sz | Harga | 8 desimal | Kalau sz 5 | Kalau rumus tertukar |
|---|---|---|---|---|---|---|---|
| BTC perp | `078c1c` | 494620 | 5 | 49.462 | 4946200000000 | 49.462 (kebetulan benar) | 494,62 (1/100) |
| ETH perp | `02693b` | 158011 | 4 | 1.580,11 | 158011000000 | 15.801,1 (10x) | 15,8011 (1/100) |
| SOL perp | `09321a` | 602650 | 2 | 60,265 | 6026500000 | 60.265 (1.000x) | 0,60265 (1/100) |
| DOGE perp | `c02b` | 49195 | 0 | 0,049195 | 4919500 | 4.919,5 (100.000x) | 0,00049195 (1/100) |
| HYPE perp | `0aa77b` | 698235 | 2 | 69,8235 | 6982350000 | 69.823,5 (1.000x) | 0,698235 (1/100) |
| HYPE spot 107 | `04296630` | 69822000 | 2 | 69,822 | 6982200000 | 69.822 (1.000x) | 6.982,2 (100x) |
| USOL spot 156 | `5be3d4` | 6022100 | 3 | 60,221 | 6022100000 | 6.022,1 (100x) | 6.022,1 (100x) |
| PURR spot 0 | `73d714` | 7591700 | 0 | 0,075917 | 7591700 | 7.591,7 (100.000x) | 7,5917 (100x) |

SOL dengan sz 5 menghasilkan 60.265, yang mirip harga BTC. Beri kalimat singkat tentang ini.

### Panggilan asli

Tombol "Panggil oracle sekarang", dengan pilihan mainnet atau testnet dan isian index perp (awal 0). Hanya perp. Satu klik mengirim dua `eth_call` lewat `fetch` POST JSON: `0x80a` lalu `0x807`, masing-masing `{ to, data }` dengan data 32 byte. URL dan bentuk permintaan sama dengan skrip bagian 1. Tampilkan `coin` dari `0x80a` di atas harganya, supaya perp 0 di testnet terlihat sebagai SOL.

| Keadaan | Yang ditampilkan |
|---|---|
| Berhasil | Empat langkah yang sama, dengan jam pengambilan dan nama jaringan |
| Galat `-32003` | "Precompile menolak: perp ini tidak ada di jaringan ini." Ajak mencoba 99999 |
| Mentah 0 | "Tidak ada harga", bukan 0 dolar |
| HTTP 429 | "Batas 100 permintaan per menit tercapai. Tunggu satu menit" |
| Jaringan mati atau lebih dari 8 detik | "Tidak bisa menghubungi RPC". Di mainnet rekaman tetap tampil dengan label "rekaman 2026-12-26 19:39 UTC, blok 54957651" |

Tombol mati selama 2 detik sesudah klik, sama dengan `BlokAsli` di modul 1. Tiru fungsi `ambil` dan `sebab` dari `src/modules/01-peta-hyperliquid/visual/BlokAsli.tsx`. Batas waktu lewat `AbortSignal.timeout(8000)`. Tidak ada pengambilan otomatis atau berulang. Tes komponen tidak boleh memanggil jaringan: ganti `fetch` dengan tiruan untuk kelima keadaan di atas.

**Penyederhanaan:** harga ditampilkan sebagai pecahan JavaScript, sementara kontrak memakai bilangan bulat 8 desimal. Rekaman hanya memuat delapan aset. Yang ditampilkan adalah harga saat diklik, bukan harga yang akan dilihat transaksi.

## Wawancara

| Pertanyaan | Poin jawaban |
|---|---|
| Bagaimana kontrak di HyperEVM membaca harga BTC dari HyperCore? | `staticcall` ke `0x807` dengan index perp, input ABI tanpa selector. Jawaban `uint64` dibagi `10^(6 - szDecimals)`. `szDecimals` dibaca dari `0x80a`. Periksa gagal, kosong, dan nol |
| Kode reviewmu berisi `require(target.code.length > 0)` sebelum memanggil precompile. Apa komentarmu? | Selalu menolak karena precompile tidak punya bytecode. Di tes dengan `mockCall` ia malah lulus, karena tiruan membuat panjangnya 1. Gantinya: periksa `success` dan panjang jawaban |
| Kontrak yang sama berjalan di testnet tetapi harganya aneh di mainnet. Apa yang kamu periksa dulu? | Index perp, nomor token, dan index spot berbeda antar jaringan. Perp 0 adalah SOL di testnet dan BTC di mainnet. Cocokkan nama aset saat deploy dan di tes fork |
| Bagaimana kamu membaca 20 harga tanpa satu aset buruk menggagalkan semuanya? | Batas gas per panggilan karena kegagalan menghabiskan semua gas yang diteruskan. Hasil per aset dengan penanda `ok`. Pemanggil memutuskan apa yang dilakukan dengan yang gagal |
| Oracle, mark, atau spot untuk menilai jaminan UBTC? | Oracle BTC tidak melihat UBTC lepas dari BTC. Spot melihatnya, tetapi pasarnya lebih kecil. Mark dibuat untuk margin perp. Bandingkan dua sumber dan tentukan apa yang terjadi saat selisihnya besar. Tidak ada `updatedAt` |
| Mengapa 1 HYPE bisa terbaca sebagai 10 miliar HYPE? | HYPE punya 8 desimal di Core dan 18 di EVM. `tokenInfo` di mainnet memberi extra 0 untuk HYPE, jadi 10 harus ditulis khusus |
| Apa yang ditangkap tes fork, tetapi tidak oleh tes tiruan? | Anggapan tentang chain: index, desimal, bentuk input, `code.length`. Tiruan mengulang anggapan penulisnya. Fork tidak menguji kasus langka seperti harga nol, jadi keduanya dipakai |

## Mesin

Mesin web meniru `0x800` sampai `0x814` dengan gas terukur dan kegagalan yang menghabiskan gas. `vm.mockCall`, `vm.mockCallRevert`, dan `vm.clearMockedCalls` hanya berlaku untuk alamat itu. `src/mesin/potret.ts` berisi rekaman mainnet, dan `HexKeHarga` boleh mengambil angkanya dari sana. CoreWriter asli terpasang di `0x3333333333333333333333333333333333333333`, untuk modul 13.

## Keputusan lead dan yang belum pasti

- Percobaan `require(precompile.code.length > 0);` tanpa pesan di pelajaran menggagalkan kesembilan tes lab 1. Varian `cek-kode` menggagalkan 8. `gasUsed` di Penjelajah: 3.721 untuk harga, 4.783 untuk `bbo(10107)`.
- Brief diterima pada 2026-12-27.
- Tiga varian salah hanya tertangkap di web: `cek-kode`, `tanpa-batas-gas`, dan `try-tanpa-batas-gas`. Di forge lokal, `mockCall` membuat `code.length` 1 dan `mockCallRevert` tidak menghabiskan gas. Tes fork menangkap yang pertama.

### Sudah dijalankan (2026-12-27)

- Kedua lab di harness repo: 40 dari 40 lulus. Semua varian salah tertangkap.
- Seluruh tes modul 00 sampai 10: 513 dari 513 lulus.
- Penjelajah: semua hasil di tabelnya, lewat mesin yang sama dari Node.
- Proyek fork: lihat tabel sebelum "Urutan pelajaran".

### Belum dijalankan

- Halaman Penjelajah dengan `potret` di browser.
- `HexKeHarga`, karena komponennya belum ada. Yang diuji hanya angkanya, dan header CORS diperiksa di luar browser.

### Belum pasti

- `0x802` dengan ekuitas bukan nol dan `0x811` hanya dari docs.
- Harga yang dilihat transaksi sungguhan hanya dari docs. Yang diukur lewat RPC adalah `eth_call`.
- Halaman docs lain (HL/trading/robust-price-indices) menulis bahwa oracle tidak bergantung pada data pasar Hyperliquid sama sekali. Itu bertentangan dengan HL/hypercore/oracle untuk HYPE. Pelajaran memakai halaman oracle dan menyebutnya "menurut docs". Apakah HYPE sekarang sudah memakai sumber luar tidak diketahui.
- Biaya gas berbeda dari docs dan bisa berubah. Pelajaran menyebut keduanya.
- Fork anvil untuk precompile menurut `STATUS.md` tidak menjawab, dan tidak diperiksa ulang di sini.
