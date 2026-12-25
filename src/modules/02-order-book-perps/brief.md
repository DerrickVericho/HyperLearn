# Brief: order book dan perps

Modul 2, Tahap 1. Leverage, margin, long, dan short hanya diingatkan dalam satu paragraf. Modul ini menjelaskan mekanisme, bukan saran trading.

## Tujuan

Setelah modul ini, pelajar bisa:

1. Menentukan apakah harga dan ukuran order valid di Hyperliquid dari `szDecimals`.
2. Menelusuri hasil order ALO, GTC, dan IOC terhadap sebuah book: fill, sisa, posisi antrean, atau penolakan.
3. Mengurutkan aksi dalam satu bundle dan menjelaskan kenapa urutan itu melindungi market maker.
4. Membedakan oracle price, mark price, dan harga transaksi terakhir, serta menyebut kegunaan masing-masing.
5. Menghitung funding per jam dari premium.
6. Menghitung harga likuidasi, batas backstop, dan harga saat equity nol untuk satu posisi isolated, lalu menjelaskan peran ADL.

| Tujuan | Dijawab oleh |
|---|---|
| 1, 2 | Simulasi 1, kuis 1 dan 2 |
| 3 | Simulasi 1 mode satu blok, kuis 3 |
| 4 | Pelajaran, kuis 4 |
| 5 | Pelajaran, kuis 5 |
| 6 | Simulasi 2, kuis 6 dan 7 |

## Fakta

`HL` = `https://hyperliquid.gitbook.io/hyperliquid-docs`. API = `POST https://api.hyperliquid.xyz/info`.

### Order book

| Fakta | Sumber | Dicek |
|---|---|---|
| State HyperCore memuat order book untuk setiap aset. Harga kelipatan tick, ukuran kelipatan lot, match dengan prioritas harga lalu waktu | HL/hypercore/order-book | 2026-12-25 |
| Margin dicek saat order dibuka, dan dicek lagi untuk sisi yang antre saat match | HL/hypercore/order-book | 2026-12-25 |
| Harga maksimal 5 angka penting dan maksimal `6 - szDecimals` desimal untuk perp (`8 - szDecimals` untuk spot). Harga bilangan bulat selalu boleh | HL/for-developers/api/tick-and-lot-size | 2026-12-25 |
| Ukuran maksimal `szDecimals` desimal | HL/for-developers/api/tick-and-lot-size | 2026-12-25 |
| HYPE perp: `szDecimals` 2, `maxLeverage` 10, `marginTableId` 52. Jadi harga maksimal 4 desimal, lot 0.01 | API `metaAndAssetCtxs` | 2026-12-25 |
| Di sekitar 68.8, tick efektif HYPE adalah 0.001 karena batas 5 angka penting | Turunan dari dua baris di atas, cocok dengan API `l2Book` | 2026-12-25 |
| Nilai order minimum $10 (`MinTradeNtl`) | HL/for-developers/api/error-responses | 2026-12-25 |
| ALO dibatalkan kalau akan langsung match. IOC membatalkan bagian yang tidak terisi. GTC tanpa perlakuan khusus, sisanya antre | HL/for-developers/api/exchange-endpoint | 2026-12-25 |
| Pesan error: `BadAloPx`, `IocCancel`, `Tick`, `MissingOrder` | HL/for-developers/api/error-responses | 2026-12-25 |
| Order yang bertemu order sendiri membatalkan order yang antre, tanpa fill dan tanpa fee. Order penyerang lanjut | HL/trading/self-trade-prevention | 2026-12-25 |
| `l2Book` mengembalikan maksimal 20 level per sisi: `px`, `sz`, dan `n` (jumlah order). Ukuran tiap order tidak ada | HL/for-developers/api/info-endpoint, API `l2Book` | 2026-12-25 |
| API info mengizinkan panggilan dari browser (`access-control-allow-origin: *`) | Header jawaban API, diuji dengan origin `http://localhost:4321` | 2026-12-25 |
| Bobot `l2Book` 2, dari batas 1200 per menit per IP | HL/for-developers/api/rate-limits-and-user-limits | 2026-12-25 |

### Urutan aksi

| Fakta | Sumber | Dicek |
|---|---|---|
| Aksi diurutkan di dalam tiap bundle (docs: consensus batch): (1) aksi yang tidak mengirim GTC atau IOC, (2) cancel, (3) aksi yang mengirim minimal satu GTC atau IOC | HL/hypercore/order-book | 2026-12-25 |
| Di dalam satu kategori, urutannya mengikuti usulan block proposer | HL/hypercore/order-book | 2026-12-25 |
| Modify masuk kategori berdasarkan order baru yang dipasangnya | HL/hypercore/order-book | 2026-12-25 |
| Kategori 1 mencakup order ALO dan aksi non-order | Turunan dari definisi docs, cocok dengan data blok | 2026-12-25 |
| Tujuannya melindungi maker dari toxic flow, sehingga spread lebih rapat. Prioritas cancel dan ALO juga berlaku di mempool dan menjangkau beberapa blok | HL/for-developers/api/optimizing-latency | 2026-12-25 |
| Docs: biasanya 1-2 bundle per blok. Pengukuran 30 blok mainnet: urutan 1, 2, 3 terlihat, dengan minimal 1-4 bundle per blok dan paling sering 2-3 | HL/hypercore/order-book; `POST https://rpc.hyperliquid.xyz/explorer` (`blockDetails`), blok 1270824959-1270825075 | 2026-12-25 |
| Cancel diprioritaskan di mempool hanya kalau memakai flag `fast` | HL/for-developers/api/exchange-endpoint | 2026-12-25 |
| Pengecualian prioritas waktu: ALO berusia di bawah 400 ms di ekor antrean diurutkan menurut priority fee. IOC juga bisa membayar priority fee, tetapi cancel tetap didahulukan | HL/for-developers/api/priority-fees | 2026-12-25 |

### Harga dan funding

| Fakta | Sumber | Dicek |
|---|---|---|
| Oracle price adalah weighted median harga spot dari beberapa bursa per validator, lalu weighted median antar-validator menurut stake. Diperbarui sekitar tiap 3 detik | HL/hypercore/oracle | 2026-12-25 |
| Untuk aset yang spot utamanya di Hyperliquid (contoh docs: HYPE), sumber luar tidak dipakai sampai likuiditasnya cukup | HL/hypercore/oracle | 2026-12-25 |
| Mark price adalah median dari: (a) oracle + EMA 150 detik dari selisih mid dan oracle, (b) median best bid, best ask, dan transaksi terakhir, (c) weighted median harga mid perp di Binance, OKX, Bybit, Gate IO, MEXC | HL/trading/robust-price-indices | 2026-12-25 |
| Kalau tepat dua dari tiga input tersedia, EMA 30 detik dari input (b) ikut masuk median | HL/trading/robust-price-indices | 2026-12-25 |
| Mark price diperbarui setiap kali validator menerbitkan oracle price baru, jadi keduanya sekitar tiap 3 detik | HL/trading/robust-price-indices | 2026-12-25 |
| Mark dipakai untuk margin, likuidasi, TP/SL, dan unrealized PnL. Oracle dipakai untuk funding | HL/trading/robust-price-indices | 2026-12-25 |
| `F = P + clamp(0.0001 - P, -0.0005, 0.0005)` adalah rate 8 jam. Yang dibayar tiap jam `F / 8`. `P` disampel tiap 5 detik dan dirata-rata selama satu jam | HL/trading/funding | 2026-12-25 |
| Rumus itu cocok dengan 14 hari `fundingHistory` HYPE, ETH, dan BTC (336 jam per aset, selisih maksimum 5e-11) | API `fundingHistory` | 2026-12-25 |
| `premium = (max(impact_bid - oracle, 0) - max(oracle - impact_ask, 0)) / oracle` | HL/trading/funding | 2026-12-25 |
| Impact notional: 20.000 USDC untuk BTC dan ETH, 6.000 USDC untuk aset lain | HL/trading/contract-specifications | 2026-12-25 |
| Pembayaran = ukuran posisi × oracle price × rate. Rate positif berarti long membayar short. Antar-trader, tanpa potongan protokol | HL/trading/funding | 2026-12-25 |
| Batas funding 0.5% per jam | HL/trading/funding | 2026-12-25 |
| HIP-3 memakai rumus premium lain. Cukup disebut dalam satu kalimat | HL/trading/funding | 2026-12-25 |

### Margin, likuidasi, ADL

| Fakta | Sumber | Dicek |
|---|---|---|
| Maintenance margin rate = setengah dari initial margin rate pada leverage maksimum aset. Rentang docs: 1.25% (40x) sampai 16.7% (3x) | HL/trading/liquidations | 2026-12-25 |
| HYPE: 0-20 juta USDC maksimal 10x, di atasnya 5x. Rate-nya 5%, lalu 10% dengan deduction 1.000.000 | HL/trading/margin-tiers, API `metaAndAssetCtxs` | 2026-12-25 |
| `maintenance_margin = notional × rate - deduction` | HL/trading/margin-tiers | 2026-12-25 |
| Equity di bawah maintenance margin: posisi dicoba ditutup dengan market order ke book. Sisa collateral tetap milik trader, tanpa clearance fee | HL/trading/liquidations | 2026-12-25 |
| Posisi di atas 100.000 USDC: order likuidasi pertama hanya 20% posisi. Sesudah likuidasi sebagian ada cooldown 30 detik, dan selama itu order berikutnya untuk seluruh posisi | HL/trading/liquidations | 2026-12-25 |
| Equity di bawah 2/3 maintenance margin tanpa likuidasi book yang berhasil: posisi dan margin pindah ke liquidator vault, bagian dari HLP. Maintenance margin tidak dikembalikan | HL/trading/liquidations | 2026-12-25 |
| Backstop isolated hanya mengambil posisi dan margin isolated itu. Backstop cross mengambil semua posisi cross dan margin cross | HL/trading/liquidations | 2026-12-25 |
| `liq_price = price - side × margin_available / size / (1 - l × side)`, dengan `l` = maintenance margin rate | HL/trading/liquidations | 2026-12-25 |
| Rumus itu cocok dengan `liquidationPx` tiga posisi isolated di mainnet (long BTC, short BTC, long SOL) | API `clearinghouseState` | 2026-12-25 |
| Leverage yang dipilih memengaruhi harga likuidasi isolated, tetapi tidak untuk cross | HL/trading/liquidations | 2026-12-25 |
| ADL berjalan kalau nilai akun atau posisi isolated negatif. Lawan yang untung diurutkan dengan `(mark / entry) × (notional / account_value)` dan ditutup pada mark price sebelumnya | HL/trading/auto-deleveraging | 2026-12-25 |

### Perbedaan docs dan kondisi asli

- **Jumlah bundle.** Halaman order book menulis "usually 1-2", halaman latency menulis "a few", dan pengukuran menunjukkan 1-4. Pengukuran menganggap urutan transaksi di explorer sama dengan urutan eksekusi. Di pelajaran tulis "beberapa bundle".
- **Contoh funding di docs** menulis interval 1 jam dengan hasil 0.95%. Angka itu rate 8 jam. Yang dibayar per jam 0.11875%, sesuai rumus dan data API.
- **"11.6% APR"** untuk funding 0.00125% per jam adalah hasil bunga majemuk. Hitungan sederhananya 10.95% per tahun.
- **Ukuran order likuidasi.** Ringkasan docs menulis "full size", bagian Partial Liquidations menulis 20% untuk posisi besar. Pakai yang kedua karena lebih khusus.
- **Latency.** Halaman overview menulis median 0.2 detik, halaman latency menulis sekitar 380 ms untuk cancel dan ALO. Jangan sebut angka latency di pelajaran.
- **`MAINTENANCE_LEVERAGE`** tidak didefinisikan di docs. Untuk HYPE tier pertama nilainya 20, bukan 10. Dipastikan lewat `liquidationPx` dari API.
- **Rumus indeks ADL** tidak menjelaskan short. Untuk short yang untung, `mark / entry` kurang dari 1. Sebut "berdasarkan unrealized PnL dan leverage" dan jangan membuat simulasi antrean ADL.

## Lab

Modul ini **tidak punya lab Solidity** dan tidak punya folder `lab/`. Latihannya dua simulasi di bawah. Dalam alur lihat, tebak, tulis, jalankan, rusak: bagian "tulis" berarti menulis tebakan angka sebelum menekan tombol, dan "rusak" berarti mencoba input yang ditolak.

Kesalahan umum yang harus tertangkap tes logika:

| Kesalahan | Tertangkap oleh |
|---|---|
| Memakai tick tetap, bukan 5 angka penting | T1-T8 |
| Fill memakai harga order penyerang, bukan harga order yang antre | OB2, OB3 |
| ALO di harga best ask dianggap tidak menyeberang | OB4 |
| Sisa IOC ikut antre | OB3 |
| Dalam satu harga, order baru didahulukan | OB6 |
| Cancel dijalankan sebelum ALO | BL2 |
| GTC yang tidak menyeberang diperlakukan seperti ALO | BL3 |
| Tanda short terbalik atau pembagi `1 - l` dipakai untuk short | LQ2 |
| Batas backstop dihitung sebagai 2/3 harga likuidasi | LQ1-LQ3 |
| Notional untuk maintenance margin memakai harga entry | LQ4 |

## Visual

Dua komponen di `visual/`. Logika ditulis sebagai fungsi murni, terpisah dari React, dengan tes Vitest. Label tidak boleh mengandalkan warna saja. Semua aksi bisa dilakukan dengan keyboard, dan animasi mati kalau reduced motion aktif.

### Simulasi 1: order book

**Angka.** Aset HYPE perp, `szDecimals` 2. Simpan harga sebagai integer × 10^4 dan ukuran sebagai integer × 10^2, diubah dari string desimal. Jangan memakai floating point untuk match.

**State**

```text
Order  { id, pemilik, sisi: 'beli' | 'jual', harga, sisa }
Book   { order antre, idBerikutnya }
Log    daftar hasil setiap aksi
```

`id` naik terus dan menjadi urutan waktu. Level diurutkan dari harga terbaik. Dalam satu level, `id` kecil di depan.

**Book latihan** (kondisi awal dan tombol reset)

| id | Pemilik | Sisi | Harga | Ukuran |
|---|---|---|---|---|
| 1 | Ana | jual | 68.82 | 5 |
| 2 | Budi | jual | 68.82 | 3 |
| 3 | Citra | jual | 68.83 | 10 |
| 4 | Dewi | jual | 68.85 | 20 |
| 5 | Eka | beli | 68.80 | 4 |
| 6 | Fajar | beli | 68.80 | 6 |
| 7 | Gita | beli | 68.79 | 8 |
| 8 | Hadi | beli | 68.77 | 15 |

Order berikutnya mendapat id 9.

**Input.** Pemilik (`Kamu` atau `Tara`), sisi, harga, ukuran, tipe (ALO, GTC, IOC), dan tombol cancel di setiap order milik `Kamu`. Pilihan `Tara` dipakai supaya pelajar bisa melihat order miliknya terisi orang lain.

**Aturan order**, dijalankan berurutan dan berhenti di penolakan pertama:

1. Harga dan ukuran harus angka desimal positif. Selain itu: `Format`.
2. Ukuran maksimal 2 desimal. Selain itu: `Lot` (nama buatan simulasi).
3. Buang nol di belakang. Harga valid kalau bilangan bulat, atau maksimal 4 desimal **dan** maksimal 5 angka penting. Selain itu: `Tick`.
4. Harga limit × ukuran minimal $10. Selain itu: `MinTradeNtl`.
5. Order menyeberang kalau beli dengan harga >= best ask, atau jual dengan harga <= best bid.
6. ALO yang menyeberang ditolak seluruhnya dengan `BadAloPx` beserta best bid dan best ask. Book tidak berubah dan id tidak terpakai.
7. GTC dan IOC dicocokkan dari harga terbaik, lalu id terkecil, selama ukuran masih ada dan harga menyeberang. Harga fill adalah harga order yang antre.
8. Kalau order yang antre milik pemilik yang sama, order antre itu dibatalkan tanpa fill dan pencocokan lanjut.
9. Sisa GTC dan ALO masuk antrean paling belakang di harganya dengan id baru. Sisa IOC dibatalkan. IOC tanpa fill sama sekali menghasilkan `IocCancel`.
10. Cancel berhasil kalau id masih antre dan milik pengirim. Selain itu: `MissingOrder`.

**Tampilan hasil.** Daftar fill (id lawan, ukuran, harga), total terisi, harga rata-rata, sisa, dan posisi antrean ("di depanmu: 10 HYPE").

#### Validasi harga dan ukuran

| # | Input | Hasil | Alasan |
|---|---|---|---|
| T1 | harga `68.822` | valid | 5 angka penting, 3 desimal |
| T2 | harga `68.8225` | `Tick` | 6 angka penting |
| T3 | harga `68.8200` | valid | Nol di belakang dibuang |
| T4 | harga `123.456` | `Tick` | 6 angka penting. `123.45` valid |
| T5 | harga `123456` | valid | Bilangan bulat. `12345.6` tidak valid |
| T6 | harga `8.1234` | valid | 5 angka penting, 4 desimal. `8.12345` tidak valid |
| T7 | harga `0.12345` | `Tick` | 5 desimal, batasnya 4. `0.1234` valid |
| T8 | ukuran `0.005` | `Lot` | Lebih dari 2 desimal. `0.01` lolos aturan 2 |
| T9 | beli `0.14` di `68.82` | `MinTradeNtl` | $9.6348. Ukuran `0.15` valid ($10.323) |

T1-T8 menguji fungsi validasi harga dan ukuran saja, tanpa aturan 4.

#### Contoh hitungan, mode biasa

Setiap contoh mulai dari book latihan yang baru di-reset.

| # | Aksi | Hasil pasti |
|---|---|---|
| OB1 | Kamu GTC beli 6 di 68.82 | Fill 5 dari #1 dan 1 dari #2, semuanya 68.82. Nilai 412.92. #2 tersisa 2. Tidak ada sisa |
| OB2 | Kamu GTC beli 20 di 68.83 | Fill 5 + 3 di 68.82 dan 10 di 68.83. Terisi 18, nilai 1238.86, rata-rata 68.825556. Sisa 2 antre sebagai #9 di 68.83. Best bid 68.83, best ask 68.85 |
| OB3 | Kamu IOC jual 30 di 68.79 | Fill 4 + 6 di 68.80 dan 8 di 68.79. Terisi 18, nilai 1238.32, rata-rata 68.795556. Batal 12. Best bid 68.77, best ask 68.82 |
| OB4 | Kamu ALO beli 2 di 68.82, lalu ALO beli 2 di 68.81 | Pertama `BadAloPx` (68.80 / 68.82), book tetap. Kedua antre sebagai #9, best bid 68.81 |
| OB5 | Kamu IOC beli 1 di 68.81 | `IocCancel`, tanpa fill, book tetap |
| OB6 | Kamu ALO beli 2 di 68.80, lalu Tara GTC jual 11 di 68.80 | Di depanmu 10. Fill Tara: 4 (#5), 6 (#6), 1 (#9 milikmu). Milikmu tersisa 1 dan sekarang paling depan |
| OB7 | Kamu ALO jual 5 di 68.81, lalu GTC beli 6 di 68.82 | #9 dibatalkan tanpa fill. Lalu fill 5 (#1) dan 1 (#2) di 68.82. #2 tersisa 2 |

#### Mode satu blok

Pelajar menyusun daftar aksi menurut urutan datang, lalu menekan "Jalankan blok". Hasil ditampilkan berdampingan dari salinan book yang sama:

- **Urutan datang**: aksi dijalankan apa adanya.
- **Urutan Hyperliquid**: stable sort menurut kategori, lalu dijalankan.

| Kategori | Aksi di simulasi |
|---|---|
| 1 | Order ALO, dan satu aksi non-order "ubah leverage" yang tidak mengubah book |
| 2 | Cancel |
| 3 | Order GTC dan IOC, termasuk GTC yang tidak menyeberang |

Validasi dan pengecekan ALO dilakukan saat aksi mendapat giliran, bukan saat dimasukkan ke daftar. Id diberikan saat order mulai antre. Cancel hanya bisa menunjuk order yang sudah ada sebelum blok. Penolakan satu aksi tidak menghentikan aksi lain. Animasi cukup memindahkan kartu aksi dari urutan datang ke urutan kategori. Dengan reduced motion, langsung tampilkan hasilnya.

**BL1, quote basi.** Tambahan awal: #9 Kamu jual 5 di 68.81. Aksi datang: Tara IOC beli 10 di 68.82; Kamu cancel #9; Kamu ALO jual 5 di 68.84.

| | Urutan datang | Urutan Hyperliquid |
|---|---|---|
| Eksekusi | IOC, cancel, ALO | ALO, cancel, IOC |
| Fill Tara | 5 dari #9 di 68.81, 5 dari #1 di 68.82. Rata-rata 68.815 | 5 dari #1, 3 dari #2 di 68.82. Terisi 8, batal 2 |
| Cancel | `MissingOrder` | Berhasil |
| Order baru Kamu | #10 antre di 68.84 | #10 antre di 68.84 |
| Best bid / ask | 68.80 / 68.82 | 68.80 / 68.83 |

**BL2, cancel dan ALO.** Aksi datang: Ana cancel #1; Budi cancel #2; Kamu ALO beli 3 di 68.82.

| | Urutan datang | Urutan Hyperliquid |
|---|---|---|
| ALO | Antre sebagai #9 | `BadAloPx` (68.80 / 68.82), karena #1 dan #2 masih ada |
| Best bid / ask | 68.82 / 68.83 | 68.80 / 68.83 |

**BL3, GTC kehilangan antrean.** Aksi datang: Kamu GTC beli 2 di 68.81; Kiki ALO beli 2 di 68.81; Tara IOC jual 3 di 68.81.

| | Urutan datang | Urutan Hyperliquid |
|---|---|---|
| Antrean di 68.81 | Kamu, Kiki | Kiki, Kamu |
| Fill Tara | 2 dari Kamu, 1 dari Kiki | 2 dari Kiki, 1 dari Kamu |
| Sisa | Kiki 1 | Kamu 1 |

BL1-BL3 tersedia sebagai tombol skenario.

#### Snapshot HYPE asli

- Tombol "Muat book HYPE asli" mengirim `{"type":"l2Book","coin":"HYPE"}`. Tidak ada polling otomatis. Batas waktu 5 detik.
- `levels[0]` adalah bid, `levels[1]` adalah ask. Periksa: kedua sisi tidak kosong, harga dan ukuran positif, best bid < best ask.
- Setiap level menjadi satu order dengan pemilik "Pasar" dan ukuran `sz`. Tampilkan `n` sebagai "n order" karena ukuran per order tidak tersedia. Id diberikan dari ask terbaik ke terburuk, lalu bid terbaik ke terburuk. Level snapshot tidak melewati aturan 1-4.
- Tampilkan waktu snapshot dari `time`, dan tulis bahwa order di sini tidak pernah dikirim ke Hyperliquid.
- Kalau gagal, tampilkan pesan dan biarkan book yang sedang dipakai. Tawarkan snapshot rekaman di bawah.
- Kalau order menghabiskan semua level yang dimuat, tulis bahwa book asli mungkin masih lebih dalam.

Snapshot rekaman, 2026-12-25 14:51:13 UTC, 5 level teratas (dipakai juga sebagai data tes):

| Bid `px` | `sz` | `n` | Ask `px` | `sz` | `n` |
|---|---|---|---|---|---|
| 68.827 | 4.53 | 1 | 68.828 | 142.97 | 3 |
| 68.826 | 12.3 | 3 | 68.829 | 183.17 | 3 |
| 68.825 | 0.18 | 1 | 68.83 | 86.71 | 2 |
| 68.824 | 5.81 | 1 | 68.832 | 17.01 | 2 |
| 68.823 | 0.18 | 1 | 68.834 | 117.65 | 2 |

**SN1.** Kamu IOC beli 200 di 68.829. Fill 142.97 di 68.828 dan 57.03 di 68.829. Nilai 13765.65703, rata-rata 68.828285. Level 68.829 tersisa 126.14.

**Penyederhanaan** (ditampilkan di dekat simulasi)

- Satu blok berisi satu bundle. Blok asli bisa berisi beberapa.
- Satu aksi berisi satu order. Di Hyperliquid, satu aksi bisa membawa banyak order, dan satu GTC atau IOC saja membuat seluruh aksi masuk kategori 3.
- Tanpa margin, fee, priority fee, modify, reduce-only, trigger order, dan batas harga terhadap oracle.
- Urutan datang di layar dianggap sama dengan urutan usulan proposer.
- Nilai minimum $10 dihitung dari harga limit, dan sisa GTC di bawah $10 tetap antre. Docs tidak merinci keduanya.

### Simulasi 2: likuidasi

**Lingkup.** Satu posisi isolated HYPE, tier pertama. `l` = 0.05. Leverage bilangan bulat 1-10. Nilai entry maksimal 5 juta USDC dan mark maksimal 200% entry, sehingga posisi tidak pernah masuk tier kedua.

**State**

```text
arah: +1 long, -1 short
entry, ukuran, leverage
marginIsolated     awalnya ukuran × entry / leverage
mark
cooldown           awalnya false
```

**Rumus**

```text
equity         = marginIsolated + arah × ukuran × (mark - entry)
notional       = ukuran × mark
maintenance    = 0.05 × notional
batasBackstop  = 2/3 × maintenance

hargaBatas(r)  = (arah × ukuran × entry - marginIsolated) / (ukuran × (arah - r))
  likuidasi    r = 0.05
  backstop     r = 0.05 × 2/3
  equity nol   r = 0
```

**Status**, berdasarkan mark saat ini:

| Status | Syarat | Yang dijelaskan |
|---|---|---|
| Aman | equity >= maintenance | Posisi tetap terbuka |
| Likuidasi lewat book | batasBackstop <= equity < maintenance | Market order dikirim ke book |
| Backstop | 0 <= equity < batasBackstop | Posisi dan margin isolated pindah ke liquidator vault. Trader menerima 0 dari posisi ini |
| ADL | equity < 0 | Lawan yang untung ditutup pada mark sebelumnya. Hanya penjelasan, tanpa hitungan |

**Kontrol.** Arah, leverage, entry, ukuran, dan slider mark 40%-200% entry. Mengubah empat input pertama me-reset posisi. Kalau `hargaBatas` <= 0, tampilkan "tidak ada" (long 1x). Tampilkan equity, maintenance margin, dan batas backstop pada satu skala, lengkap dengan angkanya.

**Tombol "Kirim order likuidasi"**, aktif hanya pada status likuidasi lewat book, dengan dua pengaturan: `slippage` 0-5% dari mark dan `porsi terisi` 0-100%.

1. Ukuran order = 20% posisi kalau notional > 100.000 dan `cooldown` false. Selain itu seluruh posisi.
2. Terisi = ukuran order × porsi terisi. Kedua hasil dibulatkan ke bawah ke 0.01.
3. Harga fill = mark × (1 - arah × slippage).
4. `marginIsolated` += arah × terisi × (harga fill - entry). `ukuran` -= terisi. `entry` tetap.
5. Kalau ukuran menjadi 0, sisa margin dikembalikan ke trader. Kalau hasilnya negatif, tampilkan status ADL.
6. Kalau masih ada posisi, hitung ulang status. Kalau ada yang terisi, `cooldown` menjadi true.
7. Tombol "Lewati 30 detik" mengubah `cooldown` menjadi false.

Hitungan memakai `number` dengan toleransi tes 1e-6 relatif. Pembulatan hanya untuk tampilan dan langkah 2.

#### Contoh hitungan

**Harga batas**, entry 100, ukuran 10:

| # | Posisi | Likuidasi | Backstop | Equity nol |
|---|---|---|---|---|
| LQ1 | Long 10x | 94.736842 | 93.103448 | 90 |
| LQ2 | Short 10x | 104.761905 | 106.451613 | 110 |
| LQ3 | Long 5x | 84.210526 | 82.758621 | 80 |
| LQ3b | Short 3x | 126.984127 | 129.032258 | 133.333333 |
| LQ3c | Long 1x | tidak ada | tidak ada | tidak ada |

**LQ4. Status di beberapa mark**, entry 100, ukuran 10, leverage 10x, margin 100:

| Posisi | Mark | Equity | Maintenance | Batas backstop | Status |
|---|---|---|---|---|---|
| Long | 95 | 50 | 47.5 | 31.666667 | Aman |
| Long | 94 | 40 | 47 | 31.333333 | Likuidasi lewat book |
| Long | 93 | 30 | 46.5 | 31 | Backstop |
| Long | 89 | -10 | 44.5 | 29.666667 | ADL |
| Short | 105 | 50 | 52.5 | 35 | Likuidasi lewat book |
| Short | 107 | 30 | 53.5 | 35.666667 | Backstop |

**LQ5. Posisi kecil.** Long LQ4 di mark 94, slippage 0.5%, terisi 100%. Notional 940, jadi order 10. Harga fill 93.53. Trader menerima **35.30**. Di mark 93 dengan status backstop, trader menerima **0**.

**LQ6. Book tipis.** Sama dengan LQ5, tetapi terisi 50%. Terisi 5 di 93.53, margin 67.65, ukuran 5, equity 37.65, maintenance 23.5. Status aman, `cooldown` true.

**LQ7. Posisi besar.** Long, entry 100, ukuran 2000, 10x, mark 94. Margin 20.000, equity 8.000, notional 188.000, maintenance 9.400, batas backstop 6.266,67. Order pertama 400 (20%), lalu tersisa 1.600 dengan maintenance 7.520.

| Slippage | Harga fill | Equity sesudahnya | Status |
|---|---|---|---|
| 0% | 94 | 8.000 | Aman |
| 1% | 93.06 | 7.624 | Aman |
| 2% | 92.12 | 7.248 | Masih likuidasi lewat book |

Pada 0%, margin menjadi 17.600 dan harga likuidasi baru 93.684211.

**LQ8. Cooldown.** Lanjutan LQ7 dengan slippage 2%. Karena `cooldown` true, order berikutnya seluruh 1.600, walaupun notional 150.400. Pada slippage 2%, trader menerima **4.240**.

Skenario siap pakai: LQ5 (mark 94), backstop (mark 93), LQ7, dan ADL (mark 89).

**Penyederhanaan** (ditampilkan di dekat simulasi)

- Hanya isolated, satu posisi, dan tier pertama. Tanpa fee dan funding.
- Mark digeser langsung. Status dihitung dari mark saat itu, bukan dari jalur harganya.
- Setelah likuidasi sebagian, semua margin tersisa dianggap tetap di posisi. Docs hanya menulis sisa collateral tetap milik trader.
- Slippage dan porsi terisi dipilih manual, tidak dihitung dari simulasi 1.
- Pada status backstop, simulasi menganggap book tidak berhasil menutup posisi.

### Contoh hitungan untuk pelajaran

Bukan simulasi dan tidak perlu komponen.

- **Mark price** (angka buatan). Input (a) 68.818. Input (b) median dari bid 68.80, ask 68.82, transaksi terakhir 69.50 = 68.82. Input (c) 68.795. Mark = median = 68.818. Transaksi aneh di 69.50 tidak menggesernya.
- **Funding, data asli ETH** dari `fundingHistory`, 2026-12-25 13:00 UTC. Premium -0.0004701285. `F` = -0.0004701285 + 0.0005 = 0.0000298715. Per jam = 0.0000037339, sama dengan rate dari API. Premium negatif tidak selalu berarti funding negatif, karena ada komponen bunga.
- **Funding, pembayaran.** Long 100 HYPE, oracle 68.798, rate 0.0000125. Long membayar 100 × 68.798 × 0.0000125 = 0.0859975 USDC untuk jam itu.
- **Batas funding.** Premium 5% menghasilkan `F` = 4.95%, atau 0.61875% per jam. Dibatasi menjadi 0.5%.
- **Cross dan leverage.** Akun 300 USDC, long 10 HYPE di 100. Harga likuidasi = 100 - (300 - 50) / 10 / 0.95 = 73.684211, baik leverage diset 5x maupun 10x. Bandingkan dengan isolated 10x: 94.736842.
- **Margin tier.** Posisi HYPE 25 juta USDC: 25 juta × 10% - 1 juta = 1,5 juta. Periksa: 20 juta × 5% + 5 juta × 10% = 1,5 juta.

### Perbandingan dengan Python

- Order book mirip dua `heapq` dengan kunci `(harga, id)`. Bedanya, cancel di tengah antrean umum terjadi, dan state-nya hasil konsensus, bukan memori satu proses.
- Urutan bundle mirip `sorted(aksi, key=kategori)`, karena `sorted` stabil. Bedanya, urutan awal ditentukan proposer, bukan waktu kamu mengirim.
- Harga dikirim sebagai string dan sebaiknya dihitung dengan `Decimal`, bukan `float`.

## Kuis

Jawaban benar ditandai **(benar)**.

**1. HYPE perp punya `szDecimals` 2. Harga mana yang ditolak?**
- A. `68.822`: salah. Ada 5 angka penting dan 3 desimal, jadi valid.
- B. `68.8225` **(benar)**: ada 6 angka penting. Jumlah desimalnya masih boleh, tetapi kedua syarat harus terpenuhi.
- C. `123456`: salah. Harga bilangan bulat selalu boleh.
- D. `68.8200`: salah. Nol di belakang tidak dihitung, jadi sama dengan `68.82`.

**2. Best bid 68.80, best ask 68.82. Kamu mengirim ALO beli di 68.82. Apa yang terjadi?**
- A. Terisi di 68.82 sebagai taker: salah. Itu perilaku GTC atau IOC.
- B. Antre di 68.82 di belakang order jual: salah. Bid tidak bisa antre di harga ask yang masih ada karena keduanya akan match.
- C. Ditolak dengan `BadAloPx` **(benar)**: harga beli yang sama dengan best ask sudah menyeberang.
- D. Digeser otomatis ke 68.81: salah. Docs menulis ALO dibatalkan, bukan diubah harganya.

**3. Dalam satu bundle datang berurutan: IOC beli dari Tara, cancel order jual milikmu, lalu ALO jual barumu. Urutan eksekusinya?**
- A. IOC, cancel, ALO: salah. Itu urutan datang.
- B. Cancel, ALO, IOC: salah. Tebakan yang umum, tetapi ALO ada di kategori sebelum cancel.
- C. ALO, cancel, IOC **(benar)**: aksi tanpa GTC atau IOC dulu, lalu cancel, lalu aksi dengan GTC atau IOC.
- D. ALO, IOC, cancel: salah. Kalau begini, IOC masih bisa mengambil quote lama yang ingin kamu tarik.

**4. Satu transaksi kecil di Hyperliquid terjadi jauh di atas harga wajar. Apa pengaruhnya ke likuidasi short?**
- A. Short langsung dilikuidasi di harga transaksi itu: salah. Likuidasi memakai mark price, bukan transaksi terakhir.
- B. Tidak mungkin ada pengaruh karena mark price sama dengan oracle price: salah. Oracle hanya bagian dari salah satu input mark.
- C. Pengaruhnya kecil, karena transaksi terakhir hanya masuk median di dalam salah satu input, lalu diambil median lagi **(benar)**.
- D. Likuidasi berhenti sampai harga normal: salah. Docs tidak menyebut mekanisme seperti itu.

**5. Rata-rata premium satu jam adalah 1%. Berapa funding rate untuk jam itu?**
- A. 1%: salah. Itu premium, belum melewati rumus.
- B. 0.95%: salah. Itu rate 8 jam.
- C. 0.11875% **(benar)**: (1% - 0.05%) / 8.
- D. 0.5%: salah. Itu batas maksimum per jam, dan hasilnya masih di bawah batas.

**6. Long 10 HYPE di entry 100, isolated 10x. Mark langsung turun ke 93 dan book gagal menutup posisi. Berapa yang kembali ke trader dari posisi ini?**
- A. 30 USDC, sebesar equity: salah. Equity memang 30, tetapi pada backstop margin ikut pindah ke liquidator vault.
- B. 0 USDC **(benar)**: maintenance margin 46.5 dan batas backstop 31. Equity 30 sudah di bawahnya.
- C. 46.5 USDC, sebesar maintenance margin: salah. Maintenance margin adalah batas, bukan uang yang disisihkan untuk trader.
- D. -70 USDC, sebesar kerugian: salah. Kerugian 70 sudah dikurangkan dari margin 100. Trader tidak ditagih tambahan.

**7. Akun cross 300 USDC hanya punya satu posisi: long 10 HYPE di 100. Leverage diubah dari 5x ke 10x tanpa mengubah ukuran. Apa yang terjadi pada harga likuidasi?**
- A. Mendekati entry karena leverage lebih tinggi: salah. Itu berlaku untuk isolated, karena margin awalnya lebih kecil.
- B. Menjauhi entry karena margin terpakai lebih kecil: salah. Seluruh nilai akun cross tetap menopang posisi.
- C. Tetap di sekitar 73.68 **(benar)**: rumus cross memakai nilai akun, ukuran, dan maintenance margin aset.
- D. Menjadi 94.74: salah. Itu harga likuidasi isolated 10x.

## Pertanyaan wawancara

**1. Kenapa Hyperliquid menjalankan cancel sebelum IOC, dan siapa yang dirugikan?**
Jawaban kuat menyebut: quote basi, maker yang bisa menarik order sebelum diambil taker cepat, spread yang bisa lebih rapat, dan biayanya bagi taker yang mengandalkan kecepatan. Nilai tambah: ALO berjalan sebelum cancel, jadi quote baru bisa ditolak oleh order yang sebentar lagi dibatalkan. Batasnya: urutan ini berlaku per bundle, bukan menjamin cancel selalu menang.

**2. Bot kamu memasang ulang quote dan sering menerima `BadAloPx` saat harga bergerak cepat. Bagaimana kamu mencari penyebabnya?**
Jawaban kuat menyebut: `bbo` di pesan error, umur data book yang dipakai bot, pembulatan harga ke tick yang salah arah (bid dibulatkan ke bawah, ask ke atas), dan ALO yang dieksekusi sebelum cancel dalam bundle yang sama. Mengganti ke GTC bukan perbaikan, karena order bisa menjadi taker.

**3. Jelaskan perjalanan sebuah posisi dari sehat sampai ADL, dan siapa yang menanggung risiko di setiap tahap.**
Jawaban kuat menyebut: mark price sebagai pemicu, market order ke book di bawah maintenance margin, 20% dulu untuk posisi di atas 100.000 USDC, backstop oleh liquidator vault di bawah 2/3 maintenance margin, dan ADL saat nilai akun negatif. Risikonya berpindah dari trader, ke HLP, lalu ke lawan yang sedang untung.
