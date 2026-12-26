# Brief: 10-defi-umum

Modul terakhir Tahap 2. Pelajar sudah membuat dan menguji kontrak di Foundry (modul 8) dan membaca kontrak dengan mata penyerang (modul 9). Sekarang ia belajar tiga mesin yang paling sering muncul di DeFi: AMM, pasar pinjaman, dan oracle. Setelah itu ia membuat Portofolio 1 sendiri.

Brief ini ditinjau dan diterima lead pada 2026-12-26. Kedua lab sudah ada di `lab/`, termasuk `petunjuk.md`.

## Tujuan

Setelah modul ini, pelajar bisa:

1. Menghitung hasil swap, harga rata-rata, dan harga sesudahnya dari isi pool, lalu memasang batas minimum dan batas waktu.
2. Menjelaskan share LP, impermanent loss, dan kapan fee menutupnya.
3. Menghitung health factor, harga likuidasi, dan titik mulai utang macet.
4. Menjelaskan bunga dari pemakaian, dan mengapa satu indeks cukup untuk semua peminjam.
5. Memilih antara harga stok, TWAP, dan harga dari luar, serta menyebut apa yang masih bisa salah.
6. Menilai LST sebagai jaminan, dan menelusuri imbal hasil sampai ke pihak yang membayarnya.
7. Merancang, menulis, dan menguji kontrak sendiri, dengan bukti bahwa tesnya bisa gagal.

**Hasil nyatanya:** AMM kecil di browser yang lulus 26 tes, lalu repo publik Portofolio 1 dengan CI hijau, tes fuzz, dan tes invariant yang bisa ia jelaskan satu per satu.

| Di luar cakupan | Tempatnya |
|---|---|
| Precompile, CoreWriter, harga gas HyperEVM | Modul 11 sampai 13 |
| `permit` | Modul 15 |
| Matematika tick Uniswap v3 | Tidak diajarkan. Hanya konsep likuiditas terkonsentrasi |
| Saran berdagang atau berinvestasi | Tidak pernah |

## Keputusan rancangan

| Keputusan | Alasan |
|---|---|
| Dua lab browser: swap, lalu likuiditas | Melanjutkan toko 1.000 HYPE dan 40.000 CLUB dari modul 9. Lab 2 memuat jawaban lab 1, jadi letaknya harus sesudahnya |
| Tidak ada lab untuk lending dan oracle | Jawabannya akan membocorkan Portofolio 1. Kedua topik memakai visual, Penjelajah, dan Python |
| Portofolio 1 adalah pasar pinjaman kecil, terpisah dari AMM | Solusi AMM ada di repo ini. Pasar pinjaman memakai keempat topik modul, invariant-nya banyak, dan nyambung ke LST di tahap berikutnya |
| Bagian portofolio hanya berisi perilaku, sifat, pertanyaan, dan cara memeriksa | Kodenya ditulis pengguna. **Penulis pelajaran tidak boleh menambah potongan kode kontrak, handler, atau tes untuk portofolio, termasuk di `<details>`** |
| `mutate.ps1` diberikan | Skrip itu tidak tahu apa pun tentang kontraknya. Perubahan rusaknya ditulis pelajar |
| Aset pinjaman di contoh lending bernama USDC dan harga ditulis dalam dolar | Lebih dekat ke keadaan nyata. Di bagian AMM tetap CLUB |

## Fakta

Semua angka protokol berubah lewat tata kelola. Tulis tanggalnya setiap kali angka on-chain dipakai di pelajaran, dan jangan memakainya sebagai "angka standar".

### AMM

| Fakta | Sumber | Dicek |
|---|---|---|
| Uniswap v2 menjaga perkalian dua cadangan (`x*y=k`). Fee-nya 0,30% untuk semua swap, dan dihitung dari token yang masuk | https://app.uniswap.org/whitepaper.pdf | 2026-12-26 |
| Kalau fee protokol dinyalakan, seperenam dari fee itu (0,05%) menjadi milik protokol dan 0,25% milik LP | https://app.uniswap.org/whitepaper.pdf | 2026-12-26 |
| Rumus hasilnya `amountIn*997*reserveOut / (reserveIn*1000 + amountIn*997)`, dibulatkan ke bawah. Fungsi kebalikannya menambah 1, jadi dua-duanya memihak pool | https://github.com/Uniswap/v2-periphery/blob/master/contracts/libraries/UniswapV2Library.sol | 2026-12-26 |
| Fee tinggal di pool, jadi `k` naik di setiap swap | https://github.com/Uniswap/v2-core/blob/master/contracts/UniswapV2Pair.sol | 2026-12-26 |
| Share pertama = akar `x*y` dikurangi 1.000 satuan terkecil, yang dikunci selamanya di alamat nol. Setoran berikutnya mendapat nilai terkecil dari dua sisi, dan penarikan dibagi sesuai porsi | https://github.com/Uniswap/v2-core/blob/master/contracts/UniswapV2Pair.sol | 2026-12-26 |
| Kontraknya mencatat cadangan sendiri dan tidak memakai saldo langsung, supaya oracle tidak bisa digeser dengan mengirim token. `skim` mengeluarkan kelebihan, `sync` mengakuinya | https://app.uniswap.org/whitepaper.pdf | 2026-12-26 |
| Router memeriksa `deadline >= block.timestamp`, `amountOutMin` saat swap, serta `amountAMin` dan `amountBMin` saat menambah atau menarik likuiditas | https://github.com/Uniswap/v2-periphery/blob/master/contracts/UniswapV2Router02.sol | 2026-12-26 |
| Batas slippage bawaan di antarmuka Uniswap v2 menurut docs-nya 0,5% | https://developers.uniswap.org/docs/protocols/v2/concepts/pricing | 2026-12-26 |
| Impermanent loss = `2*akar(r)/(1+r) - 1`, dengan `r` perubahan harga: 1,25x 0,6%; 1,5x 2,0%; 2x 5,7%; 3x 13,4%; 4x 20,0%; 5x 25,5%. Naik 2x dan turun jadi setengah sama besarnya, dan hilang kalau harganya kembali. Angka itu belum menghitung fee | https://docs.uniswap.org/contracts/v2/concepts/advanced-topics/understanding-returns | 2026-12-26 |
| Uniswap v3: LP memilih rentang harga. Di luar rentangnya, posisi itu tinggal satu jenis token dan tidak mendapat fee. Fee awal yang tersedia 0,05%, 0,30%, dan 1%. Posisinya bukan ERC-20, karena tiap posisi berbeda | https://app.uniswap.org/whitepaper-v3.pdf | 2026-12-26 |
| Pool USDC/WETH v2 di Ethereum: `MINIMUM_LIQUIDITY()` 1000, `balanceOf(address(0))` tepat 1000, cadangan 8.147.413,948714 USDC dan 5.173,9026 WETH (blok sekitar 26.715.331) | API: `eth_call` ke RPC Ethereum publik, kontrak `0xB4e16d0168e52d35CaCD2c6185b44281Ec28C9Dc` | 2026-12-26 |

### Lending dan likuidasi

| Fakta | Sumber | Dicek |
|---|---|---|
| Aave v3: health factor = jumlah (nilai jaminan x batas likuidasi) / nilai utang. Posisi boleh dilikuidasi kalau di bawah 1 | https://github.com/aave-dao/aave-v3-origin/blob/main/src/contracts/protocol/libraries/logic/GenericLogic.sol | 2026-12-26 |
| Aave v3: satu likuidasi melunasi paling banyak 50% utang. Boleh 100% kalau health factor 0,95 ke bawah, atau posisinya di bawah 2.000 dolar | https://github.com/aave-dao/aave-v3-origin/blob/main/src/contracts/protocol/libraries/logic/LiquidationLogic.sol | 2026-12-26 |
| Aave v3 mencatat utang macet sebagai `deficit`, dengan event `DeficitCreated` dan `DeficitCovered`. Whitepaper Morpho menulis Aave tidak mencatatnya. Whitepaper itu lebih tua dari kode Aave sekarang | https://github.com/aave-dao/aave-v3-origin/blob/main/src/contracts/interfaces/IPool.sol | 2026-12-26 |
| Aave v3 di Ethereum: WETH bisa dipinjami sampai 81% (LTV), batas likuidasi 84%, bonus 5%, cadangan protokol 15% dari bunga. wstETH 79%, 82%, 6% | API: `eth_call` ke RPC Ethereum publik, `getReserveConfigurationData` di `0x0a16f2FCC0D44FaE41cc54e079281D84A363bECD` | 2026-12-26 |
| Model bunga Aave: pemakaian = utang / (sisa kas + utang). Bunga naik pelan sampai titik optimal, lalu curam. Bunga penyetor = bunga peminjam x pemakaian x (1 - bagian protokol) | https://github.com/aave-dao/aave-v3-origin/blob/main/src/contracts/misc/DefaultReserveInterestRateStrategyV2.sol | 2026-12-26 |
| Morpho Blue: satu pasar = token pinjaman, token jaminan, oracle, batas LTV (LLTV), dan model bunga. Jaminannya tidak dipinjamkan ke orang lain | https://raw.githubusercontent.com/morpho-org/morpho-blue/main/morpho-blue-whitepaper.pdf | 2026-12-26 |
| Morpho: pengali likuidasi = terkecil dari 1,15 dan `1/(1 - 0,3*(1-LLTV))`. LLTV 86% memberi sekitar 1,044. Tidak ada batas 50% | https://docs.morpho.org/learn/concepts/liquidation/ | 2026-12-26 |
| Morpho: kalau jaminan habis dan utang tersisa, utang itu langsung dihapus dan mengurangi nilai semua penyetor. Pembulatan utang ke atas, batas pinjam ke bawah | https://github.com/morpho-org/morpho-blue/blob/main/src/Morpho.sol | 2026-12-26 |
| Morpho memakai share maya 1e6 dan aset maya 1 | https://github.com/morpho-org/morpho-blue/blob/main/src/libraries/SharesMathLib.sol | 2026-12-26 |
| Likuidasi perps di Hyperliquid: di bawah maintenance margin, posisi ditutup lewat market order dan sisa jaminan tetap milik trader, tanpa biaya likuidasi. Di bawah dua pertiganya, posisi dan margin diambil alih vault likuidator | HL/trading/liquidations | 2026-12-26 |
| Kalau nilai akun atau posisi isolated menjadi negatif, ADL menutup posisi lawan yang untung pada mark price sebelumnya. Likuidasi memakai mark price | HL/trading/auto-deleveraging, HL/trading/liquidations | 2026-12-26 |

### Oracle

| Fakta | Sumber | Dicek |
|---|---|---|
| TWAP Uniswap v2: kontrak menjumlahkan harga x detik, memakai harga di awal blok. Rata-ratanya `(a2-a1)/(t2-t1)`. Kontrak hanya menyimpan jumlah terakhir, jadi pemakai menyimpan catatan awalnya sendiri. Rentang lebih panjang lebih mahal digeser, tapi lebih terlambat | https://app.uniswap.org/whitepaper.pdf | 2026-12-26 |
| Chainlink `latestRoundData()` mengembalikan `roundId`, `answer`, `startedAt`, `updatedAt`, `answeredInRound`. Yang terakhir sudah usang. `latestAnswer` tidak memberi waktu | https://docs.chain.link/data-feeds/api-reference | 2026-12-26 |
| Harga Chainlink diperbarui kalau bergeser melewati ambang, atau kalau jeda maksimumnya (heartbeat) habis. Batas umur sebaiknya heartbeat feed itu ditambah sedikit, bukan angka sembarang | https://docs.chain.link/data-feeds | 2026-12-26 |
| Feed kurs tukar tidak sama dengan feed harga pasar. Aset yang likuiditasnya terutama di DEX bisa digeser dengan modal flash loan | https://docs.chain.link/data-feeds/selecting-data-feeds | 2026-12-26 |
| Feed ETH/USD Chainlink di Ethereum memakai 8 desimal. Saat dibaca, jawabannya 157542000000 (1.575,42 dolar) dan umurnya sekitar 205 detik | API: `eth_call` ke RPC Ethereum publik, `latestRoundData` di `0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419` | 2026-12-26 |

### LST, flash loan, dan slippage vault

| Fakta | Sumber | Dicek |
|---|---|---|
| Harga stETH terhadap ETH di pasar menurut Chainlink 0,999388, bukan tepat 1 | API: `eth_call` ke RPC Ethereum publik, `latestRoundData` di `0x86392dC19c0b719886221c78AB11eb8Cf5c52812` | 2026-12-26 |
| wstETH tidak menambah jumlah token, tapi nilainya naik. Slashing bisa menurunkan nilainya | https://docs.lido.fi/guides/lido-tokens-integration-guide | 2026-12-26 |
| CAPO, pembungkus oracle yang dipakai Aave: harga LST = kurs tukar x harga aset dasar, dengan kurs dibatasi `kurs catatan + pertumbuhan maksimum per detik x waktu`. Batasnya hanya ke atas | https://github.com/bgd-labs/aave-capo | 2026-12-26 |
| Harga wstETH di Aave Ethereum memang memakai CAPO: `description()` berbunyi "Capped wstETH / stETH(ETH) / USD" dan `isCapped()` false | API: `eth_call` ke RPC Ethereum publik, `0xe1D97bF61901B075E9626c8A2340a7De385861Ef` | 2026-12-26 |
| kHYPE: kurs tukarnya naik, keluar lewat penerbit sekitar 8 sampai 9 hari | https://kinetiq.xyz/docs/faq | 2026-12-26 |
| Flash loan: pinjaman tanpa jaminan yang harus kembali ditambah biaya di transaksi yang sama. Di ERC-3156, fungsi peminjam harus mengembalikan `keccak256("ERC3156FlashBorrower.onFlashLoan")`, lalu pemberi pinjaman menarik jumlah + biaya | https://eips.ethereum.org/EIPS/eip-3156 | 2026-12-26 |
| Biaya flash loan Aave v3 di Ethereum 5 bps (0,05%) | API: `eth_call` ke RPC Ethereum publik, `FLASHLOAN_PREMIUM_TOTAL` di `0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2` | 2026-12-26 |
| Flash loan Morpho gratis | https://github.com/morpho-org/morpho-blue/blob/main/src/Morpho.sol | 2026-12-26 |
| ERC-4626 menyarankan fungsi tambahan dengan batas hasil kalau pengguna biasa memanggil vault langsung. Nilai `preview*` bisa digeser, jadi tidak selalu aman sebagai oracle | https://eips.ethereum.org/EIPS/eip-4626 | 2026-12-26 |
| ERC-5143 menambah `deposit` dengan `minShares`. Statusnya Stagnant, jadi jangan dianggap ada di semua vault | https://eips.ethereum.org/EIPS/eip-5143 | 2026-12-26 |

### CI dan perkakas

| Fakta | Sumber | Dicek |
|---|---|---|
| `forge init` 1.11.0 membuat `.github/workflows/test.yml` berisi `forge fmt --check`, `forge build --sizes`, dan `forge test -vvv`. Dengan `--no-git`, berkas itu tidak dibuat | Diuji di forge 1.11.0 lokal | 2026-12-26 |
| Action `foundry-rs/foundry-toolchain@v1` punya masukan `version`, bawaannya `stable`, dan menerima bentuk `v1.5.0` | https://github.com/foundry-rs/foundry-toolchain | 2026-12-26 |
| `FOUNDRY_PROFILE: ci` memilih `[profile.ci]` di `foundry.toml`. Contoh docs memakai fuzz 10.000 run dan invariant 1.000 run | https://github.com/foundry-rs/book/blob/master/src/pages/config/ci.mdx | 2026-12-26 |
| `forge test --mutate` menurut docs masih versi awal, dan mutasi yang lolos tidak membuat perintahnya gagal | https://github.com/foundry-rs/book/blob/master/src/pages/guides/mutation-testing.mdx | 2026-12-26 |

## Urutan pelajaran

Setiap percobaan punya `<details>` "Cek hasil". Nama fungsi memakai bahasa Inggris, komentar dan pesan memakai bahasa Indonesia. Koma desimal di teks, titik di kode.

| # | Bagian | Gagasan utama |
|---|---|---|
| 1 | Toko itu bernama pool | Toko di modul 9 menghitung harga dari stoknya. Rumusnya `x*y=k`. Tidak ada penjual, hanya dua tumpukan token dan satu aturan |
| 2 | Harga yang kamu lihat bukan harga yang kamu dapat | Pesanan menggeser harga selagi berjalan. Dampak harga bergantung pada besar pesanan dibanding isi pool. Visual `KurvaPool` |
| 3 | Fee | Dipotong dari token masuk dan tinggal di pool, jadi `k` naik. Rumus Python lalu Solidity: kalikan dulu, bagi terakhir |
| 4 | Batas hasil dan batas waktu | Harga bisa berubah antara kutipan dan eksekusi. `minAmountOut` adalah `maxPrice` dari modul 9 dilihat dari sisi hasil. Lab 1 |
| 5 | Siapa yang mengisi pool | LP, share, setoran pertama, share terkunci. Hubungkan ke inflation attack di modul 6. Lab 2 |
| 6 | Slippage saat menyetor ke vault | Masalah yang sama: harga share bisa berubah sebelum setoran jalan. `minShares` di lab 2. ERC-4626 standar tidak punya parameter ini |
| 7 | Impermanent loss | LP otomatis menjual yang naik. Dibandingkan dengan menyimpan, bukan dengan modal awal. Visual `LpVsSimpan` |
| 8 | Likuiditas terkonsentrasi | Konsep saja: LP memilih rentang harga. Modal sama, likuiditas di sekitar harga lebih dalam. Di luar rentang, posisinya tinggal satu token dan tidak mendapat fee |
| 9 | Harga dari mana | Harga stok, TWAP, harga dari luar. Penjelajah `TwapPool`. Batas umur harga dari modul 9 sekarang punya dasar: heartbeat |
| 10 | Pinjam dengan jaminan | Jaminan, batas pinjam (LTV), batas likuidasi, health factor. Mengapa jaminan harus lebih besar dari utang |
| 11 | Dari mana bunga berasal | Pemakaian menentukan bunga. Indeks membuat satu perkalian berlaku untuk semua peminjam. Python |
| 12 | Likuidasi | Siapa pun boleh melunasi dan mengambil jaminan plus bonus. Visual `PosisiPinjaman`. Utang macet. Perbandingan dengan perps |
| 13 | Flash loan sebagai produk | Di modul 9 alat penyerang, di sini alat likuidator. Untungnya bergantung pada dalamnya pool |
| 14 | LST sebagai jaminan | Dua harga: nilai tukar resmi dan harga pasar. Melunasi janji modul 3 |
| 15 | Siapa yang membayar imbal hasilmu | Tabel sumber dan risikonya. Melunasi janji modul 6 |
| 16 | CI | Tes yang sama berjalan di komputer GitHub setiap push |
| 17 | Portofolio 1 | Bagian "Portofolio 1" di bawah |
| 18 | Wawancara | Bagian "Wawancara" di bawah |

Bagian 1 sampai 8 dan 9 sampai 15 bisa dikerjakan di hari berbeda. Beri tanda jeda di antara keduanya.

### Istilah dan sintaks yang harus dijelaskan saat pertama muncul

| Istilah | Penjelasan singkat | Bagian |
|---|---|---|
| Pool | Kontrak yang memegang dua token dan menukar satu dengan yang lain. "Toko" di modul 9 adalah pool | 1 |
| AMM | Automated market maker: harga dari rumus, bukan dari order book | 1 |
| Cadangan (reserve) | Catatan kontrak tentang isi pool. Bisa berbeda dari `balanceOf` | 1 |
| Dampak harga (price impact) | Selisih karena pesananmu sendiri, sudah bisa dihitung sebelum kirim | 2 |
| Slippage | Selisih antara kutipan dan hasil nyata, karena keadaan berubah sebelum transaksimu jalan. **Bedakan dari dampak harga** | 4 |
| Kutipan (quote) | Perkiraan hasil sebelum transaksi dikirim | 4 |
| `deadline` | Waktu terakhir transaksi masih boleh jalan | 4 |
| LP, likuiditas | Orang yang mengisi pool, dan isinya | 5 |
| Share terkunci | 1.000 share yang dikirim ke alamat tanpa pemilik. Jangan tulis "kunci" saja, karena di modul 9 kata itu berarti pelindung reentrancy | 5 |
| `Math.sqrt`, `Math.mulDiv(a, b, c, Math.Rounding.Ceil)` | Akar bulat ke bawah. `a*b/c` dibulatkan ke atas, tanpa meluap di tengah | 5 |
| `contract ClubPool is ERC20(...)` | Pool sekaligus token sharenya sendiri, seperti vault di modul 6 | 5 |
| Impermanent loss | Selisih nilai posisi LP dengan menyimpan kedua token | 7 |
| Harga stok (spot) | Harga dari isi pool saat ini. Kata yang sama dengan modul 9 | 9 |
| TWAP | Rata-rata harga, ditimbang dengan lamanya | 9 |
| Heartbeat | Jeda terlama sebelum feed memperbarui harga walaupun harga tidak bergerak | 9 |
| Jaminan (collateral) | Token yang ditahan pasar selama kamu berutang | 10 |
| Batas pinjam (LTV) dan batas likuidasi | Yang pertama batas saat meminjam, yang kedua batas saat posisi boleh dilikuidasi. Jaraknya adalah ruang napas | 10 |
| Health factor | Nilai jaminan x batas likuidasi / utang. Tepat 1 masih sehat | 10 |
| Pemakaian (utilization) | Bagian dari dana penyetor yang sedang dipinjam | 11 |
| Kink | Titik ketika bunga mulai naik curam | 11 |
| Indeks bunga | Pengali yang tumbuh. Utang = catatan / indeks saat pinjam x indeks sekarang | 11 |
| Likuidator, bonus | Pelunas utang orang lain, dan kelebihan jaminan yang ia terima | 12 |
| Utang macet (bad debt) | Utang yang jaminannya sudah habis | 12 |
| Kurs tukar LST | Berapa HYPE yang diberikan penerbit untuk satu LST. Bedakan dari harga pasar | 14 |
| CI, workflow, action | Komputer GitHub yang menjalankan tes, daftar perintahnya, dan langkah siap pakai buatan orang lain | 16 |
| Mutasi | Satu kerusakan kecil yang disengaja, untuk menguji tes | 17 |
| Ghost variable | Catatan di handler tentang hal yang tidak disimpan kontrak. Sudah ada di modul 8, ingatkan sebentar | 17 |

### Contoh hitungan per bagian

**Bagian 2 dan 3.** Pool 1.000 HYPE dan 40.000 CLUB. Jual 10.000 CLUB. Tanpa fee: `10.000 x 1.000 / (40.000 + 10.000) = 200` HYPE, bukan 250. Harga rata-rata 50, harga sesudahnya 62,5. Dengan fee 0,3%: 199,5197.

```python
def quote(amount_in, reserve_in, reserve_out):
    after_fee = amount_in * 997
    return after_fee * reserve_out // (reserve_in * 1000 + after_fee)

quote(10_000 * 10**18, 40_000 * 10**18, 1_000 * 10**18)  # 199519711827096257754
```

Letakkan kode ini **sesudah** pelajar mencoba menurunkan rumusnya dari `x*y=k`. Versi Solidity-nya adalah aturan 1 di lab 1, jadi jangan tulis di pelajaran. Python boleh, karena yang dilatih di lab adalah urutan argumen, arah swap, dan catatan.

**Bagian 4.** Kutipan 3.626,4436 CLUB, toleransi 0,5%: `minAmountOut = 3.608,3114`. Dihitung di luar kontrak, lalu dikirim bersama transaksi. Kalau Citra lebih dulu menjual 100 HYPE, pool berisi 1.100 HYPE dan 36.373,56 CLUB, dan 100 HYPE milik Budi hanya mendapat 3.022,79 CLUB.

**Bagian 5.** Setoran pertama 1.000 HYPE dan 40.000 CLUB: akar dari hasil kali = 6.324,5553 share. Seribu satuan terkecil dikirim ke alamat tanpa pemilik. Budi menambah 100 HYPE: ia membayar 4.000 CLUB dan mendapat 632,4555 share.

**Bagian 6.** Vault berisi 40.000 aset dan 40.000 share. Setoran 1.000 dikutip 1.000 share. Kalau 10.000 aset masuk lebih dulu sebagai hasil, setoran itu mendapat 800 share. Nilainya tetap 1.000, jadi ini belum tentu rugi. Kerugian muncul kalau harga share digeser lalu dikembalikan, atau karena pembulatan seperti di modul 6. Yang dibutuhkan pengguna adalah hak menolak.

**Bagian 11, bunga.** Angka contoh, bukan dari protokol mana pun: 4% saat pemakaian 80%, lalu naik 60 poin sampai 100%. Bagian protokol 10%.

| Pemakaian | Bunga peminjam | Bunga penyetor |
|---|---|---|
| 0% | 0% | 0% |
| 50% | 2,5% | 1,125% |
| 80% | 4% | 2,88% |
| 90% | 34% | 27,54% |
| 100% | 64% | 57,6% |

Mengapa curam: di 100% penyetor tidak bisa menarik. Bunga tinggi mendorong orang melunasi atau menyetor.

**Bagian 11, indeks.** Ani meminjam 100 saat indeks 1,00. Budi meminjam 100 saat indeks 1,05. Saat indeks 1,1025, Ani berutang 110,25 dan Budi 105. Kontrak hanya mengubah satu angka, bukan catatan setiap orang. Hubungkan ke harga share di modul 6: caranya sama, tapi untuk utang.

```python
index = 1.0
ani = 100 / index
index *= 1.05
budi = 100 / index
index *= 1.05
round(ani * index, 2), round(budi * index, 2)  # (110.25, 105.0)
```

**Bagian 12, perbandingan dengan perps di modul 2.**

| | Perps di Hyperliquid | Pasar pinjaman |
|---|---|---|
| Pemicu | Ekuitas di bawah maintenance margin | Health factor di bawah 1 |
| Harga | Mark price | Oracle pilihan pasar itu |
| Yang bertindak | Sistem mengirim market order. Vault likuidator mengambil alih di bawah dua pertiga | Siapa pun yang mau melunasi |
| Upahnya | Tidak ada biaya likuidasi di market order. Vault menyimpan margin yang diambil alih | Bonus dari jaminan |
| Kalau tetap kurang | ADL menutup posisi lawan yang untung | Utang macet. Penyetor yang rugi, atau dana cadangan protokol |

**Bagian 13.** Likuidasi di harga 31 pada posisi contoh visual 3. Likuidator meminjam 2.400 USDC lewat flash loan 0,05%, menerima 83,6129 HYPE, lalu menjualnya di pool dengan fee 0,3%. Ia harus mengembalikan 2.401,20.

| Isi pool | Hasil jual | Untung |
|---|---|---|
| 1.000 HYPE, 31.000 USDC | 2.385,37 | -15,83, jadi transaksi batal |
| 3.000 HYPE, 93.000 USDC | 2.514,36 | 113,16 |
| 10.000 HYPE, 310.000 USDC | 2.562,86 | 161,66 |

Titik impasnya sekitar 1.094 HYPE di pool. Gagasannya: bonus di atas kertas tidak cukup. Jaminan yang sulit dijual sulit dilikuidasi. Gas belum dihitung.

**Bagian 14.** Jaminan 100 LST, HYPE 40 dolar, utang 2.900, batas likuidasi 75%.

| Nilai 1 LST | Dari | Nilai jaminan | Health factor |
|---|---|---|---|
| 1,02 HYPE | Kurs tukar penerbit | 4.080 | 1,0552 |
| 1 HYPE | Dianggap sama | 4.000 | 1,0345 |
| 0,95 HYPE | Harga pasar | 3.800 | 0,9828 |

Tidak ada jawaban yang selalu benar. Harga pasar menunjukkan berapa yang didapat likuidator hari ini, tapi bisa digeser atau turun sesaat dan melikuidasi orang yang sebenarnya aman. Kurs tukar stabil, tapi menutupi depeg: likuidator menerima token yang tidak laku seharga itu, dan antrean keluar kHYPE sekitar 8 sampai 9 hari. Aave memilih kurs tukar yang pertumbuhannya dibatasi ke atas. Batas itu mencegah kurs melonjak palsu, bukan mencegah depeg. Peredamnya adalah batas likuidasi yang lebih rendah dan plafon pinjaman.

**Bagian 15.**

| Sumber | Yang membayar | Yang bisa salah |
|---|---|---|
| Fee swap | Pedagang | Impermanent loss lebih besar dari fee |
| Bunga pinjaman | Peminjam | Utang macet, dan penarikan tertahan saat pemakaian 100% |
| Staking | Jaringan | Slashing, antrean keluar, harga LST di pasar turun |
| Insentif token | Pemegang token proyek itu, lewat pencetakan token baru | Harga token turun, dan programnya berakhir |
| Funding | Trader di sisi yang ramai | Berbalik arah |

Kalimat penutup: kalau tidak bisa menyebut siapa yang membayar, berarti sumbernya belum ditemukan. Itu tidak otomatis berarti penipuan.

### Penjelajah: `TwapPool` (bagian 9)

Pakai `utama={['sellClub', 'sellHype', 'save', 'spotPrice', 'averagePrice']}`. Beri tahu bahwa contoh ini tanpa token sungguhan dan tanpa fee, dan harga dibaca dengan 18 desimal.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
/// Pool tanpa token sungguhan dan tanpa fee. Hanya angkanya.
contract TwapPool {
    uint256 public hypeReserve = 1_000 ether;
    uint256 public clubReserve = 40_000 ether;
    uint256 public cumulative; // jumlah dari (harga x detik)
    uint256 public updatedAt = block.timestamp;
    uint256 public savedCumulative;
    uint256 public savedAt = block.timestamp;
    /// Harga sekarang: berapa CLUB untuk 1 HYPE, dengan 18 desimal.
    function spotPrice() public view returns (uint256) {
        return clubReserve * 1e18 / hypeReserve;
    }
    function sellClub(uint256 clubIn) external returns (uint256 hypeOut) {
        _update();
        hypeOut = clubIn * hypeReserve / (clubReserve + clubIn);
        clubReserve += clubIn;
        hypeReserve -= hypeOut;
    }
    function sellHype(uint256 hypeIn) external returns (uint256 clubOut) {
        _update();
        clubOut = hypeIn * clubReserve / (hypeReserve + hypeIn);
        hypeReserve += hypeIn;
        clubReserve -= clubOut;
    }
    /// Catat titik awal rentang yang baru.
    function save() external {
        _update();
        savedCumulative = cumulative;
        savedAt = block.timestamp;
    }
    /// Rata-rata harga sejak save() terakhir.
    function averagePrice() external view returns (uint256) {
        uint256 total = cumulative + spotPrice() * (block.timestamp - updatedAt);
        return (total - savedCumulative) / (block.timestamp - savedAt);
    }
    function _update() private {
        cumulative += spotPrice() * (block.timestamp - updatedAt);
        updatedAt = block.timestamp;
    }
}
```

| Langkah | `spotPrice` | `averagePrice` |
|---|---|---|
| Majukan `1 hours` | 40 | 40 |
| `sellClub(40000 ether)`, menerima 500 HYPE | 160 | 40 |
| Majukan `1 minutes` | 160 | 41,967213 |
| Majukan `1 hours` | 160 | 100,495867 |
| Majukan `1 days` | 160 | 155,387572 |
| `sellHype(500 ether)`, menerima 40.000 CLUB | 40 | 155,387572 |

Tebak dulu sebelum langkah 2: apakah rata-ratanya ikut melonjak? Sesudah langkah terakhir, tanyakan harga mana yang benar sekarang. Jawabannya 40, jadi TWAP juga bisa salah karena terlambat.

`averagePrice()` gagal kalau dipanggil tepat sesudah deploy atau `save()`, karena rentangnya 0 detik. Sebutkan di "Kalau berbeda". Nilai desimal di atas dipotong, bukan dibulatkan.

Contoh TWAP 30 menit: harga digeser dari 40 ke 160 selama 12 detik memberi 40,8. Selama 10 menit memberi 80. Jangan tulis "TWAP aman". Yang benar: lebih mahal digeser, dan lebih terlambat.

### Kuis

Kasusnya sengaja berbeda dari contoh di teks. Alasan untuk setiap pilihan salah harus menyebut kekeliruannya. Jangan jadikan jawaban benar selalu yang terpanjang.

| # | Bagian | Pertanyaan | Benar | Salah dan alasannya |
|---|---|---|---|---|
| 1 | 2 | Pool 500 HYPE dan 10.000 USDC, tanpa fee. Kamu menjual 500 HYPE. Dapat berapa? | 5.000 USDC. Harga jatuh dari 20 ke 5 | 10.000 (memakai harga awal, dan mengosongkan pool). 2.500 (memakai harga akhir untuk semuanya) |
| 2 | 4 | Kontrak lain memanggil `swap` dengan `minAmountOut = pool.getAmountOut(...)` yang dihitung di transaksi yang sama. Terlindungi? | Tidak. Batasnya ikut turun bersama harga | Ya, karena batasnya selalu terbaru. Ya, asal ada `deadline` (deadline membatasi waktu, bukan harga) |
| 3 | 5 | Pool 100 HYPE dan 4.000 CLUB. Budi memanggil dengan 10 HYPE dan `maxClubIn` 1.000. Berapa CLUB yang diambil? | 400 | 1.000 (batas bukan jumlah bayar). 0, gagal (gagal hanya kalau butuh lebih dari batas) |
| 4 | 7 | Harga naik 3 kali, lalu kembali tepat ke harga awal. Tanpa fee, bagaimana posisi LP? | Sama dengan menyimpan | Rugi 13,4% (itu angka saat harga masih 3 kali). Untung (tidak ada fee) |
| 5 | 9 | Feed memperbarui harga kalau bergeser 0,5% atau setelah 1 jam. Kontrak menolak harga berumur lebih dari 10 menit. Akibatnya? | Kontrak sering berhenti saat pasar tenang, padahal feed-nya sehat | Lebih aman tanpa kerugian. Harga basi lolos (justru sebaliknya) |
| 6 | 10 | Jaminan 50 HYPE di harga 40, utang 1.200, batas likuidasi 80%. Mulai harga berapa posisi bisa dilikuidasi? | Di bawah 30 | Di bawah 24 (lupa batas 80%). Di bawah 32 (80% dari harga, bukan dari nilai jaminan) |
| 7 | 11 | Pemakaian 100%. Apa yang terjadi pada penyetor yang ingin menarik? | Menunggu ada yang melunasi atau menyetor | Uangnya hilang (belum tentu, utangnya masih berjaminan). Menerima jaminan peminjam |
| 8 | 14 | Jaminan 200 LST, HYPE 30, utang 4.400, batas 75%. Kurs tukar 1,02 dan harga pasar 0,95. Apa yang terjadi? | Sehat menurut kurs tukar (1,043), bisa dilikuidasi menurut harga pasar (0,972) | Dua-duanya sehat. Dua-duanya bisa dilikuidasi |
| 9 | 15 | Sebuah vault menulis imbal hasil 40%: 3% bunga peminjam dan 37% token proyek. Apa yang paling perlu ditanyakan? | Sampai kapan token itu dibagikan, dan bisa dijual berapa | Apakah kontraknya diaudit (perlu, tapi tidak menjawab dari mana 37% itu). Tidak ada, karena dua sumber lebih aman |

## Lab

Dua lab: `lab/1-swap` dan `lab/2-likuiditas`, dengan id `10-defi-umum:1` dan `10-defi-umum:2`. Keduanya memakai kontrak `ClubPool`. Hasil di bawah diperoleh dari mesin browser yang asli (solc 0.8.39, tanpa optimizer).

### Lab 1: swap

**Diberikan:** dua token `immutable`, `hypeReserve`, `clubReserve`, empat galat, constructor, dan `open(hypeIn, clubIn)` yang mengisi pool sekali.

**Ditulis pelajar:**

```solidity
function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut) public pure returns (uint256)
function swap(IERC20 tokenIn, uint256 amountIn, uint256 minAmountOut, uint256 deadline) external returns (uint256 amountOut)
```

**Aturan:**

1. `getAmountOut` memakai `x*y=k` dengan fee 0,3% yang dipotong dari token masuk. Hasilnya dibulatkan ke bawah.
2. `swap` menerima HYPE atau CLUB. Token lain gagal dengan `UnknownToken(tokenIn)`. Ubah kedua cadangan sebelum memindahkan token, dan tambahkan `amountIn` penuh, termasuk fee.
3. Hasil di bawah `minAmountOut` gagal dengan `TooLittleOut(amountOut, minAmountOut)`. Hasil yang tepat sama diterima.
4. Sesudah `deadline`, swap gagal dengan `Expired(deadline)`. Tepat pada detik `deadline` masih diterima.

Contoh yang ditulis di soal: menjual 10.000 CLUB memberi 199,5197 HYPE (`199519711827096257754`). Menjual 100 HYPE memberi 3.626,4436 CLUB (`3626443575520596526325`).

**Tes (13), berurutan:** `test_1a_rumus_dengan_fee`, `1b_dibulatkan_ke_bawah`, `1c_pool_tidak_bisa_kosong`, `2a_jual_club`, `2b_jual_hype`, `2c_token_lain_ditolak`, `2d_kiriman_langsung_tidak_menggeser_harga`, `2e_catatan_diubah_sebelum_token_keluar`, `2f_k_tidak_pernah_turun`, `3a_hasil_di_bawah_batas_ditolak`, `3b_hasil_tepat_di_batas_diterima`, `4a_lewat_batas_waktu_ditolak`, `4b_tepat_di_batas_waktu_diterima`.

Kalau aturan sebelumnya belum selesai, tes berikutnya berkata "Selesaikan aturan 1 dulu." atau "Selesaikan aturan 2 dulu.". Pesan lain ada di `tes.sol`. Contohnya, hasil 200 menyebut fee yang lupa, 249,25 menyebut harga lama, dan 199,4 menyebut fee yang dipotong dari sisi keluar.

| Salah | Tertangkap oleh |
|---|---|
| `tanpa-fee`, `harga-tetap`, `fee-dari-hasil`, `bulat-ke-atas`, `bagi-dulu` | 1a, dengan pesan masing-masing. Sisanya tertahan |
| `satu-arah` | 2a, 2d, 2e, 2f. Aturan 3 dan 4 tertahan |
| `lupa-cadangan` | 2a, 2e, 2f |
| `fee-keluar-dari-cadangan` | 2a, 2b, 2e, 2f |
| `lupa-kirim` | 2a, 2b, 2e. Aturan 3 dan 4 tertahan |
| `token-asing` | 2c |
| `pakai-saldo` | 2d |
| `cadangan-setelah-kirim` | 2e |
| `tanpa-batas`, `batas-sebelum-fee` | 3a |
| `batas-tepat` | 3b |
| `tanpa-deadline` | 4a |
| `deadline-tepat` | 4b |

`awal.sol`: 13 gagal, 0 hijau. `solusi`, `benar-bentuk-lain`, dan `benar-satu-jalur` lulus. Gas terbesar sekitar 1,07 juta dari batas 3 juta.

**Petunjuk bertahap:** (1) turunkan `(x + masuk) * (y - keluar) = x * y` di kertas, lalu ganti `masuk` dengan `masuk x 0,997`. (2) Kalikan pembilang dan penyebut dengan 1000 supaya tidak ada pecahan. (3) Untuk `swap`, tulis cabang CLUB dulu, lalu cabang HYPE dengan cadangan bertukar tempat. (4) Urutannya periksa, catat, kirim, seperti di modul 9.

### Lab 2: likuiditas

**Diberikan:** `ClubPool is ERC20("CLUB Pool Share", "CPS")`, `LOCKED_SHARES = 1000`, `LOCK = address(0xdead)`, lima galat, serta `getAmountOut` dan `swap` dari lab 1.

`LOCK` bukan alamat nol, karena `_mint` OpenZeppelin menolak alamat nol. Uniswap v2 memakai alamat nol. Tulis bedanya di soal.

**Ditulis pelajar:**

```solidity
function addLiquidity(uint256 hypeIn, uint256 maxClubIn, uint256 minShares) external returns (uint256 shares)
function removeLiquidity(uint256 shares, uint256 minHypeOut, uint256 minClubOut) external returns (uint256 hypeOut, uint256 clubOut)
```

**Aturan:**

1. Setoran pertama (`totalSupply() == 0`) memakai seluruh `maxClubIn`. Sharenya `Math.sqrt(hypeIn * clubIn) - LOCKED_SHARES`, dan `LOCKED_SHARES` dicetak ke `LOCK`. Kedua cadangan naik dan kedua token ditarik. `minShares` juga berlaku.
2. Setoran berikutnya: CLUB yang dibayar sebanding dengan isi pool dan dibulatkan ke atas. Kalau lebih dari `maxClubIn`, gagal dengan `TooMuchClub(clubIn, maxClubIn)`. Sharenya `hypeIn * totalSupply() / hypeReserve`. Kalau kurang dari `minShares`, gagal dengan `TooFewShares(shares, minShares)`. Nilai yang tepat di batas diterima.
3. Penarikan memberi porsi kedua cadangan, dibulatkan ke bawah, dan membakar sharenya. Kalau salah satu hasil kurang dari batasnya, gagal dengan `TooLittleOut(hasil, batas)`. Periksa HYPE dulu.

Dua batas diperlukan karena harga bisa bergeser ke dua arah. Kalau orang lain menjual CLUB lebih dulu, CLUB yang harus dibayar naik, dan `maxClubIn` menahannya. Kalau orang lain menjual HYPE lebih dulu, `hypeReserve` naik, sharenya turun, dan `minShares` menahannya.

**Angka:** setoran pertama 1.000 HYPE dan 40.000 CLUB, akarnya `6324555320336758663997`. Ani menerima angka itu dikurangi 1000. Budi menyetor 100 HYPE, membayar 4.000 CLUB, dan menerima 632,4555 share. Sesudah swap 10.000 CLUB, setoran 1 wei HYPE bernilai 62,46 wei CLUB dan harus menjadi 63.

**Tes (13):** `1a_share_setoran_pertama`, `1b_token_dan_cadangan_masuk`, `1c_minShares_di_setoran_pertama`, `2a_sesuai_isi_pool`, `2b_fee_lama_tidak_ikut_dibagi`, `2c_club_dibulatkan_ke_atas`, `2d_melebihi_maxClubIn_ditolak`, `2e_kurang_dari_minShares_ditolak`, `2f_kiriman_langsung_tidak_berpengaruh`, `3a_tarik_sesuai_porsi`, `3b_share_dibakar`, `3c_batas_tarik_untuk_dua_token`, `3d_semua_keluar_lalu_masuk_lagi`.

Penahannya: "Selesaikan aturan 1 dulu: share, share terkunci, dan kedua cadangan."

| Salah | Tertangkap oleh |
|---|---|
| `tanpa-cabang-pertama`, `tanpa-kunci`, `kunci-tanpa-potong`, `dijumlah` | 1a, dengan pesan masing-masing. Sisanya tertahan |
| `lupa-cadangan-masuk` | 1b. Sisanya tertahan |
| `ambil-semua-club` | 2a, 2c, 2f |
| `selalu-akar` | 2b |
| `club-bulat-ke-bawah` | 2c |
| `tanpa-batas-club` | 2d |
| `tanpa-batas-share` | 1c, 2e |
| `pakai-saldo` | 2f |
| `bakar-dulu` | 3a, 3c, 3d |
| `tarik-bulat-ke-atas` | 3a, 3c |
| `lupa-bakar` | 3b, 3d |
| `lupa-cadangan-keluar` | 3a, 3d |
| `tarik-tanpa-batas`, `tarik-satu-batas` | 3c |

`awal.sol`: 13 gagal. `solusi`, `benar-bulat-manual`, dan `benar-share-minimum` lulus. Gas terbesar sekitar 327 ribu.

**Petunjuk bertahap:** (1) `Math.sqrt` sudah diimpor. (2) Simpan `totalSupply()` ke variabel sebelum `_mint` atau `_burn`. (3) Hitung semua angka, periksa batas, ubah cadangan dan share, lalu pindahkan token.

## Portofolio 1

**Pelajar menulis semua kodenya sendiri.** Web memberi perilaku yang diminta, sifat yang harus dijaga, angka penerimaan, pertanyaan pemandu, dan daftar tinjauan. Tidak ada kunci jawaban, dan pelajaran harus mengatakannya terus terang. Claude boleh bertanya, memberi petunjuk, dan me-review, tapi tidak menuliskan kodenya.

### Yang dibuat

Pasar pinjaman terisolasi: satu token jaminan, satu token pinjaman, satu oracle, dan angka risiko yang tetap sejak deploy. Tanpa admin. Repo publik baru, dengan nama usulan `isolated-lending`, dibuat dengan `forge init` di `C:\web3\`.

Mengapa bukan AMM dari lab: jawabannya ada di web ini, jadi tidak membuktikan apa pun kepada perekrut. Mengapa ini cukup kecil: satu kontrak dan satu antarmuka oracle, tanpa proxy, tanpa frontend.

Untuk versi inti, kedua token dan harga oracle memakai 18 desimal. Tulis itu sebagai batasan di README, karena USDC asli memakai 6.

| Tindakan | Perilaku yang diminta |
|---|---|
| `supply`, `withdraw` | Penyetor menerima dan menukar share. Penarikan hanya sampai kas yang tersedia |
| `depositCollateral`, `withdrawCollateral` | Jaminan dicatat per orang dan tidak dipinjamkan ke orang lain. Penarikan tidak boleh membuat posisi tidak sehat |
| `borrow`, `repay` | Meminjam hanya kalau posisi sehat sesudahnya dan kas cukup. Pelunasan boleh sebagian |
| Bunga | Bunga tetap per detik, sederhana di antara dua pencatatan. Utang naik, dan nilai penyetor naik sebesar itu juga |
| `liquidate(borrower)` | Hanya kalau tidak sehat. Selalu penuh: melunasi seluruh utang dan mengambil jaminan senilai utang x bonus. Kalau jaminan kurang, likuidator mengambil semuanya, membayar nilainya dibagi bonus, dan sisa utang dihapus sebagai kerugian penyetor |
| Oracle | Mengembalikan harga dan waktunya. Harga nol atau lebih tua dari batas ditolak |

Angka tetap: batas likuidasi 75%, pengali bonus 1,08, umur harga maksimum 1 jam. Untuk versi inti, batas pinjam sama dengan batas likuidasi. Jarak di antara keduanya masuk daftar tambahan.

### Tahap pengerjaan

1. **Inti:** setor, tarik, jaminan, pinjam, lunas. Bunga 0. Tulis tes unit dan P1 sampai P5.
2. **Bunga.** Tambahkan P7 dan P8.
3. **Likuidasi** saat jaminan cukup. Tambahkan P6.
4. **Utang macet**. Tambahkan P10, dan perbaiki P7.
5. **Oracle basi.** Tambahkan P9.
6. **Bukti:** keterjangkauan, mutasi, CI, README.

Setiap tahap ditutup dengan `forge test` hijau dan satu commit. Tambahan yang tidak wajib: bunga dari pemakaian, likuidasi sebagian, jarak LTV, utang minimum, token dengan desimal berbeda.

### Sifat yang harus dijaga

| # | Sifat | Jenis tes yang cocok |
|---|---|---|
| P1 | Token pinjaman di kontrak paling sedikit sebesar milik penyetor dikurangi yang dipinjam | Invariant |
| P2 | Jumlah jaminan semua orang sama dengan totalnya, dan tidak lebih dari saldo kontrak | Invariant |
| P3 | Jumlah share setiap orang sama dengan total share, untuk penyetor dan peminjam | Invariant |
| P4 | Total pinjaman tidak pernah melebihi total milik penyetor | Invariant |
| P5 | Sesudah `borrow` atau `withdrawCollateral` yang berhasil, posisinya sehat | Handler atau fuzz |
| P6 | Posisi sehat tidak bisa dilikuidasi | Fuzz, dengan `vm.expectRevert` |
| P7 | Harga share penyetor tidak pernah turun, kecuali saat utang macet dihapus | Handler, dengan ghost variable |
| P8 | Setor lalu tarik, atau pinjam lalu lunasi, di detik yang sama tidak pernah menguntungkan | Fuzz |
| P9 | Saat harga basi, orang tetap bisa melunasi, menambah jaminan, dan menarik jaminan kalau tidak punya utang. Meminjam ditolak | Unit |
| P10 | Tidak ada akun dengan jaminan nol dan utang lebih dari nol | Invariant |

Jangan menambahkan "utang per share tidak pernah turun" ke daftar. Kedengarannya benar, tapi pembulatan saat melunasi bisa menurunkannya sedikit sekali.

### Angka penerimaan

Jaminan 100 HYPE, dana penyetor 10.000, utang 2.400, bunga 0. Pinjaman dibuat di harga 40. Beri toleransi `1e12` wei untuk pembulatan.

| Harga saat likuidasi | Dibayar | HYPE diambil | HYPE tersisa | Milik penyetor sesudahnya |
|---|---|---|---|---|
| 32 | Ditolak, health factor tepat 1 | | | 10.000 |
| 31 | 2.400 | 83,6129 | 16,3871 | 10.000 |
| 24 | 2.222,2222 | 100 | 0 | 9.822,2222 |
| 22 | 2.037,0370 | 100 | 0 | 9.637,0370 |

Di harga 32, utang yang dibulatkan ke atas 1 wei sudah cukup untuk membuat posisi bisa dilikuidasi. Kalau itu terjadi, pelajar mencari asalnya dan memutuskan apakah itu disengaja.

Tabel ini tidak menguji bunga dan pembulatan. Itu tugas sifat P1 sampai P10.

### Kriteria selesai

1. `git clone --recurse-submodules` ke folder kosong, lalu `forge test`, lulus tanpa langkah lain.
2. CI hijau di GitHub: format, build, dan tes.
3. Fuzz dan invariant memakai paling sedikit 256 run, invariant dengan depth paling sedikit 50. Dengan `fail_on_revert = true`, tidak ada revert.
4. Setiap sifat punya tes yang namanya bisa ditelusuri ke nomornya.
5. Bukti keterjangkauan dan `MUTATIONS.md` ada, seperti di bawah.
6. README menjawab: apa ini, cara menjalankannya, sifat yang dijaga, keputusan yang diambil dan alasannya, keterbatasannya, serta kalimat "belum diaudit, jangan dipakai dengan uang sungguhan".
7. Pelajar bisa menjelaskan setiap sifat tanpa membaca: apa yang rusak kalau sifat itu dilanggar, dan siapa yang rugi.

### Pertanyaan pemandu

Pertanyaan ini tidak dijawab di web. Jawabannya masuk ke README pelajar.

- Setiap konversi aset dan share menyisakan pembagian. Siapa yang sebaiknya mendapat sisanya, di masing-masing fungsi? Apa yang terjadi kalau arahnya dibalik?
- Fungsi mana yang harus mencatat bunga dulu, dan mana yang tidak?
- Fungsi mana yang benar-benar butuh harga? Apa yang terjadi pada peminjam kalau `repay` juga membutuhkannya?
- Peminjam terakhir melunasi semuanya. Apakah hasil pembulatan bisa lebih besar dari total pinjaman yang tercatat?
- Penyetor pertama menyetor sangat sedikit. Bagian mana dari modul 6 yang berlaku di sini?
- Siapa yang menanggung utang macet? Apa yang akan dilakukan penyetor kalau ia melihatnya datang lebih dulu?
- Kalau bonus lebih besar, siapa yang untung dan siapa yang rugi? Di harga berapa utang macet mulai muncul?
- Token apa yang tidak boleh dipakai sebagai jaminan di kontrakmu?

### Membuktikan tesnya bisa gagal

**1. Keterjangkauan.** Invariant yang hijau tidak berarti apa-apa kalau fuzzer tidak pernah sampai ke likuidasi. Tulis sementara dua invariant yang sengaja salah: "likuidasi tidak pernah terjadi" dan "utang macet tidak pernah terjadi", dengan penghitung di handler. **Keduanya harus gagal.** Simpan urutan panggilan yang dilaporkan Foundry di README, lalu hapus kedua invariant itu.

Kalau tetap hijau, handler-nya belum pernah membuat keadaan itu. Biasanya harga tidak pernah turun cukup jauh, atau jumlah pinjamannya selalu jauh di bawah batas.

**2. Mutasi.** Rusak satu baris kontrak sendiri, lalu pastikan ada tes yang menangkapnya.

```powershell
mkdir mutants
# ubah satu baris di src, lalu:
git diff --output=mutants\01-nama.patch
git restore src
.\mutate.ps1
```

`git restore src` membuang semua perubahan di `src` yang belum di-commit. Commit dulu sebelum mulai.

Jenis kerusakan yang bisa dicoba: hapus satu pemeriksaan, balik satu arah pembulatan, tukar urutan dua baris, pakai angka lama. Jangan beri contoh baris dari kontraknya.

`MUTATIONS.md` berisi tabel: sifat, baris yang dirusak, tes yang menangkapnya. Setiap sifat butuh paling sedikit satu mutasi yang tertangkap. Mutasi yang lolos tidak boleh dihapus diam-diam. Tambah tesnya, atau tulis mengapa perubahan itu tidak mengubah perilaku.

Handler yang terlalu rapi adalah penyebab umum mutasi lolos: ia hanya mencoba tindakan yang diizinkan, jadi pemeriksaan yang hilang tidak pernah terasa. Tindakan terlarang diuji terpisah dengan `vm.expectRevert`.

Simpan skrip ini sebagai `proyek/mutate.ps1` di folder modul. Pelajar menyalinnya ke akar repo:

```powershell
# Memasang setiap mutasi di mutants\ satu per satu, lalu memastikan ada tes yang gagal.
if (git status --porcelain -- src test) { 'Commit dulu perubahan di src dan test.'; exit 1 }
forge test 2>$null | Out-Null
if ($LASTEXITCODE) { 'Tes harus lulus dulu tanpa mutasi. Jalankan forge test.'; exit 1 }

$lolos = 0
foreach ($p in Get-ChildItem mutants\*.patch) {
    git apply $p.FullName
    if ($LASTEXITCODE) { "TIDAK TERPASANG  $($p.Name)"; $lolos++; continue }
    try {
        forge build 2>$null | Out-Null
        if ($LASTEXITCODE) { "TIDAK DI-COMPILE $($p.Name)"; $lolos++; continue }
        $hasil = forge test 2>$null | Out-String
        if ($LASTEXITCODE -eq 0) { "LOLOS            $($p.Name)"; $lolos++; continue }
        $nama = [regex]::Matches($hasil, '\[FAIL.*\] ((?:test|invariant)\w*)') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
        "TERTANGKAP       $($p.Name): $($nama -join ', ')"
    } finally {
        git apply -R $p.FullName
        Remove-Item cache\fuzz, cache\invariant -Recurse -Force -ErrorAction SilentlyContinue
    }
}
"$lolos mutasi belum tertangkap."
exit $lolos
```

Contoh keluarannya: `TERTANGKAP 01-nama.patch: invariant_x, test_y`, `LOLOS 02-nama.patch`, `TIDAK DI-COMPILE 03-nama.patch`, lalu "2 mutasi belum tertangkap." Mutasi yang tidak bisa di-compile dihitung belum tertangkap, karena tidak membuktikan apa pun. Setiap mutasi menjalankan semua tes, jadi lamanya kira-kira jumlah mutasi x satu kali `forge test`.

### CI

`forge init` 1.11.0 sudah membuat `.github/workflows/test.yml`. Pelajar membacanya, bukan menulis dari nol:

```yaml
name: CI
permissions: {}
on:
  push:
  pull_request:
  workflow_dispatch:
jobs:
  check:
    name: Foundry project
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@9c091bb21b7c1c1d1991bb908d89e4e9dddfe3e0 # v7.0.0
        with:
          persist-credentials: false
          submodules: recursive
      - name: Install Foundry
        uses: foundry-rs/foundry-toolchain@v1
      - name: Show Forge version
        run: forge --version
      - name: Run Forge fmt
        run: forge fmt --check
      - name: Run Forge build
        run: forge build --sizes
      - name: Run Forge tests
        run: forge test -vvv
```

Yang dijelaskan: kapan berjalan (`on`), izinnya hanya membaca, `submodules: recursive` seperti clone di modul 8, dan `fmt --check` yang gagal kalau formatnya belum rapi. Satu perubahan yang disarankan: tambahkan `with:` berisi `version: v1.11.0` di langkah "Install Foundry", supaya versinya sama dengan di komputer. Kode panjang sesudah `checkout@` adalah nomor commit, jadi isinya tidak bisa diganti diam-diam.

Percobaannya: rusak satu tes di cabang baru, push, lihat tanda merah, lalu perbaiki. Kesalahan yang mungkin muncul: `forge fmt --check` merah (jalankan `forge fmt`), dan pustaka tidak ditemukan (`.gitmodules` belum di-commit).

`mutate.ps1` tidak dijalankan di CI. Ia untuk komputer Windows pelajar.

Di Windows, `forge init` menulis akhir baris CRLF, jadi `forge fmt --check` langsung gagal. Perbaikan yang sudah diuji pada 2026-12-26: `.gitattributes` berisi `* text=auto eol=lf`, lalu `forge fmt`, lalu commit.

### Daftar tinjauan

Dipakai pelajar sebelum menyebut repo ini selesai, dan dipakai Claude saat me-review:

- Apakah setiap perubahan catatan terjadi sebelum transfer?
- Apakah setiap pembagian punya arah pembulatan yang disengaja, dan bisa dijelaskan?
- Apakah semua fungsi yang memakai total sudah mencatat bunga?
- Apakah harga diperiksa umur dan nilainya di satu tempat saja?
- Apakah ada jalan keluar bagi pengguna saat oracle mati?
- Apakah ada fungsi yang membaca `balanceOf` untuk menghitung harga share?
- Apakah pesan galat memuat angka yang membantu?
- Apakah README menyebut batasan yang diketahui, dan tidak menyebut "aman" atau "teruji penuh"?
- Apakah ada rahasia, `.env`, atau alamat pribadi di riwayat git?

## Visual

Tiga komponen di `visual/`, diimpor tanpa props. Hitungan ditaruh di fungsi murni yang terpisah dari tampilan, dan tabel di bawah menjadi tesnya. Bandingkan dengan toleransi setengah angka terakhir yang ditulis.

### 1. `KurvaPool`

**Pertanyaan:** mengapa pesanan dua kali lebih besar tidak memberi hasil dua kali lipat?

Kurva `x*y=k` dengan titik keadaan pool. Penggeser jumlah CLUB yang dijual (0 sampai 40.000) dan sakelar fee 0,3%. Titik lama, titik baru, dan dua sisi pergerakannya terlihat. Pool awal 1.000 HYPE dan 40.000 CLUB, harga 40.

**Tertutup sampai pelajar menebak:** untuk penjualan 40.000 CLUB, berapa HYPE yang keluar? Pilihan 1.000, 800, 500. Jawaban 500. Sebelum menebak, penggeser berhenti di 10.000. Hasil 200 HYPE untuk 10.000 boleh terlihat sebagai pancingan.

| Dijual | HYPE keluar | Harga rata-rata | Harga sesudahnya | Dampak harga |
|---|---|---|---|---|
| 100 | 2,4938 | 40,1 | 40,2002 | 0,249% |
| 1.000 | 24,3902 | 41 | 42,025 | 2,439% |
| 5.000 | 111,1111 | 45 | 50,625 | 11,111% |
| 10.000 | 200 | 50 | 62,5 | 20% |
| 20.000 | 333,3333 | 60 | 90 | 33,333% |
| 40.000 | 500 | 80 | 160 | 50% |

Dengan fee 0,3%:

| Dijual | HYPE keluar | Harga rata-rata | Harga sesudahnya | Selisih dari harga awal | k sesudahnya |
|---|---|---|---|---|---|
| 1.000 | 24,3189 | 41,1204 | 42,0219 | 2,725% | 40.002.927 |
| 10.000 | 199,5197 | 50,1204 | 62,4625 | 20,192% | 40.024.014 |
| 20.000 | 332,6660 | 60,1204 | 89,9100 | 33,467% | 40.040.040 |
| 40.000 | 499,2489 | 80,1204 | 159,7600 | 50,075% | 40.060.090 |

Dampak = `1 - HYPE keluar x 40 / CLUB dijual`. Dengan fee, angka itu mencakup fee 0,3%, jadi beri nama "selisih dari harga awal". `k` awal 40.000.000.

**Penyederhanaan:** satu pool, satu pesanan, tanpa gas, dan tanpa arbitrase sesudahnya.

### 2. `LpVsSimpan`

**Pertanyaan:** harga naik dua kali. Siapa yang lebih kaya, LP atau orang yang hanya menyimpan?

Penggeser perubahan harga dari 0,25x sampai 5x, skala logaritma. Dua batang: nilai posisi LP dan nilai kalau disimpan. Di bawahnya isi posisi LP. Setoran awal 1.000 HYPE dan 40.000 USDC di harga 40, tanpa fee. Pool ini hanya milik satu LP.

**Tertutup sampai pelajar menebak:** untuk 2x, LP lebih kaya, sama, atau lebih miskin dari penyimpan? Jawaban: lebih miskin 5,719%, walaupun keduanya untung dibanding modal awal.

| Perubahan | Harga | HYPE | USDC | Nilai LP | Disimpan | Selisih |
|---|---|---|---|---|---|---|
| 0,25x | 10 | 2.000 | 20.000 | 40.000 | 50.000 | -20,000% |
| 0,5x | 20 | 1.414,21 | 28.284,27 | 56.568,54 | 60.000 | -5,719% |
| 0,8x | 32 | 1.118,03 | 35.777,09 | 71.554,18 | 72.000 | -0,619% |
| 1x | 40 | 1.000 | 40.000 | 80.000 | 80.000 | 0% |
| 1,25x | 50 | 894,43 | 44.721,36 | 89.442,72 | 90.000 | -0,619% |
| 1,5x | 60 | 816,50 | 48.989,79 | 97.979,59 | 100.000 | -2,020% |
| 2x | 80 | 707,11 | 56.568,54 | 113.137,08 | 120.000 | -5,719% |
| 3x | 120 | 577,35 | 69.282,03 | 138.564,06 | 160.000 | -13,397% |
| 4x | 160 | 500 | 80.000 | 160.000 | 200.000 | -20,000% |
| 5x | 200 | 447,21 | 89.442,72 | 178.885,44 | 240.000 | -25,464% |

Tampilkan juga fee yang dibutuhkan supaya impas. Di 2x: 6.862,92 USDC.

**Penyederhanaan:** tanpa fee, dan harga pool selalu sama dengan harga pasar. Di dunia nyata yang menyamakannya adalah pelaku arbitrase, dan untung mereka datang dari LP.

### 3. `PosisiPinjaman`

**Pertanyaan:** kapan posisi ini dilikuidasi, dan kapan kerugiannya pindah ke penyetor?

Penggeser harga HYPE dari 45 turun ke 20. Jaminan 100 HYPE, utang 2.400 USDC, batas likuidasi 75%, bonus 8%, likuidasi penuh. Satu batang nilai jaminan dibagi menjadi: milik likuidator, kembali ke peminjam, dan bagian utang yang tidak tertutup. Garis batas likuidasi terlihat **sesudah** tebakan.

**Tertutup sampai pelajar menebak:** (a) harga saat posisi mulai bisa dilikuidasi: di bawah 32. Pilihan 32, 24, 30. (b) Di harga 24, siapa yang menanggung kekurangannya: peminjam, likuidator, atau penyetor. Jawaban: penyetor.

| Harga | Health factor | Dibayar | HYPE diambil | HYPE kembali | Untung likuidator | Utang macet |
|---|---|---|---|---|---|---|
| 40 | 1,25 | | | | | |
| 36 | 1,125 | | | | | |
| 33 | 1,03125 | | | | | |
| 32 | 1 (sehat) | | | | | |
| 31 | 0,96875 | 2.400 | 83,6129 | 16,3871 (508,00) | 192 | 0 |
| 28 | 0,875 | 2.400 | 92,5714 | 7,4286 (208,00) | 192 | 0 |
| 26 | 0,8125 | 2.400 | 99,6923 | 0,3077 (8,00) | 192 | 0 |
| 25,92 | 0,81 | 2.400 | 100 | 0 | 192 | 0 |
| 25 | 0,78125 | 2.314,8148 | 100 | 0 | 185,19 | 85,1852 |
| 24 | 0,75 | 2.222,2222 | 100 | 0 | 177,78 | 177,7778 |
| 22 | 0,6875 | 2.037,0370 | 100 | 0 | 162,96 | 362,9630 |
| 20 | 0,625 | 1.851,8519 | 100 | 0 | 148,15 | 548,1481 |

Rumus: harga likuidasi `utang / (jaminan x 0,75)`. Utang macet mulai di bawah `utang x 1,08 / jaminan = 25,92`, bukan di 24. Di antara 24 dan 25,92 jaminannya masih lebih bernilai dari utang, tapi tidak cukup untuk bonus.

Tekankan bahwa likuidasi terjadi begitu ada yang memanggilnya, bukan otomatis. Penggeser menunjukkan likuidasi di harga itu, bukan perjalanan harga.

**Penyederhanaan:** likuidasi penuh dalam satu kali (Aave membatasi 50% dalam banyak kasus), tanpa bunga, gas, dan biaya menjual jaminan. Batas pinjam dianggap sama dengan batas likuidasi.

## Wawancara

| Pertanyaan | Poin jawaban |
|---|---|
| Jelaskan cara AMM menentukan harga, dan mengapa pesanan besar mendapat harga lebih buruk | `x*y=k`. Harga adalah perbandingan cadangan. Pesanan menggeser cadangan selagi berjalan. Yang menentukan adalah besarnya dibanding isi pool |
| Apa beda dampak harga dan slippage? Bagaimana melindungi pengguna? | Dampak dari pesanan sendiri dan bisa dihitung. Slippage dari perubahan sebelum eksekusi. `minAmountOut` dihitung di luar rantai, ditambah `deadline`. Menghitungnya di transaksi yang sama tidak melindungi |
| Kapan menjadi LP lebih buruk dari menyimpan? | Harga menjauh ke arah mana pun dan fee tidak menutupnya. Di 2x selisihnya 5,7%. Hilang kalau harga kembali |
| Kamu butuh harga untuk pasar pinjaman. Apa yang kamu pilih, dan apa yang masih bisa salah? | Harga stok bisa digeser dalam satu transaksi. TWAP lebih mahal digeser tapi terlambat. Feed luar bisa basi atau berhenti. Periksa umur sesuai heartbeat, nilai nol, dan desimal. Tetap izinkan pelunasan saat harga mati |
| Bagaimana utang macet terjadi walaupun jaminan lebih besar dari utang saat meminjam? | Harga turun cepat, likuidator terlambat atau tidak untung, pool dangkal, oracle terlambat. Mulai sebelum nilai jaminan sama dengan utang, karena ada bonus. Penyetor atau dana cadangan yang menanggung |
| LST jatuh ke 0,95 di pasar, tapi penerbitnya tetap menukar 1,02. Bagaimana kamu menilainya sebagai jaminan? | Tidak ada jawaban tunggal. Sebut risiko dua pilihan, antrean keluar, siapa yang membeli saat likuidasi, serta batas likuidasi dan plafon |
| Sebutkan satu invariant dari Portofolio 1. Bagaimana kamu tahu tesnya bisa gagal? | Jawaban pelajar sendiri: sifatnya, siapa yang rugi kalau dilanggar, mutasi yang menangkapnya, dan bukti fuzzer mencapai keadaan itu |

## Keputusan lead dan yang belum pasti

- Portofolio 1 adalah pasar pinjaman terisolasi, terpisah dari AMM.
- `mutate.ps1` diberikan di `proyek/`.
- Modul boleh `siap-dicoba` sebelum repo portofolio selesai. Bukti Tahap 2 tetap menunggu repo itu.
- Bagian 8 dan 13 dibuat singkat, masing-masing paling banyak sekitar 200 kata.
- Visual diimpor tanpa props: `./visual/KurvaPool`, `./visual/LpVsSimpan`, `./visual/PosisiPinjaman`.
- `TwapPool` ada di `contoh/TwapPool.sol`.

### Belum dijalankan

- Halaman web dengan kedua lab. Keduanya baru dijalankan lewat mesin browser dari Node, dan tidak di forge.
- `TwapPool` di komponen Penjelajah. Urutan panggilannya sudah lulus di mesin yang sama.
- Ketiga visual, karena komponennya belum ada. Yang diuji hanya angkanya.
- Workflow GitHub. Isinya dari `forge init`, tapi belum pernah di-push. Tambahan `version: v1.11.0` juga belum dicoba di sana.
- `git clone --recurse-submodules` untuk repo portofolio di komputer pengguna. Gangguannya mungkin sama dengan modul 8.

### Belum pasti

- Apakah pemula bisa menyelesaikan portofolio dengan petunjuk sebanyak ini. Bagian tersulit kemungkinan pembulatan dan penghapusan utang macet. Ini perlu dilihat saat pengguna mengerjakannya.
- Modul ini panjang: 18 bagian, 2 lab, 3 visual, dan 1 proyek. Kalau pemeriksa menilai terlalu berat, bagian 8 dan 13 yang paling mudah dipersingkat.
- Angka on-chain Aave, Chainlink, dan Uniswap di tabel Fakta bisa berubah. Pelajaran sebaiknya memakai angka contoh, dan hanya menyebut angka nyata dengan tanggalnya.

## Perbaikan dari uji pemula (2026-12-26)

- Tes lab sekarang memeriksa `minAmountOut` dan `deadline` di kedua arah, dan urutan catat lalu kirim di semua fungsi, termasuk sebelum token masuk. Penarikan juga diuji sesudah ada kiriman langsung. Delapan contoh `salah-*` baru menjaganya.
- `mutate.ps1` melewatkan nama invariant kalau kontrak tesnya hanya punya satu, karena forge 1.11.0 menulis namanya di baris lain. Sudah diperbaiki dan diuji dengan kedua bentuk keluaran.
- Spesifikasi portofolio: P3 diperjelas, utang dicatat sebagai share utang, dan bunga dipilih saat deploy (boleh 0).
