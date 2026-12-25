# Brief: peta Hyperliquid

Modul 1, Tahap 1. Ini halaman pertama yang dibuka pelajar. Tugasnya memberi peta: apa saja bagiannya, siapa menentukan apa, dan di mana hasilnya terlihat. Detail diserahkan ke modul lain. Bukan saran trading.

## Tujuan

Setelah modul ini, pelajar bisa:

1. Menjelaskan state, transaksi, blok, wallet, tanda tangan, nonce, dan gas kepada sesama backend developer, termasuk satu batas dari setiap analoginya.
2. Menentukan apakah sekelompok validator cukup untuk memfinalkan blok, dari stake masing-masing.
3. Menjelaskan hubungan HyperCore dan HyperEVM, dan menyebut tiga jalur penghubungnya.
4. Menelusuri order dan transaksi EVM dari wallet sampai hasil, lalu menunjuk langkah yang berbeda.
5. Membedakan tiga arti "gagal": tidak pernah masuk blok, masuk blok tetapi ditolak HyperCore, dan masuk blok tetapi revert di HyperEVM.
6. Membaca blok asli dari kedua sisi tanpa wallet, dan tidak tertukar antara dua nomor blok.
7. Menunjuk modul mana yang membahas HYPE, USDC, HLP, builder code, HIP-3, dan agent wallet.

| Tujuan | Diuji oleh |
|---|---|
| 1 | Kuis 1, wawancara 1 |
| 2 | Kuis 2, percobaan 1 bagian validator |
| 3 | Kuis 3, wawancara 1 |
| 4 | Percobaan 1, kuis 5 |
| 5 | Percobaan 1, kuis 4, wawancara 2 |
| 6 | Percobaan 2, kuis 6 |
| 7 | Tabel peta pelaku (tidak dikuiskan, karena hanya hafalan) |

## Fakta

`HL` = `https://hyperliquid.gitbook.io/hyperliquid-docs`. API info = `POST https://api.hyperliquid.xyz/info`. RPC = `POST https://rpc.hyperliquid.xyz/evm`. Explorer = `POST https://rpc.hyperliquid.xyz/explorer`.

### Konsensus

| Fakta | Sumber | Dicek |
|---|---|---|
| HyperBFT adalah varian HotStuff. Validator membuat blok sebanding dengan HYPE yang di-stake kepadanya | HL/hypercore/overview | 2026-12-25 |
| Quorum adalah kumpulan validator dengan **lebih dari** 2/3 total stake. Konsensus mensyaratkan satu quorum stake jujur | HL/hypercore/staking | 2026-12-25 |
| Satu round berisi transaksi dan tanda tangan dari satu quorum validator. Setelah committed, barulah round dikirim ke state eksekusi. Semua node jujur sepakat pada urutan round yang committed | HL/hypercore/staking | 2026-12-25 |
| Jadi konsensus menetapkan urutan dulu, lalu eksekusi menentukan hasilnya. Tanpa quorum, tidak ada round baru yang committed | Turunan dari dua baris di atas | 2026-12-25 |
| Setiap order, cancel, trade, dan likuidasi terjadi onchain dengan finality satu blok | HL/about-hyperliquid | 2026-12-25 |
| Validator dan stake-nya tetap selama satu epoch, 100 ribu round | HL/hypercore/staking | 2026-12-25 |
| Validator bisa di-jail kalau lambat merespons. Belum ada slashing otomatis | HL/hypercore/staking | 2026-12-25 |
| Mainnet: 35 validator terdaftar, 27 aktif, total stake aktif 438,15 juta HYPE | API `validatorSummaries` | 2026-12-25 |
| Tiga validator aktif terbesar memegang 36,1% stake. Lima validator bernama "Hyper Foundation" memegang 47,5% | Turunan dari API `validatorSummaries` | 2026-12-25 |

### Dua bagian, satu state

| Fakta | Sumber | Dicek |
|---|---|---|
| State Hyperliquid terdiri dari HyperCore dan HyperEVM. HyperCore memuat margin dan matching engine | HL/hypercore/overview | 2026-12-25 |
| HyperEVM bukan chain terpisah. Ia diamankan konsensus HyperBFT yang sama | HL/hyperevm | 2026-12-25 |
| Staking HYPE terjadi di HyperCore | HL/hypercore/staking | 2026-12-25 |
| Trading di Hyperliquid bebas gas | HL/onboarding/how-to-start-trading | 2026-12-25 |
| Pembatas spam di HyperCore antara lain kuota per alamat: 1 request per 1 USDC volume, dengan bekal awal 10.000 request | HL/for-developers/api/rate-limits-and-user-limits | 2026-12-25 |
| Akun HyperCore baru dikenai biaya aktivasi 1 quote token pada transfer pertama ke akun itu. Akun yang belum aktif tidak bisa mengirim aksi CoreWriter | HL/for-developers/api/activation-gas-fee | 2026-12-25 |
| HYPE adalah token gas HyperEVM, dengan 18 desimal. Base fee dan priority fee dibakar | HL/for-developers/hyperevm | 2026-12-25 |
| Chain ID 999 mainnet dan 998 testnet | HL/for-developers/hyperevm; RPC `eth_chainId` menjawab `0x3e7` dan `0x3e6` | 2026-12-25 |
| Blok kecil 3 juta gas tiap 1 detik, blok besar 30 juta tiap 1 menit, dalam satu deret nomor | HL/for-developers/hyperevm/dual-block-architecture | 2026-12-25 |
| Terlihat di chain: 54854877 (kecil) dan 54854878 (besar) punya timestamp sama, tepat di detik :00. Blok besar datang sebagai tambahan setelah blok kecil detik itu | Diuji lewat RPC `eth_getBlockByNumber` | 2026-12-25 |
| Satu transaksi asli di blok besar 54854878 memakai 4.512.613 gas, lebih dari batas satu blok kecil | Diuji lewat RPC `eth_getBlockReceipts`, tx `0x6f37dd3f...76c41a34` | 2026-12-25 |

### Penghubung

| Fakta | Sumber | Dicek |
|---|---|---|
| Kontrak membaca HyperCore lewat read precompile, mulai alamat `0x...0800`. Nilainya sama dengan state HyperCore terbaru saat blok EVM dibuat | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-25 |
| Precompile `0x...0809` memberi nomor blok L1, dan menjawab di mainnet | Diuji lewat RPC `eth_call` | 2026-12-25 |
| Kontrak mengirim aksi lewat CoreWriter di `0x3333333333333333333333333333333333333333`. Aksi ditunda onchain sampai beberapa detik, dan bisa gagal | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-25 |
| Aksi CoreWriter muncul dua kali di explorer L1: saat masuk antrean dan saat dieksekusi | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-25 |
| Tiga aksi CoreWriter mainnet: antre 16-61 ms setelah detik blok EVM, dieksekusi 334-340 ms dan 5 blok L1 kemudian | Diuji: blok EVM 54854931, 54854954, 54854990 dicocokkan dengan Explorer `userDetails` | 2026-12-25 |
| Urutan pada blok L1 yang menghasilkan blok EVM: blok L1, blok EVM, transfer EVM ke Core, aksi CoreWriter | HL/for-developers/hyperevm/interaction-timings | 2026-12-25 |
| Akun pengirim aksi CoreWriter harus sudah ada di HyperCore sebelum blok EVM dibuat. Transfer pembuka akun di blok yang sama tidak menolong | HL/for-developers/hyperevm/interaction-timings | 2026-12-25 |
| Token yang sudah ditautkan bisa dipindah antara HyperCore dan HyperEVM. HYPE memakai alamat `0x2222222222222222222222222222222222222222`, dan alamat itu hanya untuk HYPE | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers, HL/onboarding/how-to-use-the-hyperevm | 2026-12-25 |

### Perjalanan aksi

| Fakta | Sumber | Dicek |
|---|---|---|
| API server meneruskan transaksi ke node, lalu node menyebarkannya (gossip). Setelah masuk blok yang committed, API server menjawab dengan hasil eksekusinya | HL/hypercore/api-servers | 2026-12-25 |
| Transaksi HyperEVM melewati RPC server sebelum dikirim ke L1. Mempool HyperEVM adalah state onchain di L1 | HL/for-developers/hyperevm, HL/for-developers/hyperevm/dual-block-architecture | 2026-12-25 |
| Transaksi EVM muncul dulu di blok L1 sebagai aksi `evmRawTx`, lalu dieksekusi di blok EVM. Contoh: L1 1270862433 (15:37:35,307 UTC), lalu EVM 54855036 (15:37:36 UTC). Contoh kedua: L1 1270862423, lalu EVM 54855035 | Diuji: keccak256 dari `data` di Explorer sama dengan hash di RPC | 2026-12-25 |
| Hash transaksi yang sama berbeda di kedua sisi: `0xc8364577...` di L1, `0x6af6a5ec...` di HyperEVM | Diuji, sama dengan baris di atas | 2026-12-25 |
| Order yang ditolak tetap ada di blok L1, dan kolom `error` di `blockDetails` tetap `null`. Dari 40 order yang dicek, 31 IOC berstatus `iocCancelRejected` dan 2 ALO `badAloPxRejected`, semuanya `error: null` | Diuji: Explorer `blockDetails` dicocokkan dengan API `orderStatus` | 2026-12-25 |
| Jawaban order yang ditolak: `status` luar `"ok"`, sedangkan pesan error ada di dalam `statuses` | HL/for-developers/api/exchange-endpoint | 2026-12-25 |
| Sebagian error diperiksa lebih awal (pre-validation), dan satu error dikembalikan untuk seluruh payload | HL/for-developers/api/error-responses | 2026-12-25 |
| Tanda tangan yang salah menghasilkan alamat signer lain, dengan error seperti `User or API Wallet 0x... does not exist` | HL/for-developers/api/signing | 2026-12-25 |
| Nonce mencegah replay. Ethereum memakai urutan ketat per alamat. HyperCore menyimpan 100 nonce tertinggi per signer, jadi tidak harus berurutan | HL/for-developers/api/nonces-and-api-wallets | 2026-12-25 |
| Transaksi EVM yang revert tetap membayar gas. Contoh asli: status `0x0`, 85.216 gas, biaya 0,000012898018597536 HYPE | Diuji lewat RPC, blok 54854915, tx `0x37f3e663...94c1fb24` | 2026-12-25 |
| Kolom `user` pada `evmRawTx` di Explorer bukan pengirim transaksi EVM-nya. Di dua pasang blok yang dicek, `user` adalah `0x58e1...132e`, sedangkan `from` di RPC `0x3822...ddb5` | Diuji: Explorer `blockDetails` dibandingkan dengan RPC `eth_getTransactionByHash` | 2026-12-26 |

### Pelaku

| Fakta | Sumber | Dicek |
|---|---|---|
| HYPE dipakai untuk mengamankan jaringan, membayar biaya jaringan, dan diskon fee trading | HL/about-hyperliquid/hyperliquid-101-for-non-crypto-audiences | 2026-12-25 |
| USDC dicetak langsung di Hyperliquid. Jalur utamanya CCTP dari Circle. Bridge Arbitrum lama sudah deprecated dan memegang kurang dari 10% USDC di HyperCore | HL/hypercore/usdc, HL/for-developers/api/usdc | 2026-12-25 |
| HLP adalah vault protokol: market making, likuidasi, memasok USDC di Earn, dan menerima sebagian fee. Siapa saja bisa deposit | HL/hypercore/vaults/protocol-vaults | 2026-12-25 |
| Builder code memberi aplikasi fee dari fill yang dikirimnya untuk user, setelah user menyetujui batas maksimumnya dengan wallet utama | HL/trading/builder-codes | 2026-12-25 |
| HIP-3: siapa pun yang memenuhi syarat stake bisa membuka perp dex sendiri di HyperCore. Syarat mainnet 500 ribu HYPE | HL/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals | 2026-12-25 |
| Agent wallet (API wallet) adalah kunci terpisah yang diizinkan akun utama untuk menandatangani. Query data tetap memakai alamat akun utama | HL/for-developers/api/nonces-and-api-wallets | 2026-12-25 |

### Data asli dari browser

| Fakta | Sumber | Dicek |
|---|---|---|
| Ketiga endpoint menjawab `access-control-allow-origin: *`, termasuk preflight `OPTIONS` dengan `content-type` | Diuji dengan origin `http://localhost:4321` | 2026-12-25 |
| `blockDetails` butuh nomor blok. Nomor terbaru bisa didapat dari precompile `0x...0809` | Diuji: hasilnya langsung bisa dibuka di Explorer | 2026-12-25 |
| Kecepatan terukur: sekitar 13,7 blok L1 per detik selama 20 detik. Satu jawaban `blockDetails` berukuran 70-730 KB untuk 184-2.025 transaksi | Diuji lewat RPC dan Explorer | 2026-12-25 |
| Nomor blok EVM yang dimasukkan ke `blockDetails` tetap dijawab, tetapi dengan blok L1 lain. 54854915 menghasilkan blok 15 Juli 2023 | Diuji lewat Explorer | 2026-12-25 |
| Nomor yang belum ada: HTTP 200 berisi `{"type":"error","message":"invalid block height: ..."}` di Explorer, dan `error.code` -32603 di RPC | Diuji | 2026-12-25 |
| Bobot request explorer 40, dari batas 1.200 per menit per IP. RPC memakai batas IP yang sama | HL/for-developers/api/rate-limits-and-user-limits, HL/for-developers/hyperevm/json-rpc | 2026-12-25 |

### Perbedaan docs dan kondisi asli

- **CoreWriter di mainnet.** HL/hyperevm masih menulis write system contract belum aktif di mainnet. Kenyataannya kontraknya ada dan dipakai. Pelajaran mengikuti kondisi asli.
- **Read precompile.** Docs menulis "the testnet EVM provides". Di mainnet juga menjawab.
- **Lama tunda CoreWriter.** Docs: sampai beberapa detik. Tiga contoh terukur sekitar 0,34 detik. Di pelajaran tulis "bisa sampai beberapa detik", karena sampelnya kecil.
- **Finality.** HL/about-hyperliquid menulis satu blok. HL/for-developers/api/optimizing-latency menulis commit biasanya butuh 2 blok karena pipelining. Di pelajaran tulis "begitu committed, final", tanpa jumlah blok atau milidetik.
- **Latency.** Median 0,2 detik di halaman overview, sekitar 380 ms di halaman latency. Jangan disebut.
- **Blok kosong.** Docs menulis height hanya naik kalau round berisi transaksi. Blok 1270862422 punya `numTxs: 0`. Penjelajah harus bisa menampilkan blok kosong.
- **Bridge.** Banyak artikel lama menyebut bridge Arbitrum sebagai pintu utama. Docs sekarang menyebutnya deprecated.

## Lab

Modul ini **tidak punya lab Solidity** dan tidak punya folder `lab/`. "Tulis" pada pola belajar berarti menulis tebakan sebelum menekan tombol.

Kesalahan umum yang harus tertangkap tes logika:

| Kesalahan | Tertangkap oleh |
|---|---|
| Quorum dihitung dari jumlah validator | K2, K3 |
| Tepat 2/3 dianggap cukup | K3, K5 |
| Order yang ditolak dianggap tidak masuk blok | P2 |
| Order di HyperCore mengurangi HYPE untuk gas | P1, P2 |
| Revert mengembalikan gas | P4 |
| Receipt sukses dianggap berarti order dari kontrak berhasil | P5b |
| Aksi CoreWriter dijalankan sebelum transaksi EVM selesai | P5a |
| Blok besar dikenali dari jumlah transaksi, bukan `gasLimit` | B2 |

## Alur pelajaran

Target 1.200-1.500 kata di luar kuis dan wawancara.

| # | Bagian | Isi | Kata |
|---|---|---|---|
| 1 | Pembuka | Dua request dari wallet yang sama: beli HYPE di order book, dan setor HYPE ke sebuah kontrak. Yang satu bebas gas, yang lain tidak. Keduanya bisa gagal dengan cara yang berbeda. Di akhir halaman, pelajar bisa menunjuk di mana setiap hal itu terjadi | 80 |
| 2 | Blockchain untuk backend developer | Tabel analogi di bawah, lalu kuis 1 | 300 |
| 3 | Siapa yang menentukan urutan | Stake, validator, proposer, quorum, committed. HyperBFT menetapkan urutan, eksekusi menentukan hasil. Lalu kuis 2 | 180 |
| 4 | Satu state, dua bagian | Tabel HyperCore dan HyperEVM, tiga jalur penghubung, blok kecil dan besar. Lalu kuis 3 | 220 |
| 5 | Percobaan 1: ikuti satu aksi | Simulasi 1. Lalu tabel tiga arti "gagal", kuis 4 dan 5 | 300 |
| 6 | Percobaan 2: buka blok asli | Simulasi 2, cuplikan Python, lalu kuis 6 | 250 |
| 7 | Peta pelaku | Tabel satu kalimat per pelaku | 120 |
| 8 | Wawancara | Tiga pertanyaan | - |

### Bagian 2: tabel analogi

Urutannya penting, karena setiap baris memakai istilah dari baris sebelumnya.

| Istilah | Mirip apa di backend | Di mana analoginya berhenti |
|---|---|---|
| State | Isi database: saldo, posisi, order book | Setiap node menyimpan dan menghitung salinannya sendiri |
| Transaksi | Request POST yang mengubah state | Semua orang bisa membacanya, dan tidak bisa dihapus |
| Blok | Satu batch transaksi yang diterapkan berurutan | Urutannya disepakati banyak pihak, bukan satu server |
| Wallet | Pasangan kunci. Alamatnya mirip user ID | Asetnya ada di state chain, bukan di dalam wallet. Tidak ada reset password |
| Tanda tangan | Bukti siapa pengirimnya, seperti token di header | Token bisa dipakai untuk banyak request. Tanda tangan hanya sah untuk satu isi transaksi |
| Nonce | Idempotency key: transaksi yang sama tidak bisa dijalankan dua kali | Di HyperEVM harus berurutan. Di HyperCore tidak harus |
| Smart contract | Kode service beserta datanya | Dipasang di chain. Siapa saja bisa memanggilnya |
| Gas | Biaya komputasi, dihitung per operasi | Dibayar pengirim di muka sampai batas tertentu, dan tetap terpakai saat gagal |

Setelah tabel, tulis satu kalimat: "Kebalikan dari web biasa, membaca itu gratis dan menulis yang perlu tanda tangan." Lalu satu kalimat pengecualian: order di HyperCore tidak memakai gas. Penahannya kuota request per alamat.

### Bagian 3: isi wajib

- **Staking** di sini cukup satu kalimat: pemilik HYPE menitipkan bobot suara ke validator. Aturannya di modul 3.
- **Validator** adalah node yang ikut memilih. **Proposer** adalah validator yang mendapat giliran mengusulkan blok, sebanding dengan stake.
- **Quorum**: lebih dari 2/3 stake, bukan 2/3 jumlah validator, dan bukan tepat 2/3.
- Begitu committed, urutan itu final. Tidak perlu menunggu beberapa konfirmasi.
- Tanpa quorum, chain berhenti menambah blok. Ia tidak memilih hasil yang salah. Mirip Raft yang kehilangan mayoritas. Batas analoginya: Raft menganggap node bisa mati, sedangkan BFT juga tahan terhadap node yang berbohong, selama porsinya kurang dari 1/3 stake.
- Data asli, dengan tanggal: 27 validator aktif, dan lima yang bernama Hyper Foundation memegang 47,5% stake. Ajukan sebagai pertanyaan terbuka: apa artinya untuk quorum? Jawab di `<details>`: tanpa kelimanya, sisa stake 52,5%, jadi quorum tidak tercapai. Tulis netral, tanpa menilai.

### Bagian 4: isi wajib

| | HyperCore | HyperEVM |
|---|---|---|
| Isinya | Order book, margin, posisi, staking | Smart contract dan saldonya |
| Yang bisa kamu lakukan | Aksi yang sudah disediakan: order, cancel, transfer | Memasang kode sendiri |
| Cara memanggil | API Hyperliquid | JSON-RPC, seperti Ethereum |
| Biaya menulis | Bebas gas, ada fee trading saat order terisi | Gas dalam HYPE |
| Bloknya | Blok L1, belasan per detik saat diukur | Tiap 1 detik (kecil) dan tiap 1 menit (besar) |

Jelaskan "L1" di sini: chain Hyperliquid itu sendiri. Blok EVM dibuat di dalam eksekusi blok L1, dan nomornya deret lain.

Tiga jalur penghubung: baca (read precompile, modul 12), kirim aksi (CoreWriter, modul 13), pindah token (modul 13). Batas analogi "dua service dengan satu database": kontrak tidak bisa menulis langsung ke state HyperCore. Ia hanya mengirim aksi yang dijalankan belakangan.

### Bagian 5: urutan percobaan

Setiap langkah: tebak, jalankan, lalu buka `<details>`. Jangan menulis hasil di kalimat pertanyaan.

1. Jalankan "Order beli". Tebak: berapa HYPE yang terpakai untuk gas?
2. Jalankan "Order IOC". IOC dijelaskan satu kalimat: isi sekarang atau batal. Tebak: apakah order ini tercatat di blok?
3. Jalankan "Setor ke kontrak". Tebak: di blok mana transaksi ini pertama kali muncul?
4. Jalankan "Tarik dari kontrak". Tebak saldo HYPE di wallet sesudahnya.
5. Jalankan "Kontrak mengirim order". Tebak: saat receipt keluar, apakah order sudah terisi?
6. **Rusak.** Matikan validator sampai aksi tertahan, dengan sesedikit mungkin validator yang dimatikan. Jawaban: cukup A. Lalu cari tiga validator yang cukup tanpa dua lainnya. Jawaban: A, B, C.
7. **Rusak.** Pada percobaan 5, hapus centang "Kontrak punya akun di HyperCore". Mana yang berubah, dan mana yang tetap?

Lalu tabel **tiga arti gagal**:

| Gagal di mana | Contoh | Ada di blok? | Gas | Cara mengetahuinya |
|---|---|---|---|---|
| Sebelum chain | Tanda tangan salah, HYPE tidak cukup untuk gas | Tidak | Tidak | Error langsung dari API atau RPC |
| Di HyperCore | IOC tanpa lawan | Umumnya ya | Tidak ada | `status: "ok"`, tetapi ada `error` di dalam `statuses` |
| Di HyperEVM | Kontrak revert | Ya | Tetap terpakai | `status` receipt `0x0` |

"Umumnya", karena sebagian error order sudah ditolak saat pre-validation. Pengecualian ini **wajib** sampai ke pelajaran. Tekankan untuk pembaca FastAPI: HTTP 200 dan `"ok"` bukan bukti order terisi.

### Bagian 6: urutan percobaan

1. Tekan "Muat blok terakhir". Sisi mana yang lebih ramai, dan jenis aksi apa yang terbanyak?
2. Buka pasangan rekaman. Cari satu transaksi yang ada di kedua sisi. Kenapa hash-nya berbeda, dan kenapa waktunya tidak sama?
3. Cari blok besar terakhir. Bandingkan `gasLimit` dan detiknya dengan blok kecil.
4. **Rusak.** Salin nomor blok HyperEVM, lalu buka nomor itu di sisi L1. Tebak hasilnya dulu.
5. **Rusak.** Buka nomor yang belum ada. Lihat status HTTP dan isi jawabannya.

Jawaban nomor 2: hash L1 menghitung aksi pembungkusnya, sedangkan hash EVM menghitung transaksi di dalamnya. Waktunya berbeda karena transaksi menunggu blok EVM berikutnya.

Cuplikan Python, opsional, hanya memakai pustaka bawaan. Sudah dijalankan pada 2026-12-25:

```python
import json
from urllib.request import Request, urlopen

def post(url, isi):
    req = Request(url, json.dumps(isi).encode(), {"content-type": "application/json"})
    return json.load(urlopen(req, timeout=10))

r = post("https://rpc.hyperliquid.xyz/evm", {
    "jsonrpc": "2.0", "id": 1, "method": "eth_call",
    "params": [{"to": "0x0000000000000000000000000000000000000809", "data": "0x"}, "latest"],
})
tinggi = int(r["result"], 16)
blok = post("https://rpc.hyperliquid.xyz/explorer", {"type": "blockDetails", "height": tinggi})
print(tinggi, blok["blockDetails"]["numTxs"])
```

Yang perlu ditunjuk: nomor blok L1 didapat dengan bertanya ke HyperEVM. Itu jalur baca dari bagian 4, dipakai langsung.

### Bagian 7: peta pelaku

| Bagian | Satu kalimat | Dibahas di |
|---|---|---|
| HYPE | Token untuk gas di HyperEVM, staking, dan diskon fee | Modul 3 dan 5 |
| USDC dan bridge | Uang untuk collateral. Masuk lewat CCTP dari Circle, sedangkan bridge Arbitrum lama sudah deprecated | Modul 6 (token), modul 13 (transfer Core dan EVM) |
| HLP | Vault protokol yang memasang harga dan mengambil alih likuidasi. Siapa saja bisa deposit | Modul 2 dan 3 |
| Builder code | Cara aplikasi mendapat fee dari order yang dikirimnya untuk user | Modul 14 |
| HIP-3 | Aturan untuk membuka pasar perp sendiri dengan jaminan stake HYPE | Modul 3 |
| Agent wallet | Kunci terpisah yang boleh menandatangani atas nama akun utama, misalnya untuk bot | Modul 14 |

"Builder" di sini berarti pembuat aplikasi, bukan pembuat blok.

### Istilah dan tempat pertama dijelaskan

Penulis pelajaran memeriksa daftar ini sebelum selesai. Istilah tidak boleh muncul lebih awal, termasuk di kuis.

| Bagian | Istilah |
|---|---|
| 2 | state, transaksi, blok, node, wallet, alamat, tanda tangan, nonce, smart contract, gas |
| 3 | stake, validator, proposer, quorum, committed, HyperBFT |
| 4 | L1, HyperCore, HyperEVM, JSON-RPC, read precompile, CoreWriter |
| 5 | mempool, IOC, fill, receipt, revert, gwei |
| 6 | hash, `gasLimit`, timestamp |

Istilah order book, collateral, dan margin dianggap sudah dikenal dari pengalaman trading. "Mempool" dijelaskan sebagai antrean transaksi yang belum masuk blok. Gwei: 1 HYPE = 1.000.000.000 gwei.

## Visual

Dua komponen di `visual/`: `Perjalanan.tsx` dan `BlokAsli.tsx`. Logikanya di `perjalanan.ts` dan `blok-asli.ts`, berupa fungsi murni dengan tes Vitest. Semua kontrol bisa dipakai dengan keyboard, warna bukan satu-satunya penanda, dan gerakan mati saat reduced motion aktif.

### Simulasi 1: perjalanan satu aksi

**Tampilan.** Jalur dari kiri ke kanan: Wallet, Server, Mempool, Validator, Blok L1. Setelah Blok L1, jalur bercabang ke HyperCore dan HyperEVM, yang digambar di dalam satu kotak bertulisan "Satu state". Penanda aksi berpindah satu tempat per langkah. Di bawahnya ada penjelasan langkah dan tabel state sebelum dan sesudah.

**Kontrol**

- Pilihan aksi (lima, nama di bawah). Mengganti pilihan me-reset langkah dan state.
- Tombol "Langkah berikutnya", "Kembali", dan "Ulangi".
- Lima sakelar validator. Aktif sampai langkah `suara`. Sesudah committed dikunci dengan tulisan "Blok ini sudah final. Mematikan validator sekarang tidak mengubahnya." Tekan "Ulangi" untuk mencoba lagi.
- Kotak centang "Kontrak punya akun di HyperCore", hanya pada aksi kelima. Bawaannya tercentang.

**State awal**, sama untuk setiap aksi:

| Bagian | Isi |
|---|---|
| HyperCore | USDC kamu 1.000, posisi HYPE kamu 0, posisi kontrak 0. Order jual milik Tara: 5 HYPE di 68.82 |
| HyperEVM | HYPE di wallet kamu 3, HYPE di kontrak 2 |
| Harga gas | 0,1 gwei, tetap |

Hitung HYPE sebagai integer wei (`BigInt`), dan posisi serta harga sebagai integer × 100.

**Stake validator**: A 30, B 20, C 20, D 10, E 10, total 90. Aturan: `3 × suara > 2 × total`, dengan integer. Tampilkan "70 dari 90, butuh lebih dari 60", bukan persen yang dibulatkan.

| # | Validator hidup | Suara | Final? | Yang diajarkan |
|---|---|---|---|---|
| K1 | A, B, C, D, E | 90 | Ya | |
| K2 | A, B, C | 70 | Ya | Tiga dari lima validator cukup |
| K3 | B, C, D, E | 60 | Tidak | Empat dari lima belum cukup, dan tepat 2/3 belum cukup |
| K4 | A, C, D, E | 70 | Ya | |
| K5 | A, C, E | 60 | Tidak | Tiga validator yang lain dari K2 |
| K6 | A, B | 50 | Tidak | |
| K7 | A, B, C, E | 80 | Ya | |

Tanpa quorum, aksi berhenti di langkah `suara` dengan status `menunggu`. State tidak berubah, dan "Langkah berikutnya" nonaktif dengan alasannya. Menyalakan validator lagi membuat aksi bisa lanjut.

**Langkah**

```text
Order    tanda-tangan > server > mempool > suara > blok-l1 > core > jawaban
EVM      tanda-tangan > server > mempool > suara > blok-l1 > antre-evm > blok-evm > jawaban
Kontrak  tanda-tangan > server > mempool > suara > blok-l1 > antre-evm > blok-evm > jawaban > antre-core > core
```

| Langkah | Penjelasan di layar |
|---|---|
| `tanda-tangan` | Wallet menandatangani isi aksi. Private key tidak pernah dikirim |
| `server` | Order lewat API server, transaksi EVM lewat RPC. Server hanya meneruskan, tidak menentukan urutan |
| `mempool` | Node menyebarkan aksi ke node lain. Aksi menunggu masuk blok |
| `suara` | Proposer mengusulkan blok. Yang dipilih validator adalah seluruh blok, bukan aksi ini saja |
| `blok-l1` | Urutannya final. Hasilnya belum dihitung |
| `antre-evm` | Transaksi EVM sudah tercatat di blok L1, lalu menunggu blok EVM berikutnya |
| `blok-evm` | Kontrak dijalankan, gas dihitung |
| `antre-core` | Aksi dari kontrak sengaja ditunda, bisa sampai beberapa detik |
| `core` | HyperCore menjalankan aksi |
| `jawaban` | Hasil dikirim ke pengirim: respons API atau receipt |

**Hasil pasti** (semua validator hidup)

| # | Nama di layar | Hasil | Gas | State akhir yang berubah |
|---|---|---|---|---|
| P1 | Order beli 2 HYPE, harga maksimal 68.82 | Terisi 2 di 68.82, nilai 137,64 USDC | 0 | Posisi kamu 2. Order Tara tersisa 3 |
| P2 | Order IOC beli 2 HYPE, harga maksimal 68.81 | Ditolak: `Order could not immediately match against any resting orders.` Tetap tercatat di blok L1 | 0 | Tidak ada |
| P3 | Setor 1 HYPE ke kontrak | Sukses, status `0x1` | 50.000 × 0,1 = 5.000 gwei | Wallet 1.999995, kontrak 3 |
| P4 | Tarik 5 HYPE dari kontrak | Revert, status `0x0` | 30.000 × 0,1 = 3.000 gwei | Wallet 2.999997, kontrak tetap 2 |
| P5a | Kontrak mengirim order beli 2 HYPE di 68.82 | Receipt `0x1`, lalu order terisi 2 | 60.000 × 0,1 = 6.000 gwei | Wallet 2.999994, posisi kontrak 2, order Tara tersisa 3 |
| P5b | Sama, tanpa akun kontrak di HyperCore | Receipt tetap `0x1`, lalu aksi ditolak HyperCore | 6.000 gwei | Wallet 2.999994. Posisi kontrak 0, order Tara tetap 5 |

Tes juga memeriksa:

- P5a: pada langkah `jawaban`, order Tara masih 5. Berubah menjadi 3 baru di langkah `core`.
- P1-P5 dengan validator hidup K3: berhenti di `suara`, state sama dengan awal, gas 0.
- "Kembali" dari langkah mana pun mengembalikan state langkah sebelumnya.

Nama di layar tidak boleh memuat kata "gagal", "ditolak", "revert", atau "saldo kurang". Hasil baru muncul di langkah tempat ia terjadi.

**Penyederhanaan** (ditampilkan di dekat simulasi)

- Lima validator dengan stake buatan. Mainnet punya 27 validator aktif pada 25 Desember 2026.
- Pemungutan suara digambar satu kali. HyperBFT memakai beberapa tahap dan memprosesnya tumpang tindih.
- Validator hanya hidup atau mati. Validator yang berbohong tidak disimulasikan.
- Pada jalur EVM, blok L1 yang menghasilkan blok EVM juga melewati konsensus yang sama. Di sini tidak digambar ulang.
- Jumlah gas dan harga gas adalah angka buatan. Margin, fee trading, dan funding diabaikan.
- Server bisa menolak lebih awal, misalnya karena tanda tangan salah. Kasus itu ada di tabel di pelajaran.

### Simulasi 2: penjelajah blok asli

**Tampilan.** Dua kartu berdampingan: "Blok L1" dan "Blok HyperEVM". Tidak ada wallet dan tidak ada polling otomatis.

**Kontrol**

- "Muat blok terakhir": mengisi kedua kartu.
- "Cari blok besar terakhir": mengisi kartu HyperEVM.
- "Buka nomor": satu kolom angka dan pilihan sisi (L1 atau HyperEVM). Hanya menerima bilangan bulat positif.
- "Buka rekaman": pilihan pasangan, blok besar, atau blok kecil 54854915. Nama ketiga tidak menyebut transaksi yang gagal, supaya pelajar menemukannya sendiri.

**Permintaan**

1. Kartu L1: RPC `eth_call` ke `0x0000000000000000000000000000000000000809` dengan `data: "0x"`. Ubah hex menjadi angka, lalu kirim `{"type":"blockDetails","height":N}` ke Explorer.
2. Kartu HyperEVM: RPC `eth_getBlockByNumber` dengan `["latest", true]`, lalu `eth_getBlockReceipts` untuk nomor itu. Pasangkan receipt lewat `transactionHash`, bukan urutan.
3. Blok besar: ambil blok terbaru `n` dengan timestamp `t`. `k = n - (t % 60)`. Coba `k`, `k+1`, `k-1`, `k-60`, `k-61`, `k-59`, dan berhenti di blok pertama dengan `gasLimit` 30.000.000. Kalau tidak ketemu, tulis begitu dan tawarkan rekaman. Cara ini menemukan blok besar pada 12 dari 12 nomor yang dicoba.

Batas waktu 8 detik per permintaan. Tombol nonaktif selama memuat dan 2 detik sesudahnya, karena bobot Explorer 40 dari 1.200 per menit.

**Isi kartu L1**: nomor, waktu UTC, proposer, jumlah transaksi, dan batang komposisi dengan angka. Tampilkan juga maksimal 8 contoh: alamat disingkat, jenis, dan satu kalimat penjelasan. Transaksi `evmRawTx` selalu masuk contoh kalau ada.

| Kelompok | Jenis aksi | Penjelasan |
|---|---|---|
| Order | `order` | Memasang order |
| Batal | `cancel`, `cancelByCloid`, `scheduleCancel` | Membatalkan order, atau menjadwalkan pembatalan |
| Ubah | `modify`, `batchModify` | Mengganti order |
| EVM | `evmRawTx` | Transaksi HyperEVM yang masuk lewat blok L1 |
| Lainnya | Selain di atas | Tampilkan nama jenisnya apa adanya |

Di bawah contoh, tulis: "Kolom error kosong tidak berarti order terisi. Explorer tidak menampilkan alasan penolakan per order."

**Isi kartu HyperEVM**: nomor, waktu UTC, jenis blok (besar kalau `gasLimit` 30.000.000, kecil kalau 3.000.000, selain itu tampilkan angkanya), dan batang `gasUsed` dari `gasLimit`. Tabel transaksi berisi hash singkat, tujuan, gas, biaya dalam gwei, dan status sebagai teks "sukses" atau "revert". Kalau `to` kosong, tulis "membuat kontrak".

Semua teks dari API ditampilkan sebagai teks biasa, bukan HTML.

**Hasil pasti untuk tes**

| # | Masukan | Hasil |
|---|---|---|
| B1 | Rekaman L1 1270862433 | 979 transaksi: 461 order, 452 batal, 64 ubah, 1 EVM, 1 lainnya. Waktu 2026-12-25 15:37:35 UTC |
| B2 | Rekaman EVM 54854878 | Besar. 5 transaksi, `gasUsed` 6.683.918 dari 30.000.000 (22,3%). Waktu 15:35:00 UTC. Satu transaksi memakai 4.512.613 gas |
| B3 | Rekaman EVM 54855036 | Kecil. 1 transaksi, 474.835 gas, biaya 47.483,5 gwei. Waktu 15:37:36 UTC |
| B4 | Rekaman EVM 54854915 | Kecil. 4 transaksi, 3 sukses dan 1 revert. Yang revert memakai 85.216 gas, biaya 12.898,018597536 gwei |
| B5 | L1 dengan `numTxs: 0` dan `txs: []` | Kartu tetap tampil dengan tulisan "Blok kosong", tanpa pembagian dengan nol |
| B6 | `{"type":"error","message":"invalid block height: 9999999999"}` dengan HTTP 200 | Dianggap galat, dan pesan aslinya ditampilkan |
| B7 | JSON-RPC dengan `error.code` -32603 | Dianggap galat, bukan blok kosong |
| B8 | `t % 60 = 37`, `n` = 54854915 | Kandidat pertama 54854878 |
| B9 | `t % 60 = 0`, `n` = 54854877 (kecil) | Kandidat kedua, 54854878 |

**Rekaman.** Simpan di `visual/rekaman.ts`. Untuk L1, simpan hasil ringkasan dan 8 contoh saja, karena jawaban aslinya 362 KB. Ambil ulang dari Explorer dan RPC dengan nomor di atas, lalu cocokkan dengan B1-B4. Kalau API menolak nomor lama, lapor ke lead, jangan mengarang isinya.

Pasangan rekaman menandai transaksi yang sama di kedua kartu:

| | L1 | HyperEVM |
|---|---|---|
| Blok | 1270862433 | 54855036 |
| Waktu | 15:37:35,307 | 15:37:36 |
| Hash | `0xc8364577a8573682c9b0044bbfd2610000715d5d435a55546bfef0ca675b106d` | `0x6af6a5ecd2b2df38821fade0a2c8bbf9f3c830d0267533b76c2951c88025d7d8` |

Pencocokan ini hanya ada di rekaman. Blok yang dimuat langsung tidak dicocokkan.

**Kalau API gagal.** Kartu yang gagal menampilkan sebabnya dan tombol rekaman. Kartu lainnya tetap jalan. Isi lama tidak dihapus, tetapi diberi waktu pengambilannya. Rekaman selalu diberi label "Rekaman 25 Desember 2026".

**Penyederhanaan** (ditampilkan di dekat penjelajah)

- Kedua kartu diambil hampir bersamaan, tetapi tidak berasal dari momen yang persis sama.
- Hasil per order tidak terlihat dari blok. Butuh query status order, yang dibahas di modul 14.
- Biaya dihitung dari `gasUsed × effectiveGasPrice` pada receipt.
- Transaksi sistem dari HyperCore ke HyperEVM tidak ditampilkan.

## Kuis

Jawaban benar ditandai **(benar)**. Acak posisi jawaban di pelajaran.

**1. Saldo Ani 100. Ia menandatangani dua transaksi yang sama-sama sah: kirim 80 ke Budi, dan kirim 50 ke Citra. Keduanya masuk blok yang sama. Apa yang menentukan siapa yang menerima uang?** (setelah bagian 2)
- A. Urutan keduanya di dalam blok **(benar)**: yang pertama berhasil, yang kedua kekurangan saldo. Karena itu semua node harus sepakat soal urutan, bukan cuma isi.
- B. Jam di laptop Ani saat menandatangani: salah. Jam pengirim bisa diatur sesuka hati, jadi tidak bisa dipakai sebagai penentu.
- C. Keduanya berhasil, dan saldo Ani menjadi -30: salah. Setiap transaksi diperiksa terhadap state terbaru saat dijalankan.
- D. Keduanya batal, karena saling bertentangan: salah. Transaksi dijalankan satu per satu, jadi yang pertama tidak tahu soal yang kedua.

**2. Empat validator punya stake 40, 30, 20, dan 10. Kelompok mana yang cukup untuk memfinalkan blok?** (setelah bagian 3)
- A. 30, 20, dan 10: salah. Jumlahnya 60 dari 100. Tiga dari empat validator, tetapi stake-nya kurang.
- B. 40 dan 30 **(benar)**: 70 dari 100, lebih dari 2/3. Yang dihitung stake, bukan jumlah validator.
- C. 40 dan 20: salah. 60 dari 100 adalah mayoritas biasa, belum lebih dari 2/3.
- D. Hanya keempatnya bersama-sama: salah. Kalau begitu, satu validator yang mati menghentikan chain.

**3. Kontrakmu di HyperEVM memakai harga oracle HYPE dari HyperCore. Siapa lagi yang harus kamu percaya, selain validator Hyperliquid yang sudah menjalankan kontrakmu?** (setelah bagian 4)
- A. Operator bridge antara kedua chain: salah. Keduanya bagian dari satu state, jadi tidak ada bridge di antaranya.
- B. API server yang mengirim harga ke kontrak: salah. Kontrak membaca lewat read precompile saat dieksekusi, bukan lewat HTTP.
- C. Validator khusus HyperEVM: salah. HyperEVM memakai konsensus yang sama.
- D. Tidak ada pihak tambahan **(benar)**: harga itu bagian dari state yang diamankan validator yang sama. Kualitas harga oracle-nya tetap perlu kamu nilai. Itu bahan modul 2 dan 10.

**4. Mana yang mengurangi saldo HYPE-mu di HyperEVM?** (setelah tabel tiga arti gagal)
- A. Order IOC di HyperCore yang tidak menemukan lawan: salah. Order itu tercatat di blok, tetapi HyperCore tidak memungut gas.
- B. Transaksi yang ditolak RPC karena nonce salah: salah. Transaksi itu tidak pernah masuk blok.
- C. Memanggil kontrak yang kemudian revert **(benar)**: perubahan state dibatalkan, tetapi komputasinya sudah dikerjakan, jadi gas tetap dibayar.
- D. Membaca saldo kontrak lewat JSON-RPC: salah. Membaca tidak membuat transaksi.

**5. Kontrakmu mengirim order lewat CoreWriter. Receipt transaksinya berstatus sukses. Apa yang bisa kamu simpulkan?** (setelah tabel tiga arti gagal)
- A. Order sudah terisi: salah. Saat receipt keluar, order itu bahkan belum dijalankan HyperCore.
- B. Order sudah masuk book, tinggal menunggu lawan: salah. HyperCore masih bisa menolaknya.
- C. Permintaannya sudah tercatat. Hasil ordernya harus dicek terpisah **(benar)**: aksi dari CoreWriter ditunda dan bisa gagal sendiri.
- D. Kalau order gagal, transaksinya otomatis dibatalkan: salah. Transaksi EVM sudah final. Tidak ada rollback lintas keduanya.

**6. Memasang kontrakmu butuh 4,5 juta gas. Apa yang harus dilakukan?** (setelah percobaan 2)
- A. Menaikkan harga gas supaya muat di blok kecil: salah. Harga gas memengaruhi prioritas, bukan batas ukuran blok.
- B. Mengarahkannya ke blok besar **(benar)**: batas blok kecil 3 juta gas, blok besar 30 juta. Caranya di modul 11.
- C. Mengirimnya biasa, karena transaksi otomatis dipecah ke dua blok kecil: salah. Satu transaksi selalu dijalankan utuh di satu blok.
- D. Memasangnya di HyperCore, karena di sana bebas gas: salah. HyperCore hanya menjalankan aksi bawaan, bukan kode buatanmu.

## Pertanyaan wawancara

**1. Jelaskan kepada backend engineer: apa hubungan HyperCore dan HyperEVM, dan apa bedanya dengan dua chain yang dihubungkan bridge?**
- Satu blockchain dengan satu state, diamankan validator dan konsensus yang sama.
- HyperCore berisi aksi bawaan seperti order book dan margin. HyperEVM menjalankan kontrak buatan siapa saja.
- Kontrak bisa membaca HyperCore, mengirim aksi, dan memindahkan token. Tidak perlu mempercayai operator bridge.
- Batasnya: tulisan ke HyperCore tidak instan dan tidak atomik dengan transaksi EVM.

**2. User melapor: "Transaksi saya sukses di explorer, tetapi ordernya tidak ada." Bagaimana kamu menelusurinya?**
- Tanyakan dulu jalurnya: order langsung ke HyperCore, atau lewat kontrak.
- Kalau langsung: kolom error kosong di explorer tidak cukup. Periksa `statuses` di respons, atau status order.
- Kalau lewat kontrak: receipt sukses hanya berarti permintaannya tercatat. Cari aksinya di HyperCore, yang bisa muncul belakangan.
- Periksa apakah akun kontrak sudah ada di HyperCore sebelum blok EVM dibuat.
- Pastikan nomor blok dan hash yang dibandingkan berasal dari sisi yang sama.

**3. Apa yang dijamin HyperBFT, dan apa yang terjadi kalau validator dengan 40% stake berhenti?**
- Yang dijamin: semua node jujur sepakat pada urutan transaksi, dan urutan yang committed tidak berubah.
- Yang tidak dijamin: transaksimu berhasil. Itu ditentukan saat eksekusi.
- Dengan 40% berhenti, sisanya 60%, kurang dari 2/3. Blok baru tidak bisa difinalkan sampai quorum kembali.
- Chain berhenti, bukan memilih hasil yang salah. State yang sudah final tetap aman.
- Yang dihitung stake, jadi sebaran stake lebih penting daripada jumlah validator. Sebutkan data 25 Desember 2026 sebagai contoh.
