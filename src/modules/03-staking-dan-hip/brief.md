# Brief: staking dan HIP

Modul 3, Tahap 1. Pelajar mengaku lemah di staking, jadi bagian itu dibangun dari nol. Yang sudah dijelaskan di modul 1 dan 2 (stake, validator, quorum, proposer, HyperBFT, HLP, backstop, median) cukup diingatkan. Bukan saran investasi, bukan ajakan staking, dan tidak ada janji hasil.

## Tujuan

Setelah modul ini, pelajar bisa:

1. Menyebut di mana HYPE berada pada setiap tahap staking (spot, staking, delegasi, antrean tarik), dan apa yang bisa dilakukan di sana.
2. Menghitung waktu paling cepat HYPE kembali ke spot, termasuk setelah menambah delegasi atau saat antrean penuh.
3. Menjelaskan dari mana reward berasal, siapa yang menanggungnya, dan menghitungnya dari total stake serta komisi.
4. Membedakan delegasi, menjalankan validator, dan memegang token liquid staking dari kewajiban dan risikonya.
5. Membaca riwayat staking asli lewat Python dan menemukan langkah yang terlambat.
6. Memprediksi berapa stake operator HIP-3 yang dipotong dari suara validator, dan siapa yang menanggungnya.
7. Memilih HIP atau jalur lain yang cocok untuk sebuah produk.

| Tujuan | Diuji oleh |
|---|---|
| 1, 2 | Simulasi 1, kuis 1 |
| 3 | Kuis 2, contoh hitungan |
| 4 | Kuis 3 dan 4 |
| 5 | Latihan Python, wawancara 2 |
| 6 | Simulasi 2, kuis 5 |
| 7 | Kuis 6 dan 7, wawancara 3 |

## Fakta

`HL` = `https://hyperliquid.gitbook.io/hyperliquid-docs`. API = `POST https://api.hyperliquid.xyz/info`. Pengukuran diambil 25 Desember 2026 sekitar 20:34-21:30 UTC, atau 26 Desember waktu lokal.

Cara membaca kolom Sumber: `HL/` berarti tertulis di docs, `API` atau `Diuji` berarti diukur, `Turunan` berarti disimpulkan.

### Aturan staking

| Fakta | Sumber | Dicek |
|---|---|---|
| Staking HYPE terjadi di HyperCore. HYPE dipindah dari akun spot ke akun staking, lalu didelegasikan ke validator. Di docs, "delegate" dan "stake" dipakai bergantian | HL/hypercore/staking | 2026-12-26 |
| Spot ke staking: langsung. Staking ke spot: antrean 7 hari | HL/hypercore/staking | 2026-12-26 |
| Delegasi ke satu validator terkunci 1 hari. Sesudahnya boleh dicabut sebagian atau seluruhnya, dan langsung kembali ke akun staking | HL/hypercore/staking | 2026-12-26 |
| Setiap alamat maksimal punya 5 penarikan yang menunggu | HL/hypercore/staking | 2026-12-26 |
| Antrean 7 hari baru mulai saat transfer staking ke spot dikirim, bukan saat delegasi dicabut. Tidak bisa dipercepat | HL/support/faq/unstaking-and-link-staking-issues/unstaking-transfer-taking-more-than-7-days | 2026-12-26 |
| Alasan antrean: serangan besar terhadap konsensus masih bisa dihukum lewat slashing atau tindakan komunitas. Slashing otomatis belum ada | HL/hypercore/staking | 2026-12-26 |
| Validator yang di-jail tidak ikut konsensus dan tidak menghasilkan reward bagi delegatornya. Jail bukan slashing. Slashing disiapkan untuk pelanggaran yang bisa dibuktikan, misalnya menandatangani dua blok di round yang sama | HL/hypercore/staking | 2026-12-26 |
| Validator butuh self-delegation 10.000 HYPE untuk aktif, dan jumlah itu terkunci satu tahun | HL/hypercore/staking | 2026-12-26 |
| Validator aktif adalah 27 teratas menurut stake | HL/validators/running-a-validator | 2026-12-26 |
| Komisi hanya boleh dinaikkan kalau komisi barunya 1% atau kurang | HL/hypercore/staking | 2026-12-26 |
| Nama aksinya di API: `cDeposit` (spot ke staking), `tokenDelegate` dengan `isUndelegate`, dan `cWithdraw` (staking ke spot) | HL/for-developers/api/exchange-endpoint | 2026-12-26 |
| Kontrak HyperEVM bisa melakukan ketiganya lewat CoreWriter, aksi nomor 3, 4, dan 5 | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-26 |

### Yang terlihat di chain

| Fakta | Sumber | Dicek |
|---|---|---|
| Antrean tarik berlangsung 7 hari ditambah 0 sampai 1,1 detik, pada 391 pasangan mulai dan selesai dari sembilan alamat operator HIP-3 | Diuji lewat API `delegatorHistory`, dipasangkan menurut jumlah HYPE | 2026-12-26 |
| `delegations` memberi satu `lockedUntilTimestamp` per validator, bukan per setoran. Nilainya tepat 24 jam sesudah delegasi terakhir ke validator itu | Diuji: API `delegations` dicocokkan dengan `delegatorHistory` | 2026-12-26 |
| Jadi menambah delegasi mengunci ulang seluruh delegasi di validator itu. Pendukung: satu alamat yang sering menambah delegasi punya 193 pencabutan, dan yang tercepat 24,008 jam sesudah penambahan terakhir | Turunan dari baris di atas dan API `delegatorHistory` untuk `0x8888888192a4a0593c13532ba48449fc24c3beda` | 2026-12-26 |
| Reward yang masuk otomatis tidak mengunci ulang. Contoh: reward masuk tiap hari, tetapi kunci delegasi alamat operator `xyz` tetap 5 Juli dan 30 Agustus 2026 | Diuji: API `delegatorRewards` dan `delegations` | 2026-12-26 |
| Kasus asli `0x53e655101ea361537124ef814ad4e654b54d0637`: 509.442,95 HYPE dicabut 2 Oktober 2026 07:16:16 UTC. Tarik baru dikirim 8 Oktober 14:58:03, dan selesai 15 Oktober 14:58:04. Jeda di akun staking 6,32 hari | Diuji lewat API `delegatorHistory` | 2026-12-26 |
| Selama jeda itu, reward hariannya turun dari 31,31 HYPE (2 Oktober) menjadi 0,0019 HYPE (3 sampai 8 Oktober), yaitu dari sisa delegasi kecil. HYPE yang tidak didelegasikan tidak mendapat reward | Diuji lewat API `delegatorRewards` | 2026-12-26 |

### Reward

| Fakta | Sumber | Dicek |
|---|---|---|
| Reward berasal dari cadangan emisi masa depan, bukan dari fee trading | HL/hypercore/staking | 2026-12-26 |
| Tingkat reward berbanding terbalik dengan akar total stake. Docs: sekitar 2,37% per tahun pada 400 juta HYPE | HL/hypercore/staking | 2026-12-26 |
| Reward dihitung tiap menit, dibagikan tiap hari, dan otomatis didelegasikan lagi. Dasarnya saldo delegasi terkecil selama satu epoch, yaitu 100 ribu round atau sekitar 90 menit | HL/hypercore/staking | 2026-12-26 |
| Reward masuk pukul 00:00 UTC | Diuji lewat API `delegatorRewards` | 2026-12-26 |
| 27 validator aktif dari 35 terdaftar, dengan total stake aktif 438.153.278 HYPE | API `validatorSummaries` | 2026-12-26 |
| Tingkat reward sebelum komisi 2,2402735% per tahun, sama untuk ke-27 validator dengan uptime 100%. `predictedApr` = angka itu × (1 - komisi) | Turunan dari API `validatorSummaries` | 2026-12-26 |
| Komisi validator aktif 0% sampai 5%. Yang paling umum 3%, dipakai 11 dari 27 | API `validatorSummaries` | 2026-12-26 |
| Rumus itu cocok dengan data asli: perkiraan 30,625 HYPE, sedangkan reward yang masuk ke operator `xyz` pada 25 Desember 30,635 HYPE | Diuji: API `delegatorRewards` dibandingkan dengan `delegations` | 2026-12-26 |
| `futureEmissions` HYPE 408,8 juta, `circulatingSupply` 300,4 juta | API `tokenDetails` | 2026-12-26 |
| Stake di atas 10 HYPE memberi potongan fee trading, dari 5% sampai 40% | HL/trading/fees | 2026-12-26 |

### Liquid staking dan vault

| Fakta | Sumber | Dicek |
|---|---|---|
| Contoh token liquid staking: kHYPE dari Kinetiq. Jumlah token tetap, sedangkan rasio tukarnya ke HYPE naik saat reward masuk | https://kinetiq.xyz/docs/faq | 2026-12-26 |
| Penukaran lewat penerbitnya butuh sekitar 8-9 hari, yaitu kunci 1 hari ditambah antrean 7 hari. Cara lain: menjual tokennya di pasar, dengan slippage | https://kinetiq.xyz/docs/khype | 2026-12-26 |
| Penerbitnya mengambil 10% dari reward | https://kinetiq.xyz/docs/khype | 2026-12-26 |
| Docs Hyperliquid meminta penerbit token liquid staking menilai operator HIP-3 dengan cermat dan menjelaskan risiko slashing ke usernya. Aturan slashing tidak melihat siapa pemilik stake-nya | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-26 |
| Setoran HLP bisa ditarik 4 hari setelah setoran terakhir. Pemiliknya ikut menanggung untung dan rugi vault | HL/hypercore/vaults/protocol-vaults | 2026-12-26 |
| Vault HyperCore biasa berstatus legacy: masa tunggu 1 hari, pengelola mendapat 10% keuntungan dan wajib memegang minimal 5%. Docs menyarankan vault baru dibuat di HyperEVM | HL/hypercore/vaults, HL/hypercore/vaults/for-vault-leaders-legacy, HL/hypercore/vaults/for-vault-depositors-legacy | 2026-12-26 |

### HIP yang tercantum di docs

Halaman HIP mencantumkan empat: HIP-1 sampai HIP-4 (HL/hyperliquid-improvement-proposals-hips, dicek 2026-12-26). Docs tidak menjelaskan proses resmi untuk mengusulkan atau menyetujui HIP.

| Fakta | Sumber | Dicek |
|---|---|---|
| **HIP-1**: standar token dengan pasokan terbatas, lengkap dengan order book spot terhadap USDC di HyperCore. Siapa saja bisa mendaftarkannya lewat lelang | HL/hyperliquid-improvement-proposals-hips/hip-1-native-token-standard | 2026-12-26 |
| Lelangnya lelang turun selama 31 jam. Harga turun lurus dari harga awal ke 500 HYPE. Harga awal 2× harga lelang sebelumnya, atau 500 kalau lelang sebelumnya tidak laku | HL/hyperliquid-improvement-proposals-hips/hip-1-native-token-standard | 2026-12-26 |
| Aktif: lelang spot dimulai 25 Desember 15:00 UTC pada 1.377,28 HYPE, dan 1.219,58 HYPE pada 20:34 UTC. Cocok dengan rumus. Token terakhir terdaftar 25 Desember seharga 688,64 HYPE | API `spotDeployState`, API `tokenDetails` | 2026-12-26 |
| **HIP-2**: pembuat pasar otomatis di dalam protokol, tanpa operator, untuk pasangan spot terhadap USDC. Deret harganya `px_i = round(px_{i-1} × 1.003)`, diperbarui paling cepat tiap 3 detik | HL/hyperliquid-improvement-proposals-hips/hip-2-hyperliquidity | 2026-12-26 |
| Aktif, tetapi pilihan. Docs: token dari chain lain biasanya tidak memakainya. Order HFUN dari alamat `0xffff...ffff` berjarak 0,3%, sedangkan PURR 1,0% | HL/hyperliquid-improvement-proposals-hips/hip-1-native-token-standard; diuji lewat API `openOrders` | 2026-12-26 |
| **HIP-3**: operator membuka kelompok pasar perp sendiri, disebut dex. Syaratnya 500.000 HYPE di-stake, dipertahankan minimal 183 hari sejak dex dibuka. Kelebihannya boleh ditarik | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-26 |
| Margin, order book, dan pengaturan setiap dex terpisah. Tiga pasar pertama tanpa lelang | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-26 |
| Operator menentukan oracle, batas leverage, dan penutupan pasar. Harga dikirim lewat `setOracle`, dengan jeda minimal 2,5 detik dan diharapkan tiap 3 detik. Setelah 10 detik tanpa kiriman, mark mengikuti harga di book | HL/for-developers/api/hip-3-deployer-actions | 2026-12-26 |
| Satu kiriman hanya bisa menggeser mark 1% | HL/for-developers/api/hip-3-deployer-actions | 2026-12-26 |
| Operator bisa menambah bagian fee 0-300%. Dengan bagian 100%, user membayar 2× fee dasar. Growth mode memangkas fee sekitar 90% | HL/trading/fees, HL/for-developers/api/hip-3-deployer-actions | 2026-12-26 |
| Aktif: 10 dex terdaftar. Empat punya pasar yang berjalan, total 211 pasar: `xyz` 147, `para` 34, `io` 29, `mkts` 1. Perp milik validator 177 | API `perpDexs`, API `allPerpMetas` | 2026-12-26 |
| Operator keempat dex itu masing-masing mendelegasikan 500.286 sampai 503.596 HYPE. Operator lima dex tanpa pasar aktif tersisa 0,002 sampai 3.286 HYPE. Dex keenam, `km`, memakai operator yang sama dengan `mkts` | API `delegatorSummary` | 2026-12-26 |
| **HIP-4**: kontrak hasil, misalnya Ya atau Tidak, yang dijamin penuh dan selesai di antara 0 dan 1. Tanpa leverage dan likuidasi | HL/hyperliquid-improvement-proposals-hips/hip-4-outcome-markets | 2026-12-26 |
| Operator HIP-4 hanya bisa memakai templat yang disetujui suara validator, dan wajib menjaga stake | HL/for-developers/api/hip-4-deployer-actions | 2026-12-26 |
| Aktif di mainnet: lima operator (`out`, `skew`, `port`, `fox`, `txyz`), masing-masing mendelegasikan 500.181 sampai 509.835 HYPE. Empat di antaranya punya total 373 hasil terbuka, dan protokol punya 8 | API `outcomeMeta`, API `delegatorSummary` | 2026-12-26 |

### Slashing HIP-3

Semua baris dari HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals.

| Fakta | Sumber | Dicek |
|---|---|---|
| Validator boleh memotong stake operator lewat suara berbobot stake. Besarnya adalah median berbobot stake dari suara itu | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-26 |
| Stake yang sudah masuk antrean tarik 7 hari tetap bisa dipotong | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-26 |
| Stake yang dipotong dibakar, tidak dibagikan ke user yang dirugikan | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-26 |
| Pedoman: sampai 100% untuk state tidak valid atau jaringan mati lama, sampai 50% untuk mati sebentar, sampai 20% untuk gangguan performa | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-26 |
| Tidak dibedakan antara jahat, ceroboh, dan private key yang dicuri. Yang dilihat dampaknya ke protokol | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-26 |
| Yang dinilai adalah input "irregular". Percobaan jahat yang gagal merusak tetap bisa dipotong. Input wajar yang memicu bug tidak dipotong | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-26 |
| Cross margin: setiap kali `externalPerpPx` sebuah aset bergerak lebih dari 50% dari harga awal hari, validator meninjau apakah operator perlu dipotong karena manipulasi | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-26 |
| Perilaku yang sah menurut protokol tetapi dianggap merugikan secara subjektif bukan urusan slashing | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-26 |
| Docs memperkirakan slashing kemungkinan besar tidak pernah terjadi di mainnet. Kami tidak memeriksa apakah sudah pernah terjadi | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-26 |

### Perbedaan docs dan kondisi asli

- **2,37% dan 2,24% bukan pertentangan.** Dengan rumus akar, 2,2402735% pada 438,15 juta HYPE setara 2,3447% pada 400 juta. Kalau dimajemukkan harian, hasilnya 2,3723%. Jadi angka docs tampaknya sudah majemuk (APY), sedangkan `predictedApr` belum (APR). Ini **kesimpulan**, karena docs tidak menyebutnya. Pelajaran memakai angka API.
- **HIP-4 "Testnet-only".** Halaman aksi operator masih menulis begitu, padahal ada lima operator di mainnet. Pelajaran mengikuti API. Angka syarat stake mainnet tidak ada di docs. Tulis "kelimanya men-stake sedikit di atas 500.000 HYPE".
- **HIP-4 pertama.** Docs menyebut satu pasar BTC harian. API juga memuat ETH dan SOL. Jangan sebut jumlah aset.
- **Satu operator, satu dex.** Docs menulis satu. API menunjukkan satu alamat dengan dua dex (`km` dan `mkts`), tetapi hanya satu yang punya pasar aktif. Jangan mengajarkan batas "satu dex".
- **Jarak HIP-2.** Docs 0,3%. PURR memakai 1,0%. Tulis "0,3% menurut docs".
- **Total stake lebih besar dari pasokan beredar.** 438 juta banding 300 juta, karena HYPE yang belum beredar juga bisa di-stake. Jangan tulis "sekian persen pasokan beredar di-stake".
- **Kunci ulang tidak tertulis di docs.** Docs hanya menulis kunci 1 hari per validator. Satu alamat lain (`mkts`) punya 85 pencabutan dengan timestamp sama persis dengan sebuah delegasi. Urutan di dalam blok tidak terlihat, jadi data itu tidak membantah dan tidak mendukung. Pelajaran dan simulasi menulisnya sebagai "terlihat dari API, tidak tertulis di docs".
- **183 hari dan penutupan pasar.** Docs menulis stake dijaga minimal 183 hari, dan juga menulis stake bebas setelah semua pasar ditutup. Hubungan keduanya tidak dijelaskan. Tulis syarat 183 hari saja.
- **HIP-3\*** hanya ada di testnet. Tidak dibahas.
- **47,5% milik Hyper Foundation** masih sama saat diukur ulang. Tidak dipakai lagi di modul ini.

## Lab

**Tidak ada lab Solidity.** Solidity baru dimulai di modul 4, dan pembagian share seperti di token liquid staking adalah isi modul 6. "Tulis" pada pola belajar diisi latihan Python pendek, yang dijalankan di laptop pelajar.

### Latihan Python: berapa hari yang terbuang

Hanya pustaka bawaan. Sudah dijalankan pada 2026-12-26. `BATAS` membuang kejadian baru, supaya hasil pastinya tetap. Pelajaran menyebut cara menyimpan (`riwayat.py`) dan menjalankannya (`python riwayat.py`).

```python
import json
from datetime import datetime, timezone
from urllib.request import Request, urlopen

def info(isi):
    req = Request("https://api.hyperliquid.xyz/info", json.dumps(isi).encode(),
                  {"content-type": "application/json"})
    return json.load(urlopen(req, timeout=10))

ALAMAT = "0x53e655101ea361537124ef814ad4e654b54d0637"
BATAS = datetime(2026, 12, 26, tzinfo=timezone.utc).timestamp() * 1000  # milidetik

semua = info({"type": "delegatorHistory", "user": ALAMAT})
riwayat = sorted((e for e in semua if e["time"] < BATAS), key=lambda e: e["time"])

for e in riwayat:
    waktu = datetime.fromtimestamp(e["time"] / 1000, timezone.utc)
    print(f"{waktu:%Y-%m-%d %H:%M:%S}", e["delta"])
```

**Tugas.** Tulis kode yang mencetak dua angka: hari antara pencabutan delegasi terbesar dan pengiriman tarik terbesar, lalu hari antara pengiriman tarik itu dan selesainya. Tebak dulu angka pertama.

**Hasil pasti:** `6.32 7.0`. Riwayatnya berisi 11 baris.

**Cek hasil** memuat kode ini:

```python
def waktu_terbesar(jenis, **syarat):
    cocok = [e for e in riwayat
             if jenis in e["delta"] and all(e["delta"][jenis][k] == v for k, v in syarat.items())]
    return max(cocok, key=lambda e: float(e["delta"][jenis]["amount"]))["time"]

HARI = 86_400_000  # milidetik
cabut = waktu_terbesar("delegate", isUndelegate=True)
kirim = waktu_terbesar("withdrawal", phase="initiated")
selesai = waktu_terbesar("withdrawal", phase="finalized")
print(round((kirim - cabut) / HARI, 2), round((selesai - kirim) / HARI, 2))
```

Yang ditunjuk sesudahnya:

- Selama 6,32 hari itu HYPE tidak mendapat reward dan juga belum mengantre. Kita tidak tahu alasannya, jadi jangan menyebutnya kesalahan.
- Pemiliknya menguji alur dengan 1 HYPE lebih dulu. Kebiasaan yang baik untuk transaksi besar.
- `amount` berupa string dan `time` dalam milidetik. Untuk uang, pakai `Decimal`. Di sini `float` hanya untuk mencari yang terbesar.
- Alamat disebut "operator sebuah dex HIP-3", tanpa nama proyek dan tanpa penilaian.

Kesalahan umum yang harus tertangkap:

| Kesalahan | Tertangkap oleh |
|---|---|
| Mencabut delegasi dianggap memulai antrean 7 hari | ST2, latihan Python |
| Kunci dianggap per setoran, bukan per validator | ST3 |
| Pindah validator dianggap butuh 7 hari | ST5 |
| Antrean penuh dianggap menggabungkan penarikan | ST6 |
| Potongan dihitung sebagai rata-rata suara | SL2, SL4 |
| Suara dihitung per validator, bukan per stake | SL5, SL6 |
| Stake di antrean dianggap aman | SL8, SL9 |

## Alur pelajaran

Target sekitar 2.000 kata di luar kuis, wawancara, dan kode. Tabel dan isi "Cek hasil" ikut dihitung.

Desimal memakai koma di prosa, tabel, dan kuis, sama seperti visual. Kode dan keluaran Python memakai titik.

| # | Bagian | Isi | Kata |
|---|---|---|---|
| 1 | Pembuka | Ani menekan "Unstake", menunggu 7 hari, dan HYPE-nya tetap belum bisa dijual. Citra ingin membuka pasar perp sendiri dan harus men-stake 500.000 HYPE. Aturan yang sama menjelaskan keduanya | 90 |
| 2 | Empat tempat HYPE bisa berada | Tabel tempat, empat aksi, kunci 1 hari, antrean 7 hari dan alasannya | 220 |
| 3 | Percobaan 1: keluar dari staking | Simulasi 1, lalu kuis 1 | 200 |
| 4 | Kamu tulis: baca riwayat asli | Latihan Python | 130 |
| 5 | Siapa yang membayar reward | Emisi, pasokan bertambah, rumus, komisi, lalu kuis 2 | 260 |
| 6 | Tiga cara ikut, tiga risiko | Definisi jail, lalu kuis 3 sebagai "tebak dulu" sebelum tabel. Delegasi, validator, liquid staking. Satu paragraf soal HLP. Lalu kuis 4 | 260 |
| 7 | HIP: pintu untuk orang luar | HIP-1, 2, dan 4 singkat. HIP-3 lebih dalam: tugas operator | 300 |
| 8 | Percobaan 2: stake operator dipotong | Simulasi 2, lalu kuis 5 | 200 |
| 9 | Pilih pintunya | Kuis 6 dan 7 | 40 |
| 10 | Wawancara | Tiga pertanyaan | - |

### Istilah dan tempat pertama dijelaskan

Satu kata satu arti. Istilah tidak boleh muncul lebih awal, termasuk di kuis dan label visual.

| Bagian | Istilah | Catatan |
|---|---|---|
| 2 | akun spot, akun staking, **delegasi**, **cabut** (undelegate), **tarik** (cWithdraw), **kunci**, **antrean tarik** | "Kunci" hanya untuk 1 hari. "Antrean tarik" hanya untuk 7 hari. Jangan memakai "unstake" tanpa menyebut langkah yang mana. Untuk kunci penandatangan, selalu tulis "private key" |
| 2 | **slashing** | Memotong stake sebagai hukuman. Di sini cukup: belum ada yang otomatis |
| 5 | reward, **emisi**, APR, **komisi** | Komisi diambil dari reward, bukan dari pokok |
| 6 | **jail** (tanpa menyebut akibatnya ke delegator sebelum kuis 3), self-delegation, **token liquid staking**, rasio tukar | |
| 7 | **HIP**, **operator**, dex, lelang turun, kontrak hasil | "Operator" berarti pembuka pasar. Docs memakai "deployer" |
| 8 | **stake operator**, median berbobot stake, dibakar | Jangan memakai kata "jaminan" untuk stake operator, karena di modul 2 jaminan berarti collateral |

Tokoh: Ani men-stake, Budi tidak, Citra operator.

### Bagian 2: tabel inti

| Tempat | Dapat reward? | Bisa dijual atau dikirim? | Ikut bobot suara? | Keluar dengan |
|---|---|---|---|---|
| Spot | Tidak | Ya | Tidak | - |
| Akun staking | Tidak | Tidak | Tidak | Tarik, 7 hari |
| Delegasi ke validator | Ya | Tidak | Ya | Cabut, setelah kunci 1 hari |
| Antrean tarik | Tidak | Tidak | Tidak | Menunggu |

Analogi: antrean job dengan status, bukan satu tombol. Batasnya: tidak ada admin yang bisa mempercepat atau membatalkan job itu. Docs hanya menulis tidak bisa dipercepat, dan tidak menyebut cara membatalkan. Tulis "docs tidak menyebut cara membatalkannya".

Alasan antrean wajib muncul sebelum simulasi: kalau stake bisa langsung keluar, penyerang bisa menyerang lalu pergi sebelum dihukum.

### Bagian 5: contoh hitungan

```python
def apr(total_stake, komisi):
    # Titik ukur 26 Desember 2026: 2.2402735% pada 438.153.278 HYPE
    return 0.022402735 * (438_153_278 / total_stake) ** 0.5 * (1 - komisi)
```

| Kasus | Hasil |
|---|---|
| 10.000 HYPE, komisi 3%, total stake saat diukur | 217,31 HYPE per tahun, 0,595 per hari |
| Sama, komisi 0% | 224,03 HYPE per tahun |
| Total stake naik 4×, komisi 0% | 1,12%, setengah dari semula |

Tulis tepat sebelum tabel: "Ini hitungan mekanisme, bukan perkiraan hasil. Nilai HYPE bisa turun lebih besar dari reward-nya."

**Siapa yang menanggung** (angka buatan). Pasokan 1.000, dan 400 di antaranya di-stake dengan reward 2%. Ani dan Budi masing-masing punya 100. Setahun kemudian pasokan 1.008.

| | HYPE | Porsi awal | Porsi akhir |
|---|---|---|---|
| Ani, men-stake | 102 | 10% | 10,12% |
| Budi, tidak | 100 | 10% | 9,92% |

Jadi sebagian reward dibayar oleh pemegang yang tidak men-stake, lewat porsi yang mengecil. Sumber pasokan lain dan pembakaran diabaikan.

### Bagian 6: isi wajib

| Cara | Yang kamu lakukan | Risiko tambahan |
|---|---|---|
| Delegasi | Memilih validator | Reward berhenti kalau validatornya di-jail. Harga HYPE bergerak selama antrean tarik |
| Menjalankan validator | Menjalankan node, self-delegation 10.000 HYPE terkunci 1 tahun | Uptime dan private key menjadi tanggung jawabmu. Harus masuk 27 teratas |
| Token liquid staking | Menyetor HYPE ke kontrak, lalu memegang token pengganti | Bug kontrak. Harga pasar token bisa di bawah rasio tukarnya. Aturan penerbit |

- Liquid staking tidak menghapus antrean 7 hari. Orang yang keluar cepat menjual tokennya ke orang lain. Yang menunggu hanya berganti.
- Contoh rasio (angka buatan): 100 HYPE menghasilkan 100 token. Reward 2 HYPE masuk, jadi 1 token = 1,02 HYPE. Rumus share-nya di modul 6.
- HLP satu paragraf: juga punya masa tunggu, 4 hari setelah setoran terakhir, tetapi hasilnya dari trading dan bisa rugi. Reward staking berasal dari emisi. Jangan dibuat tabel perbandingan keuntungan.

### Bagian 7: isi wajib

Buka dengan definisi: HIP adalah aturan protokol yang diusulkan untuk Hyperliquid. Empat yang tercantum di docs membuka hal yang tadinya hanya bisa dilakukan tim inti.

| HIP | Yang bisa dibuka orang luar | Pengaman utamanya | Keadaan, 26 Desember 2026 |
|---|---|---|---|
| 1 | Token dan order book spot | Lelang turun, mulai dari 500 HYPE | Aktif |
| 2 | Order awal otomatis untuk token HIP-1 | Aturan tetap, tanpa operator | Aktif, pilihan |
| 3 | Pasar perp | Stake 500.000 HYPE dan slashing | Aktif, 211 pasar berjalan |
| 4 | Kontrak hasil tanpa leverage | Templat dari suara validator dan stake | Aktif, lima operator |

Baris lelang: "mulai dari" berarti batas bawah harga. Tabel ini bukan hafalan. Kuis 6 dan 7 memintanya dipakai.

**HIP-2 dalam satu contoh.** Harga awal 1.000, ukuran order 100, saldo 250 token. Deretnya 1, 1.003, 1.00601. Hasilnya order jual 100, 100, dan 50. Saat order pertama habis dibeli, protokol memasang order beli di sana dengan USDC yang diterima. Tidak ada bot yang harus hidup. Batasnya: ia tidak tahu harga wajar, hanya mengikuti aturan.

**HIP-3 untuk backend developer.** Operator menjalankan layanan harga: `setOracle` diharapkan tiap 3 detik, dan setelah 10 detik diam, mark mengikuti harga di book. Itu tugas uptime. Pagar protokolnya: satu kiriman hanya menggeser mark 1%. Batasnya: pagar ini tidak menjamin sumber harganya benar.

Fee dengan bagian operator 100%, tingkat fee dasar 0,045%: user membayar 0,09%, dan operator menerima 0,045%. Dengan growth mode menjadi 0,009%.

## Visual

Dua komponen di `visual/`: `KeluarStaking.tsx` dan `PotongStake.tsx`. Logikanya fungsi murni di `staking.ts` dan `potong.ts`, dengan tes Vitest. Bisa dipakai dengan keyboard, warna bukan satu-satunya penanda, dan gerakan mati saat reduced motion aktif.

Semua hasil di bawah sudah dihitung dengan model Python.

### Simulasi 1: keluar dari staking

**Yang dipelajari.** Kunci dan antrean adalah dua jam yang berbeda, dan jam kedua baru berjalan kalau pelajar menekannya.

**Tampilan.** Empat kotak berurutan: Spot, Akun staking, Delegasi (A dan B), Antrean tarik. Setiap kotak menulis jumlah HYPE dan tiga tanda teks: "dapat reward", "bisa dijual", "ikut suara". Di bawahnya ada garis waktu dengan penanda sekarang, akhir kunci setiap validator, dan selesai setiap penarikan. Jam ditulis "Hari 1, 00:00".

**State**

```text
jam       bilangan bulat, mulai 0
spot, staking      HYPE bilangan bulat
delegasi  { A, B }: null | { jumlah, terkunciSampai }
antrean   [{ jumlah, selesai }]   maksimal 5
```

**Aturan**

1. Delegasikan n ke v: butuh `staking >= n`. `terkunciSampai = jam + 24` untuk **seluruh** delegasi di v.
2. Cabut n dari v: butuh `jam >= terkunciSampai` dan jumlah cukup. Langsung kembali ke `staking`.
3. Tarik n: butuh `staking >= n` dan isi antrean kurang dari 5. `selesai = jam + 168`.
4. Setor n: `spot` ke `staking`, langsung.
5. Majukan waktu: setiap penarikan dengan `selesai <= jam` pindah ke `spot`.
6. n bilangan bulat positif. Aksi yang ditolak tidak mengubah apa pun dan menulis alasannya.

**Kontrol.** Pilihan misi, jumlah HYPE, pilihan validator, dan tombol Setor, Delegasikan, Cabut, Tarik. Waktu: "+1 jam", "+1 hari", dan "Lompat ke kejadian berikutnya", yaitu akhir kunci atau selesainya penarikan yang paling dekat. Ada "Ulangi". Tidak ada misi yang perlu lebih dari 8 klik.

**Tebakan ada di dalam komponen**, tepat di atas tombol aksi. Tombol aksi baru aktif setelah pelajar memilih. Saat target tercapai, tampil: "Tebakanmu 7 hari. Jalurmu 14 hari. Tercepat 7 hari." Kalau jalurnya belum tercepat, tawarkan "Ulangi".

| Misi | State awal | Target | Tebakan yang ditanyakan | Tercepat |
|---|---|---|---|---|
| 1. Butuh HYPE untuk dijual | A 100, kunci sudah lewat | spot 100 | Berapa hari paling cepat? 1, 7, atau 8 | 7 hari |
| 2. Baru menambah | staking 10, A 100, kunci sudah lewat. Aksi pertama wajib: delegasikan 10 ke A | spot minimal 100 | Kapan 100 yang lama bisa sampai? 7, 8, atau 14 hari | 8 hari |
| 3. Ganti validator | A 100, kunci sudah lewat | B 100 | Berapa lama? Langsung, 1 hari, atau 7 hari | Langsung |

Setelah misi 2 selesai, muncul pertanyaan lanjutan: "Ulangi, tetapi delegasikan 10 itu ke B. Apa yang berubah?"

**Coba rusakkan: antrean hampir penuh.** Di layar menjadi misi 4, "Menyusul empat penarikan". Staking 60, dan empat penarikan 10 HYPE yang selesai di jam 20, 44, 92, dan 140. Tebakan: "Tarik 10 dulu, lalu 50. Apa yang terjadi pada yang kedua?" Tujuannya mencari cara yang mengeluarkan semuanya paling cepat. "Cek hasil" di pelajaran: yang kedua ditolak karena sudah ada lima. Slot kosong di jam 20, jadi semuanya selesai di jam 188. Satu penarikan 60 selesai di jam 168.

**Hasil pasti**

| # | Aksi | Hasil |
|---|---|---|
| ST1 | Misi 1: cabut 100, tarik 100, maju 167, lalu maju 1 | Jam 167 spot 0. Jam 168 spot 100 |
| ST2 | Misi 1: cabut 100, maju 168, tarik 100, lompat | Jam 168 spot 0 dan staking 100. Selesai di jam 336 |
| ST3 | Misi 2: delegasi 10 ke A, cabut 100 | Ditolak, terkunci sampai jam 24. Di jam 23 cabut 1 juga ditolak. Di jam 24 cabut 100 berhasil, tarik, dan spot 100 di jam 192. A tersisa 10 |
| ST4 | Misi 2: delegasi 10 ke B, cabut 100 dari A, tarik 100 | Spot 100 di jam 168. Kalau 10 di B dicabut dan ditarik di jam 24, spot 110 di jam 192 |
| ST5 | Misi 3: cabut 100, delegasi 100 ke B | B 100 di jam 0. Cabut dari B ditolak sampai jam 24 |
| ST6 | Antrean: tarik 10, tarik 50 | Yang kedua ditolak. Lompat ke jam 20, tarik 50, semua selesai di jam 188 dengan spot 100 |
| ST7 | Antrean: tarik 60 | Semua selesai di jam 168 dengan spot 100 |

Tes tambahan: total HYPE di semua tempat selalu tetap. Aksi yang ditolak mengembalikan state yang sama. "Lompat" tanpa kejadian tersisa tidak mengubah jam.

**Penyederhanaan** (ditampilkan di dekat simulasi)

- Reward, harga HYPE, dan jail tidak dihitung.
- Penarikan selesai tepat 168 jam. Di chain ada tambahan sekitar satu detik.
- Menambah delegasi mengunci ulang seluruh delegasi di validator itu. Ini terlihat dari API, tidak tertulis di docs.
- Bobot suara asli baru berubah di pergantian epoch, sekitar 90 menit.

### Simulasi 2: stake operator dipotong

**Yang dipelajari.** Bobotnya stake, angkanya median, stake di antrean belum aman, dan pemotongan bukan ganti rugi.

**Tampilan.** Kiri: lima validator dengan stake dari modul 1 (A 30, B 20, C 20, D 10, E 10, total 90). Setiap validator punya pilihan potongan 0%, 20%, 50%, atau 100%. Tengah: batang selebar 90, diurutkan dari suara terkecil. Lebar potongan sama dengan stake, dan ada garis di 45. Potongan yang dilewati garis itu adalah hasilnya. Kanan: stake Citra 500.000 HYPE sebelum dan sesudah, jumlah yang dibakar, dan baris "Diterima trader: 0".

**State**

```text
suara       { A, B, C, D, E }: 0 | 20 | 50 | 100
hariTarik   null (belum menarik) | 0 sampai 8
patungan    false: 500.000 milik Citra
            true: 100.000 milik Citra, 400.000 dari pemegang token liquid staking
```

**Rumus**

```text
median   = suara terkecil v, dengan 2 × (stake yang memilih <= v) > 90
terjangkau = hariTarik null atau hariTarik < 7
dibakar  = terjangkau ? 500.000 × median / 100 : 0
rugi pemegang token = patungan ? dibakar × 400.000 / 500.000 : 0
rasio tukar = (400.000 - rugi pemegang token) / 400.000
```

Semua stake kelipatan 10, jadi jumlahnya tidak pernah tepat 45 dan tidak ada seri. Tampilkan juga rata-rata berbobot sebagai pembanding, dengan label "bukan yang dipakai".

**Kontrol.** Pilihan kasus, pilihan suara, slider hari tarik, sakelar patungan, tombol "Hitung suara", dan "Ulangi". Tebakan ada di atas tombol "Hitung suara", dan tombol itu baru aktif setelah tebakan dipilih. Mengubah suara, hari, atau patungan menyembunyikan hasil lama.

| Kasus | Setelan | Tebakan | Hasil |
|---|---|---|---|
| 1. Satu validator besar | A 100%, lainnya 0% | Berapa yang dibakar? 0, 166.667, atau 500.000 | 0 |
| 2. Pendapat terbelah | A 100%, B 50%, C 20%, D dan E 0% | 100.000, 244.444, atau 250.000? | 250.000 |
| 3. Citra buru-buru menarik | Suara kasus 2, hari tarik 6 | Masih kena? Ya atau tidak | Ya, 250.000. Geser ke hari 7: 0 |
| 4. Stake patungan | A 100%, lainnya 20%, patungan | Siapa yang rugi paling banyak? Citra, pemegang token, atau trader | Pemegang token: 80.000. Citra 20.000. Rasio tukar 0,80 |

**Coba rusakkan.** Mulai dari kasus 2. Ubah satu suara saja supaya seluruh stake dibakar. Lalu ulangi, dan ubah satu suara saja supaya tidak ada yang dibakar. "Cek hasil": yang pertama B atau C menjadi 100%. Yang kedua hanya A menjadi 0%.

Hubungan dengan mark price di modul 2 ditulis di hasil kasus 1 pada visual, jadi tidak diulang di pelajaran.

**Hasil pasti**

| # | Suara A, B, C, D, E | Median | Rata-rata berbobot | Dibakar |
|---|---|---|---|---|
| SL1 | 100, 0, 0, 0, 0 | 0 | 33,33 | 0 |
| SL2 | 100, 50, 20, 0, 0 | 50 | 48,89 | 250.000 |
| SL3 | 100, 100, 0, 0, 0 | 100 | 55,56 | 500.000 |
| SL4 | 100, 20, 20, 20, 20 | 20 | 46,67 | 100.000 |
| SL5 | 0, 100, 0, 100, 100 | 0 | 44,44 | 0. Tiga dari lima validator, tetapi stake-nya 40 |
| SL6 | 0, 50, 50, 0, 0 | 0 | 22,22 | 0 |
| SL7 | 50, 50, 20, 0, 0 | 50 | 32,22 | 250.000, sama dengan SL2 walau A lebih lunak |
| SL8 | SL2, hari tarik 6 | 50 | 48,89 | 250.000 |
| SL9 | SL2, hari tarik 7 | 50 | 48,89 | 0 |
| SL10 | SL4, patungan | 20 | 46,67 | 100.000: Citra 20.000, pemegang token 80.000, rasio 0,80 |

Dari SL2, tes juga mencoba setiap perubahan satu suara. Menjadi 100% hanya lewat B=100 atau C=100. Menjadi 0% hanya lewat A=0.

**Penyederhanaan** (ditampilkan di dekat simulasi)

- Semua validator memilih, dan 0% berarti menolak. Docs menyebut median berbobot stake, tetapi tidak merinci abstain, hasil seri, atau lama pemungutan suara.
- Pilihan 0, 20, 50, dan 100 mengikuti pedoman di docs. Pedoman itu batas atas, bukan tarif.
- Kerugian dibagi rata menurut porsi. Pembagian aslinya bergantung pada kontrak liquid staking-nya.
- Pemotongan dianggap terjadi saat suara dihitung. Setelah penarikan selesai, stake dianggap tidak terjangkau. Docs hanya menyebut stake masih bisa dipotong selama antrean.

## Kuis

Jawaban benar ditandai **(benar)**. Acak posisi jawaban di pelajaran.

**1. Bot-mu memindahkan delegasi ke validator dengan uptime terbaik setiap jam. Pemindahan pertama berhasil, yang kedua ditolak. Kenapa?** (setelah simulasi 1)
- A. HYPE-nya sedang di antrean tarik 7 hari: salah. Pindah validator tidak melewati antrean tarik.
- B. Delegasi di validator baru terkunci 1 hari **(benar)**: delegasi baru memulai kunci baru, jadi pencabutan satu jam kemudian ditolak.
- C. Satu alamat hanya boleh punya satu validator: salah. Delegasi bisa dibagi ke banyak validator.
- D. Batas lima penarikan sudah tercapai: salah. Batas itu untuk transfer dari staking ke spot.

**2. Semua pemegang HYPE mendelegasikan seluruh HYPE-nya ke validator tanpa komisi. Setahun kemudian, siapa yang porsinya bertambah?** (setelah bagian 5)
- A. Tidak ada **(benar)**: semua orang bertambah dengan persentase yang sama, jadi porsinya tetap. Reward dari emisi hanya menggeser porsi kalau ada yang tidak ikut.
- B. Semua orang, karena jumlah HYPE mereka naik: salah. Jumlahnya naik, tetapi pasokan total naik sama besar.
- C. Pemegang terbesar, karena reward-nya paling banyak: salah. Reward-nya sebanding dengan stake, jadi porsinya tidak berubah.
- D. Validator, karena ia yang membuat blok: salah. Tanpa komisi, validator hanya mendapat reward dari stake-nya sendiri.

**3. Tebak dulu: validator pilihan Ani di-jail selama tiga hari karena servernya sering terputus. Apa akibatnya untuk 100 HYPE yang ia delegasikan?** (bagian 6, sebelum tabel. Akibatnya belum boleh ditulis di atasnya)
- A. Sebagian HYPE-nya dipotong: salah. Jail bukan slashing.
- B. Delegasinya otomatis pindah ke validator lain: salah. Ani harus memindahkannya sendiri.
- C. Jumlahnya tetap, tetapi tidak ada reward selama di-jail **(benar)**: validator yang di-jail tidak ikut konsensus, jadi tidak menghasilkan reward bagi delegatornya.
- D. HYPE-nya langsung masuk antrean tarik: salah. Antrean tarik hanya dimulai oleh pemiliknya.

**4. Sebuah aplikasi pinjaman menerima token liquid staking sebagai collateral. Nilainya dihitung dari rasio tukar penerbit, 1,02 HYPE. Hari ini banyak orang ingin keluar, dan di pasar token itu hanya laku 0,95 HYPE. Apa risikonya?** (setelah bagian 6)
- A. Tidak ada, karena rasio tukar selalu bisa dicairkan saat itu juga: salah. Pencairan lewat penerbit tetap menunggu antrean.
- B. Token itu berhenti mendapat reward: salah. Harga pasar tidak memengaruhi reward delegasinya.
- C. Validator akan di-jail: salah. Jail soal kinerja validator, bukan harga token.
- D. Aplikasi menilai collateral lebih tinggi daripada hasil menjualnya sekarang **(benar)**: saat collateral harus segera dijual, selisihnya menjadi kerugian. Pemilihan harga seperti ini dibahas di modul 10.

**5. Server Citra dibobol. Penyerang memakai private key-nya untuk mengirim input yang tidak wajar, dan jaringan berhenti sebentar. Citra bisa membuktikan bukan ia pelakunya. Menurut pedoman docs, apa yang bisa terjadi?** (setelah simulasi 2. Pelajaran boleh menulis pedoman menurut dampaknya, tetapi belum menyebut niat atau pencurian)
- A. Tidak ada, karena Citra adalah korban: salah. Yang dinilai dampaknya ke protokol, bukan niat pelakunya.
- B. Stake-nya tetap bisa dipotong, lalu dibakar **(benar)**: docs menyebut private key yang dicuri tidak dikecualikan. Untuk gangguan singkat, pedomannya sampai 50%.
- C. Stake-nya dipotong untuk mengganti kerugian trader: salah. Yang dipotong dibakar.
- D. Protokol otomatis memotong 100%: salah. Besarnya ditentukan suara validator.

**6. Sebuah tim ingin menjual produk seharga 0,30 USDC. Pembeli menerima 1 USDC kalau BTC di atas 80.000 pada 1 Maret, dan 0 kalau tidak. Pembeli tidak boleh rugi lebih dari yang ia bayar. Aturan mana yang paling cocok?** (bagian 9. Kasusnya sengaja memakai harga BTC, supaya HIP-3 terlihat menarik)
- A. HIP-1: salah. HIP-1 membuat token biasa, tanpa penyelesaian pada tanggal tertentu.
- B. HIP-2: salah. Itu aturan memasang order otomatis untuk token HIP-1.
- C. HIP-3: salah. Temanya memang harga BTC, tetapi hasil perp mengikuti jarak harga, dan posisinya bisa dilikuidasi sebelum 1 Maret.
- D. HIP-4 **(benar)**: hasilnya 0 atau 1 pada waktu tertentu, dan dijamin penuh sejak awal. Tim itu tetap butuh templat yang disetujui validator dan stake yang besar.

**7. Tim kecilmu membuat aplikasi trading yang lebih nyaman untuk pasar HYPE dan BTC yang sudah ada. Pendapatannya dari order user. Apa yang kamu butuhkan?** (bagian 9)
- A. Dex HIP-3 dengan stake 500.000 HYPE: salah. Itu untuk membuka pasar baru, bukan memakai pasar yang sudah ada.
- B. Token HIP-1 untuk aplikasi: salah. Token tidak membuat aplikasi menerima fee dari order.
- C. Builder code **(benar)**: user menyetujui batas fee, lalu aplikasi menerima fee dari order yang dikirimnya. Caranya di modul 14.
- D. Menjadi validator: salah. Validator mendapat reward dari stake, bukan dari order di aplikasimu.

## Pertanyaan wawancara

**1. Slashing otomatis belum ada di Hyperliquid. Lalu kenapa penarikan stake tetap menunggu 7 hari?**
- Stake adalah bobot suara. Kalau bisa langsung keluar, pelaku bisa pergi sebelum serangannya diketahui.
- Selama antrean, masih ada waktu untuk slashing atau tindakan komunitas.
- Untuk operator HIP-3, slashing lewat suara validator sudah ada aturannya, dan stake di antrean tetap terjangkau.
- Biayanya ditanggung pemilik: tanpa reward, dan harga HYPE bisa bergerak selama menunggu.

**2. Kamu membuat tombol "Keluar dari staking" di aplikasi. Apa yang kamu tampilkan, dan kegagalan apa yang kamu tangani?**
- Pisahkan dua langkah: cabut delegasi, lalu tarik ke spot. Jangan tampilkan "7 hari" sebelum langkah kedua dikirim.
- Tampilkan lokasi HYPE, akhir kunci per validator, dan waktu selesai setiap penarikan.
- Tangani delegasi yang masih terkunci, antrean yang sudah berisi lima, dan langkah kedua yang gagal setelah langkah pertama berhasil.
- Ambil status dari API, bukan dari timer di browser. Peringatkan bahwa menambah delegasi memulai ulang kunci.
- Sebutkan bukti: ada alamat dengan jeda lebih dari 6 hari di antara kedua langkah.

**3. Seorang klien ingin membuka pasar perp baru di Hyperliquid. Apa yang kamu jelaskan sebelum menulis kode?**
- Syarat stake 500.000 HYPE, minimal 183 hari, dan risiko stake itu dipotong.
- Oracle adalah tanggung jawab operator: sumber harga, kiriman tiap beberapa detik, pemantauan, dan rencana saat sumbernya mati.
- Private key yang dicuri tetap menjadi risiko operator. Pisahkan private key per tugas, dan batasi izinnya.
- Kalau stake-nya dari pemegang token liquid staking, mereka ikut menanggung pemotongan dan harus diberi tahu.
- Tanyakan dulu apakah pasar baru memang perlu. Kalau tidak, builder code jauh lebih ringan.

## Di luar cakupan

| Topik | Tujuan |
|---|---|
| Rumus share dan rasio tukar token | Modul 6 |
| Memakai token liquid staking sebagai jaminan, dan pemilihan harganya | Modul 10 |
| Aksi staking dari kontrak lewat CoreWriter (nomor 3, 4, 5) | Modul 13 |
| Builder code, ID aset HIP-3 dan HIP-4, menandatangani aksi staking | Modul 14 |
| Vault buatan sendiri di HyperEVM | Modul 6 dan 16 |
| Menjalankan node dan validator, tingkat diskon fee, staking link, aset quote (stake 200.000 HYPE), HIP-3\* | Tidak dibahas di kurikulum. Tautkan ke docs |

## Keputusan lead

Diterima 2026-12-26: simulasi 2 menggantikan simulator HIP-2, alamat asli dipakai di latihan Python tanpa nama proyek, dan kHYPE disebut satu kali secara netral. Tidak ada perubahan mesin, komponen bersama, atau dependency.
