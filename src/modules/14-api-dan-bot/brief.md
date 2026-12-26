# Brief modul 14: API dan bot

Modul 12 dan 13 memakai pintu on-chain: precompile untuk membaca, CoreWriter untuk menulis. Modul ini memakai pintu lain ke HyperCore yang sama, yaitu API. Pelajar mulai dari Python, lalu pindah ke TypeScript, dan berakhir di Portofolio 2.

Singkatan sumber: `HL/` berarti `https://hyperliquid.gitbook.io/hyperliquid-docs/`. Jangan mengulang tick, lot, asset ID, alasan pesanan ditolak, dan cloid. Semuanya sudah diajarkan di modul 13, cukup ditautkan.

## Tujuan

Setelah modul ini pelajar bisa:

1. Membaca harga, buku pesanan, posisi, dan fill lewat `POST /info`, dengan Python tanpa pustaka tambahan.
2. Membaca dan menulis TypeScript dasar: tipe, union, `bigint`, `async`, dan Promise.
3. Menyusun pesanan, menghitung hash-nya, dan menandatanganinya sampai cocok dengan contoh resmi SDK.
4. Menjelaskan mengapa tanda tangan yang salah muncul sebagai "alamat tidak dikenal", lalu mencari penyebabnya.
5. Memakai agent, bukan kunci utama, dan menyebut apa yang bisa dan tidak bisa dilakukan agent.
6. Menulis klien websocket yang tidak kehilangan dan tidak menghitung ganda fill saat sambungan putus.
7. Mengirim ulang pesanan dengan aman saat jawabannya hilang.
8. Menghitung pemakaian batas API dan biaya builder.

**Hasil nyatanya:** dua lab TypeScript yang lulus, lalu Portofolio 2 yang berjalan terhadap data mainnet atau testnet.

| Di luar modul ini | Tempatnya |
|---|---|
| Tick, lot, asset ID, alasan penolakan, cloid | Modul 13 |
| Strategi trading dan pembuat pasar | Tidak diajarkan |

## Keputusan rancangan

- **Python untuk membaca, TypeScript untuk menandatangani.** Pelajar mengenal API dalam bahasa yang sudah dikuasai, sehingga di bagian TypeScript hanya bahasanya yang baru.
- **Menandatangani sendiri sekali saja.** Docs menyarankan SDK. Lab 1 ada supaya pelajar bisa mencari kesalahan. Katakan ini di pelajaran.
- **Semua tahap wajib bisa selesai tanpa dana.** Faucet testnet meminta alamat yang pernah deposit di mainnet, jadi mengirim pesanan testnet adalah pilihan.
- **Pesanan hanya di testnet.** Mainnet hanya dibaca. Contoh bot menaruh satu pesanan jauh dari harga, lalu membatalkannya. Tidak ada saran trading.
- **Halaman tidak pernah meminta kunci.** Lab memakai kunci uji publik dari SDK. Tulis di dekatnya bahwa siapa pun tahu kunci itu, jadi jangan pernah mengirim dana ke alamatnya.
- Contoh memakai alamat Ani, bukan alamat orang: `0x00000000000000000000000000000000000a11ce`.

## Fakta

Tabel ini diperiksa `scripts/cek-fakta.mjs`. "Diuji" berarti dicoba ke mainnet, hanya membaca.

### Info API

| Fakta | Sumber | Dicek |
|---|---|---|
| Semua permintaan baca memakai `POST /info` dengan `type` di badan. Mainnet `https://api.hyperliquid.xyz`, testnet `https://api.hyperliquid-testnet.xyz` | HL/for-developers/api | 2026-12-27 |
| Harga dan ukuran datang sebagai string. `allMids` memberi `{"ETH":"1578.85", "@107":"69.7515", ...}` | API `allMids` | 2026-12-27 |
| `l2Book` memberi `{coin, time, levels:[beli, jual]}`, paling banyak 20 level per sisi. Tiap level `{px, sz, n}`, `n` jumlah pesanan | HL/for-developers/api/info-endpoint, API `l2Book` | 2026-12-27 |
| Asset ID berbeda per jaringan. ETH: 1 di mainnet, 4 di testnet. BTC: 0 di mainnet, 3 di testnet. Di testnet ID 1 adalah APT. Ambil ID dari `meta` jaringan yang dipakai | API `meta` mainnet dan testnet | 2026-12-27 |
| `clearinghouseState` memberi `marginSummary.accountValue`, `withdrawable`, `assetPositions[].position` dengan `szi` bertanda (negatif berarti short), `entryPx`, `liquidationPx`, dan `time` | API `clearinghouseState` | 2026-12-27 |
| `openOrders` memberi semua pesanan terbuka: `coin, side, limitPx, sz, oid, timestamp, origSz`, ditambah `cloid` kalau ada. `side` "B" beli, "A" jual | API `openOrders`, HL/for-developers/api/notation | 2026-12-27 |
| `userFills` memberi paling banyak 2.000 fill, terbaru dulu. `userFillsByTime` memberi 2.000 per jawaban, terlama dulu, dan hanya 10.000 fill terbaru yang tersedia | HL/for-developers/api/info-endpoint, urutannya API `userFills` dan `userFillsByTime` | 2026-12-27 |
| `startTime` di `userFillsByTime` inklusif. Sampai 21 fill satu akun jatuh di milidetik yang sama | API `userFillsByTime` | 2026-12-27 |
| `orderStatus` menerima `oid` angka atau cloid string. Pesanan tak dikenal dijawab HTTP 200 `{"status":"unknownOid"}` | HL/for-developers/api/info-endpoint, API `orderStatus` | 2026-12-27 |
| Pesanan dikenal dijawab `{"status":"order","order":{"order":{...},"status":"filled","statusTimestamp":...}}`. Status lain: `open`, `canceled`, `rejected`, `scheduledCancel`, `iocCancelRejected`, dan seterusnya | HL/for-developers/api/info-endpoint, API `orderStatus` | 2026-12-27 |
| Alamat agent bukan alamat akun. Bertanya dengan alamat agent memberi hasil kosong, bukan error | HL/for-developers/api/nonces-and-api-wallets | 2026-12-27 |
| `type` salah atau alamat rusak dijawab HTTP 422 `Failed to deserialize the JSON body into the target type`. Koin yang tidak ada di `l2Book` dijawab HTTP 500 `null` | API `/info` | 2026-12-27 |

### Batas

| Fakta | Sumber | Dicek |
|---|---|---|
| Per IP: 1.200 bobot per menit untuk REST. Bobot 2: `l2Book`, `allMids`, `clearinghouseState`, `orderStatus`, `spotClearinghouseState`, `exchangeStatus`. Bobot 60: `userRole`. Info lain yang terdokumentasi: 20 | HL/for-developers/api/rate-limits-and-user-limits | 2026-12-27 |
| Bobot bertambah 1 per 20 baris jawaban untuk `userFills`, `userFillsByTime`, `historicalOrders`, dan sejenisnya. Jadi 2.000 fill berbobot 20 + 100 = 120 | HL/for-developers/api/rate-limits-and-user-limits, hitungan turunan | 2026-12-27 |
| Kirim aksi: bobot 1 + floor(isi batch / 40). Batch 79 pesanan berbobot 2 | HL/for-developers/api/rate-limits-and-user-limits | 2026-12-27 |
| Per alamat (aksi saja, bukan info): 1 permintaan per 1 USDC volume seumur akun, dengan modal awal 10.000. Kalau habis, 1 permintaan per 10 detik. Batch n pesanan dihitung n | HL/for-developers/api/rate-limits-and-user-limits | 2026-12-27 |
| Batas pembatalan lebih longgar: min(batas + 100.000, batas x 2) | HL/for-developers/api/rate-limits-and-user-limits | 2026-12-27 |
| `userRateLimit` memberi `cumVlm, nRequestsUsed, nRequestsCap, nRequestsSurplus`. Alamat tanpa riwayat: cap 10000 | API `userRateLimit` | 2026-12-27 |
| Websocket per IP: 10 sambungan, 30 sambungan baru per menit, 1.000 langganan, 10 pengguna unik di langganan akun, 2.000 pesan keluar per menit, 100 `post` yang belum dijawab | HL/for-developers/api/rate-limits-and-user-limits | 2026-12-27 |

### Websocket

| Fakta | Sumber | Dicek |
|---|---|---|
| Alamat `wss://api.hyperliquid.xyz/ws` dan `wss://api.hyperliquid-testnet.xyz/ws`. Kirim `{"method":"subscribe","subscription":{"type":"l2Book","coin":"ETH"}}`, dijawab channel `subscriptionResponse` | HL/for-developers/api/websocket, Diuji | 2026-12-27 |
| Server menutup sambungan yang tidak menerima pesan darinya selama 60 detik. Diuji: sambungan diam ditutup sesudah 60,3 detik, kode 1006 | HL/for-developers/api/websocket/timeouts-and-heartbeats, Diuji | 2026-12-27 |
| `{"method":"ping"}` dijawab `{"channel":"pong"}`. SDK Python mengirim ping tiap 50 detik | HL/for-developers/api/websocket/timeouts-and-heartbeats, https://raw.githubusercontent.com/hyperliquid-dex/hyperliquid-python-sdk/master/hyperliquid/websocket_manager.py | 2026-12-27 |
| Server bisa memutus berkala tanpa pemberitahuan. Klien otomatis wajib menyambung lagi | HL/for-developers/api/websocket | 2026-12-27 |
| Docs: data yang terlewat ada di snapshot saat menyambung lagi. Jaringan: snapshot `userFills` hanya berisi 30 fill terakhir, terlama dulu. Akun ramai mengisi 30 fill dalam 56 sampai 123 detik, jadi putus lebih lama kehilangan fill | HL/for-developers/api/websocket, Diuji pada tiga vault publik | 2026-12-27 |
| Docs: pembaruan membawa `isSnapshot: false`. Jaringan: field `isSnapshot` tidak ada di pembaruan, jadi nilainya `undefined` | HL/for-developers/api/websocket/subscriptions, Diuji | 2026-12-27 |
| Sesudah putus 20 detik, 27 dari 30 fill di snapshot baru sudah pernah diterima | Diuji, `userFills` satu vault publik | 2026-12-27 |
| `tid` adalah hash 50 bit dari (oid pembeli, oid penjual). Pengenal yang unik adalah (waktu blok, coin, tid) | HL/for-developers/api/websocket/subscriptions | 2026-12-27 |
| Satu pesanan sering terisi berkali-kali: 142 oid punya lebih dari satu fill di 2.000 fill terakhir satu vault | API `userFills` | 2026-12-27 |
| `l2Book` selalu mengirim buku utuh, di blok yang berjarak minimal 0,5 detik dari kiriman terakhir. Pesan baru menggantikan yang lama | HL/for-developers/api/websocket/subscriptions | 2026-12-27 |
| `orderUpdates` tidak mengirim snapshot. Isinya `[{order:{coin,side,limitPx,sz,oid,timestamp,origSz,cloid}, status, statusTimestamp}]` | Diuji | 2026-12-27 |
| Langganan `allMids` ditandai usang. Penggantinya `fastAssetCtxs`, berformat biner terkompresi | HL/for-developers/api/websocket/subscriptions | 2026-12-27 |

### Tanda tangan

| Fakta | Sumber | Dicek |
|---|---|---|
| Docs menyarankan memakai SDK yang ada, bukan menulis penandatangan sendiri | HL/for-developers/api/signing | 2026-12-27 |
| Tanda tangan yang salah tidak ditolak sebagai "salah". Server memulihkan alamat lain, lalu menjawab `L1 error: User or API Wallet 0x... does not exist.` atau `Must deposit before performing actions. User: 0x...`. Alamatnya berubah kalau isinya berubah | HL/for-developers/api/signing | 2026-12-27 |
| Ada dua skema: aksi L1 (pesanan, batal, scheduleCancel) dan aksi yang ditandatangani pengguna (kirim USDC, tarik, approveAgent, approveBuilderFee) | HL/for-developers/api/signing, https://raw.githubusercontent.com/hyperliquid-dex/hyperliquid-python-sdk/master/hyperliquid/utils/signing.py | 2026-12-27 |
| Hash aksi L1: `keccak256(msgpack(aksi) + nonce 8 byte + vault + expires)`. Vault: `00` kalau tidak ada, atau `01` + 20 byte alamat. Expires: kosong kalau tidak ada, atau `00` + 8 byte. Angka 8 byte memakai big-endian | https://raw.githubusercontent.com/hyperliquid-dex/hyperliquid-python-sdk/master/hyperliquid/utils/signing.py | 2026-12-27 |
| Yang ditandatangani: EIP-712 `Agent(string source, bytes32 connectionId)`, `source` "a" di mainnet dan "b" di testnet, `connectionId` = hash aksi. Domain: name `Exchange`, version `1`, chainId 1337, verifyingContract alamat nol | https://raw.githubusercontent.com/hyperliquid-dex/hyperliquid-python-sdk/master/hyperliquid/utils/signing.py | 2026-12-27 |
| Aksi pengguna: domain name `HyperliquidSignTransaction`, version `1`, chainId = `signatureChainId`. SDK memakai `0x66eee` (421614). Tipenya bernama, misalnya `HyperliquidTransaction:ApproveAgent`, dan field-nya terbaca di dompet | https://raw.githubusercontent.com/hyperliquid-dex/hyperliquid-python-sdk/master/hyperliquid/utils/signing.py | 2026-12-27 |
| `signatureChainId` boleh chain apa pun. Yang menentukan jaringan adalah field `hyperliquidChain` "Mainnet" atau "Testnet" | https://raw.githubusercontent.com/hyperliquid-dex/hyperliquid-python-sdk/master/hyperliquid/utils/signing.py | 2026-12-27 |
| Penyebab salah yang disebut docs: skema tertukar, urutan field msgpack, nol di belakang angka, alamat berhuruf besar, dan percaya pada pemulihan lokal yang benar | HL/for-developers/api/signing | 2026-12-27 |
| Urutan field pesanan: `a, b, p, s, r, t, c`. Urutan aksi: `type, orders, grouping, builder`. `c` dan `builder` dihilangkan kalau tidak dipakai | https://raw.githubusercontent.com/hyperliquid-dex/hyperliquid-python-sdk/master/hyperliquid/utils/signing.py | 2026-12-27 |
| Angka ke string: dibulatkan ke 8 desimal, error kalau selisihnya 1e-12 atau lebih, lalu nol di belakang dibuang, tanpa notasi eksponen | https://raw.githubusercontent.com/hyperliquid-dex/hyperliquid-python-sdk/master/hyperliquid/utils/signing.py | 2026-12-27 |
| Flag `f` (batal cepat) harus dihilangkan kalau false. Aksi yang di-hash dengan `f: false` ditolak | HL/for-developers/api/exchange-endpoint | 2026-12-27 |

### Nonce, masa berlaku, dan pengaman

| Fakta | Sumber | Dicek |
|---|---|---|
| Server menyimpan 100 nonce tertinggi per penanda tangan. Nonce baru harus lebih besar dari yang terkecil di antaranya dan belum pernah dipakai | HL/for-developers/api/nonces-and-api-wallets | 2026-12-27 |
| Nonce harus di antara T - 2 hari dan T + 1 hari. T adalah waktu blok dalam milidetik | HL/for-developers/api/nonces-and-api-wallets | 2026-12-27 |
| SDK Python versi 0.24.1 memakai jam dalam milidetik langsung sebagai nonce, tanpa menjaga keunikan | https://raw.githubusercontent.com/hyperliquid-dex/hyperliquid-python-sdk/master/hyperliquid/utils/signing.py | 2026-12-27 |
| Nonce dicatat per penanda tangan. Subakun yang memakai agent yang sama berbagi satu himpunan nonce. Docs menyarankan satu agent per proses | HL/for-developers/api/nonces-and-api-wallets | 2026-12-27 |
| `expiresAfter` (milidetik) membuat aksi ditolak sesudah waktu itu. Aksi yang batal karena basi menghabiskan 5 kali jatah per alamat. Aksi pengguna tidak mendukungnya | HL/for-developers/api/exchange-endpoint | 2026-12-27 |
| `scheduleCancel` membatalkan semua pesanan terbuka pada `time`, minimal 5 detik dari sekarang. Tanpa `time`, jadwalnya dihapus. Paling banyak 10 kali terpicu per hari, diatur ulang 00:00 UTC | HL/for-developers/api/exchange-endpoint | 2026-12-27 |
| Vault induk HLP `0xdfc24b077bc1425ad1dea75bcb6f8158e10df303` tidak punya fill sendiri. Dari tujuh vault anaknya, dua punya lebih dari 600 fill dalam satu jam terakhir dan lima nol | API `vaultDetails` dan `userFillsByTime` | 2026-12-27 |
| `cancelByCloid` memakai `{"asset": angka, "cloid": "0x..."}`, bukan `a` dan `o` seperti `cancel`. Batal atas pesanan yang sudah tidak ada: `Order was never placed, already canceled, or filled.` | HL/for-developers/api/exchange-endpoint | 2026-12-27 |
| HTTP 200 dan `"status":"ok"` tidak berarti pesanan diterima. Hasil tiap pesanan ada di `response.data.statuses[]`: `resting`, `filled`, atau `error` | HL/for-developers/api/exchange-endpoint | 2026-12-27 |
| Batch yang gagal pra-validasi memberi satu error untuk semua pesanan | HL/for-developers/api/error-responses | 2026-12-27 |

### Agent, builder code, dan testnet

| Fakta | Sumber | Dicek |
|---|---|---|
| Agent (API wallet) disetujui akun utama lewat `approveAgent`. Satu agent tanpa nama dan sampai tiga bernama, ditambah dua per subakun | HL/for-developers/api/exchange-endpoint | 2026-12-27 |
| Masa berlaku bisa diatur dengan menambahkan `valid_until {timestamp}` sesudah nama, paling lama 180 hari | HL/for-developers/api/exchange-endpoint | 2026-12-27 |
| Agent tidak punya izin mengirim atau menarik dana. `approveBuilderFee` harus ditandatangani dompet utama. `agentSendAsset` ada, tetapi tujuannya harus akun yang sama | https://raw.githubusercontent.com/hyperliquid-dex/hyperliquid-python-sdk/master/examples/basic_agent.py, HL/for-developers/api/exchange-endpoint, HL/trading/builder-codes | 2026-12-27 |
| Agent dihapus kalau diganti (nama sama, atau sesama tanpa nama), kedaluwarsa, atau akunnya kosong. Catatan nonce-nya ikut hilang, jadi aksi lama bisa diputar ulang. Jangan memakai alamat agent bekas | HL/for-developers/api/nonces-and-api-wallets | 2026-12-27 |
| Builder code: field `builder: {"b": alamat, "f": angka}` di aksi pesanan. `f` dalam sepersepuluh basis poin, jadi `f` 10 = 1 bp = 0,01% | HL/trading/builder-codes, HL/for-developers/api/exchange-endpoint | 2026-12-27 |
| Biaya builder paling tinggi 0,1% di perp dan 1% di spot. Pengguna harus menyetujui batasnya dulu dengan `approveBuilderFee` dari dompet utama, bisa dicabut, paling banyak 10 persetujuan aktif | HL/trading/builder-codes | 2026-12-27 |
| Builder harus punya minimal 100 USDC nilai akun perp dan memakai mode akun standar | HL/trading/builder-codes | 2026-12-27 |
| Faucet testnet di https://app.hyperliquid-testnet.xyz/drip memberi 1.000 USDC tiruan, tetapi alamatnya harus pernah deposit di mainnet | HL/onboarding/testnet-faucet | 2026-12-27 |

## Angka rujukan

### Alamat yang dipulihkan untuk tiap kesalahan

Pesanan acuan dari SDK: beli aset 4, harga 1670.1, ukuran 0.0147, IOC, nonce 1677777606040, mainnet. Kunci uji publik `0x0123456789012345678901234567890123456789012345678901234567890123`, alamatnya `0x14791697260E4c9A71f18484C9f997B308e59325`. Server selalu menghitung hash dari JSON yang benar. Kolom hash adalah `connectionId` yang ditandatangani klien.

| Kesalahan klien | Hash klien | Alamat yang dilihat server |
|---|---|---|
| Tidak ada | `0x0fcbeda5…2908` | `0x14791697260E4c9A71f18484C9f997B308e59325` |
| `s` ditulis sebelum `p` | `0x83b0df17…8198` | `0x33baCA9b3ea21805159F6e9C40c64A772976D6DC` |
| Harga `"1670.10"` | `0xc52bc121…53ac` | `0xAFb4380B3CdbC01f3D6cf2a8400eA58ac363B0D2` |
| `c: ""` ikut di-hash | `0xa8d38bf3…35c6` | `0x1D19beb06EB0E5F294AAB192843D8C2d4C96e1B2` |
| Nonce di hash lebih 1 dari nonce di badan | `0x6aed7838…1b32` | `0x0Dfd5b9f061351Cc18162F92A0e23Cd5549E3ae6` |
| `source` "b" dikirim ke mainnet | `0x0fcbeda5…2908` | `0x1568Dd64b29BdAd492D5534CE55884Ad5F360E94` |
| `chainId` 999, bukan 1337 | `0x0fcbeda5…2908` | `0x011d3dfA273705D8558ccd407CBcc6F6b11a097a` |
| Vault ada di badan, lupa di hash | `0x0fcbeda5…2908` | `0xDC1cFC10e9F75D672510910BCEfBf3B2Ccb93Bef` |

Hash penuh yang benar: `0x0fcbeda5ae3c4950a548021552a4fea2226858c4453571bf3f24ba017eac2908`. Vault di baris terakhir: `0x1719884eb866cb12b2287399b15f7db5e7d775ea`, dari contoh SDK.

Baris `source` dan `chainId` penting: hash klien sama dengan hash server, tetapi alamatnya tetap salah. Mencocokkan hash saja belum cukup. Di baris vault, hash klien memang sama dengan hash pesanan acuan, tetapi server menghitung hash bersama vault, jadi hash keduanya berbeda.

### Isi msgpack pesanan acuan

78 byte: `83a474797065a56f72646572a66f72646572739186a16104a162c3a170a6313637302e31a173a6302e30313437a172c2a17481a56c696d697481a3746966a3496f63a867726f7570696e67a26e61`

| Byte | Arti |
|---|---|
| `83` | Objek berisi 3 kunci |
| `a4 74797065`, `a5 6f72646572` | `"type"`, `"order"` |
| `a6 6f7264657273`, `91`, `86` | `"orders"`, array berisi 1, objek berisi 6 kunci |
| `a1 61`, `04` | `"a"`, angka 4 |
| `a1 62`, `c3` | `"b"`, `true` |
| `a1 70`, `a6 313637302e31` | `"p"`, `"1670.1"` |
| `a1 73`, `a6 302e30313437` | `"s"`, `"0.0147"` |
| `a1 72`, `c2` | `"r"`, `false` |
| `a1 74`, `81`, `a5 6c696d6974`, `81`, `a3 746966`, `a3 496f63` | `"t"`: `{"limit": {"tif": "Ioc"}}` |
| `a8 67726f7570696e67`, `a2 6e61` | `"grouping"`, `"na"` |

Jumlahnya: 1 + 5 + 6 + 7 + 1 + 1 + 3 + 3 + 9 + 9 + 3 + 18 + 12 = 78.

### Putus dan pulih

Contoh buatan: satu fill per detik, klien sudah menyimpan 60 fill, sambungan putus D detik, dan snapshot memuat 30 fill terakhir. Pengisian celah mulai dari waktu fill terakhir yang diterima, inklusif.

| D (detik) | Fill terlewat | Hilang kalau hanya snapshot | Baris pengisian celah | Halaman | Ganda kalau tidak disaring | Hilang kalau hanya halaman pertama |
|---|---|---|---|---|---|---|
| 10 | 10 | 0 | 11 | 1 | 31 | 0 |
| 30 | 30 | 0 | 31 | 1 | 31 | 0 |
| 90 | 90 | 60 | 91 | 1 | 31 | 0 |
| 600 | 600 | 570 | 601 | 1 | 31 | 0 |
| 2.500 | 2.500 | 2.470 | 2.502 | 2 | 32 | 471 |

Rumus:

- Hilang kalau hanya snapshot = `max(0, D - 30)`.
- Baris = `D + 1`, ditambah 1 untuk tiap halaman lanjutan, karena baris batas diminta lagi. Halaman lanjutan diminta kalau jawabannya tepat 2.000 baris.
- Ganda = `30 + baris - D`.
- D 2.500, hanya halaman pertama: halaman itu memuat fill 0 sampai 1.999, snapshot memuat 2.471 sampai 2.500. Hilang 2.000 sampai 2.470, yaitu 471.

## Pelajaran

Target 5.000 sampai 6.000 kata. Kode Python dan TypeScript dijelaskan baris demi baris hanya pada bagian yang baru.

| # | Bagian | Gagasan utama |
|---|---|---|
| 1 | Tiga pintu ke HyperCore | `info` membaca, `exchange` menulis, websocket mendorong perubahan. Bandingkan dengan precompile dan CoreWriter: API memberi jawaban atas pesanan, CoreWriter tidak. Info tidak perlu kunci |
| 2 | Membaca dengan Python | Satu fungsi `info(badan)` cukup untuk semua. Harga datang sebagai string. ID aset berbeda per jaringan: ETH 1 di mainnet, 4 di testnet. Alamat salah ketik memberi akun kosong, bukan error |
| 3 | Dari Python ke TypeScript | Tabel jembatan, lalu empat hal yang paling sering menjebak: tipe hilang saat berjalan, `number` hanya satu jenis, `bigint` terpisah, dan Promise mulai berjalan sebelum di-`await` |
| 4 | "ok" yang bukan berhasil | HTTP 200 dan `status: "ok"` tetap bisa memuat `error` di dalam `statuses`. Union membuat compiler memaksa pelajar memeriksanya |
| 5 | Dari pesanan ke tanda tangan | Angka → string → msgpack → hash → EIP-712 `Agent`. Server tidak menerima alamat pengirim, tetapi memulihkannya. Visual `PerjalananTandaTangan`, lalu Lab 1 |
| 6 | Agent: kunci yang boleh hilang | Mengapa bot memakai agent, apa yang bisa dan tidak bisa dilakukannya, dan cara menyimpan kuncinya |
| 7 | Nonce dan kirim ulang | Nonce berupa waktu, bukan urutan. 100 nonce tertinggi. Waktu habis berarti "belum tahu". Kirim ulang permintaan yang sama persis. `expiresAfter` dan `scheduleCancel` sebagai pengaman |
| 8 | Websocket yang tahan putus | Snapshot, pembaruan, dan celah. Docs dan jaringan berbeda di dua tempat. Visual `PutusDanPulih`, lalu Lab 2 |
| 9 | Batas | Dua batas yang terpisah: per IP dan per alamat. Contoh hitungan |
| 10 | Builder code | Dari mana aplikasi mendapat biaya, dan siapa yang harus setuju. Hubungkan dengan lowongan backend yang menyebut builder code |
| 11 | Satu pesanan di testnet (pilihan) | Taruh satu pesanan jauh dari harga, baca statusnya lewat cloid, lalu batalkan |
| 12 | Portofolio 2 | Spesifikasi di bawah |

### Bagian 2: contoh Python

Sudah dijalankan ke mainnet. Pakai apa adanya:

```python
import json
import time
import urllib.request

API = "https://api.hyperliquid.xyz"


def info(badan: dict):
    permintaan = urllib.request.Request(
        f"{API}/info", json.dumps(badan).encode(), {"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(permintaan, timeout=10) as jawaban:
        return json.load(jawaban)


meta = info({"type": "meta"})
aset = {koin["name"]: i for i, koin in enumerate(meta["universe"])}
print("ID aset ETH:", aset["ETH"], "| desimal ukuran:", meta["universe"][aset["ETH"]]["szDecimals"])

buku = info({"type": "l2Book", "coin": "ETH"})
beli, jual = buku["levels"]
print("Beli terbaik:", beli[0], "| umur data:", int(time.time() * 1000) - buku["time"], "ms")
print("Jual terbaik:", jual[0])

ani = "0x00000000000000000000000000000000000a11ce"
print("Batas:", info({"type": "userRateLimit", "user": ani}))
print("Pesanan:", info({"type": "orderStatus", "user": ani, "oid": "0x" + "0" * 27 + "119c7"}))
```

Keluarannya pada 2026-12-27:

```text
ID aset ETH: 1 | desimal ukuran: 4
Beli terbaik: {'px': '1575.0', 'sz': '169.3302', 'n': 18} | umur data: 46 ms
Jual terbaik: {'px': '1575.1', 'sz': '280.3019', 'n': 30}
Batas: {'cumVlm': '0.0', 'nRequestsUsed': 0, 'nRequestsCap': 10000, 'nRequestsSurplus': 0}
Pesanan: {'status': 'unknownOid'}
```

Selisih harga: 1575.1 - 1575.0 = 0,1 dolar. Umur data bergantung pada jam komputer, jadi bisa saja negatif.

### Bagian 3: tabel jembatan

| Python | TypeScript | Yang perlu diingat |
|---|---|---|
| `x: int = 5` | `const x: number = 5` | `number` selalu float 64 bit. Bilangan bulat tepat hanya sampai 2^53 - 1 |
| `10**18 + 1` | `10n ** 18n + 1n` | Tanpa `n`, `10 ** 18 + 1 === 10 ** 18` bernilai `true` |
| `7 // 2` | `7n / 2n` | Pembagian `bigint` membuang pecahan. `bigint` tidak bisa dicampur dengan `number` |
| `Literal["Alo", "Ioc"]` | `'Alo' \| 'Ioc'` | Union. Dipakai jauh lebih sering daripada di Python |
| `TypedDict` | `type Level = { px: string; sz: string }` | Diperiksa sebelum berjalan, lalu dihapus. JSON dari jaringan tidak diperiksa siapa pun |
| `d.get("cloid")` | `p.cloid` dengan tipe `cloid?: string` | Field yang tidak ada bernilai `undefined`, bukan error |
| `a if a is not None else b` | `a ?? b` | `a \|\| b` juga mengganti `0` dan `""` |
| `await asyncio.gather(a(), b())` | `await Promise.all([a(), b()])` | `a()` langsung berjalan saat dipanggil, sebelum di-`await` |
| `except Exception as e` | `catch (e)` | `e` bertipe `unknown`, jadi periksa dulu dengan `e instanceof Error` |
| `==` | `===` | Jangan pakai `==`, karena tipenya diubah diam-diam |

Catatan untuk penulis: tanda `\|` di tabel hanya pelarian Markdown. Di kode tulis `|`.

Tunjukkan bahwa tipe tidak memeriksa data dari jaringan, dengan fungsi yang menerima `unknown`:

```ts
export function hargaDari(isi: unknown, koin: string): string {
  if (typeof isi !== 'object' || isi === null || !(koin in isi)) throw new Error(`${koin} tidak ada`);
  const harga = (isi as Record<string, unknown>)[koin];
  if (typeof harga !== 'string') throw new Error('harga bukan string');
  return harga;
}
```

### Bagian 4: membaca jawaban

```ts
type Hasil =
  | { resting: { oid: number } }
  | { filled: { oid: number; totalSz: string; avgPx: string } }
  | { error: string };
type Jawaban =
  | { status: 'ok'; response: { type: 'order'; data: { statuses: Hasil[] } } }
  | { status: 'err'; response: string };

function bacaJawaban(j: Jawaban): string {
  if (j.status === 'err') return `ditolak: ${j.response}`;
  const [hasil] = j.response.data.statuses;
  if ('error' in hasil) return `ditolak: ${hasil.error}`;
  if ('filled' in hasil) return `terisi ${hasil.filled.totalSz} di ${hasil.filled.avgPx}`;
  return `menetap, oid ${hasil.resting.oid}`;
}
```

Contoh: `{"status":"ok","response":{"type":"order","data":{"statuses":[{"error":"Order must have minimum value of $10."}]}}}` menjadi `ditolak: Order must have minimum value of $10.`. Tunjukkan juga bahwa menghapus baris `if (j.status === 'err')` membuat compiler menolak `j.response.data`.

### Bagian 6: isi tentang agent

| Agent bisa | Agent tidak bisa |
|---|---|
| Menaruh, mengubah, dan membatalkan pesanan | Mengirim USDC ke alamat lain |
| Mengatur leverage dan `scheduleCancel` | Menarik dana ke luar |
| Memindahkan aset antar-dex milik akun yang sama (`agentSendAsset`) | Menyetujui agent lain atau biaya builder |

- Kunci agent yang dicuri tetap berbahaya. Pencuri tidak bisa menarik dana, tetapi bisa menghabiskannya lewat transaksi yang buruk, misalnya melawan akunnya sendiri di pasar yang sepi.
- Simpan kunci agent testnet di variabel lingkungan, atau di `.env` yang tercantum di `.gitignore` sebelum commit pertama. Jangan mencetaknya di log. Jangan menempelkannya di halaman ini.
- Buat satu agent bernama per proses, dan beri `valid_until`. Kalau kuncinya bocor, ganti dengan nama yang sama: agent lama terhapus. Jangan memakai alamat lama lagi.
- Persetujuan agent dilakukan lewat halaman API di aplikasi testnet dengan dompet, bukan dengan menaruh kunci utama di skrip.
- Bertanya ke `info` memakai alamat akun, bukan alamat agent.

### Bagian 11: contoh SDK Python

**Belum dijalankan.** Ditulis dari sumber SDK versi 0.24.1, dan hanya sintaksnya yang diperiksa. Tandai begitu di pelajaran.

```python
import os
import secrets

import eth_account
from hyperliquid.exchange import Exchange
from hyperliquid.info import Info
from hyperliquid.utils.constants import TESTNET_API_URL
from hyperliquid.utils.types import Cloid

agen = eth_account.Account.from_key(os.environ["HL_AGENT_KEY"])
akun = os.environ["HL_ACCOUNT"]  # alamat akun utama, bukan alamat agent

info = Info(TESTNET_API_URL, skip_ws=True)
bursa = Exchange(agen, TESTNET_API_URL, account_address=akun)

harga = int(float(info.all_mids()["ETH"]) * 0.7)  # jauh di bawah pasar, supaya menetap di buku
cloid = Cloid.from_str("0x" + secrets.token_hex(16))

jawaban = bursa.order("ETH", True, 0.02, harga, {"limit": {"tif": "Alo"}}, cloid=cloid)
if jawaban["status"] != "ok":
    raise SystemExit(jawaban["response"])
hasil = jawaban["response"]["data"]["statuses"][0]
if "error" in hasil:
    raise SystemExit(hasil["error"])

print(info.query_order_by_cloid(akun, cloid))
print(bursa.cancel_by_cloid("ETH", cloid))
```

`Alo` membuat pesanan ditolak kalau akan langsung terisi. Pada harga 1.576, `harga` = 1.103 dan nilainya 0,02 x 1.103 = 22,06 USD, di atas batas 10 USD. Harga bulat selalu lolos aturan tick. SDK memakai jam langsung sebagai nonce, jadi dua aksi dalam milidetik yang sama bisa bentrok. Lab 2 memperbaiki hal itu.

### Istilah saat pertama muncul

| Istilah | Penjelasan singkat |
|---|---|
| Websocket | Sambungan yang tetap terbuka, sehingga server bisa mengirim lebih dulu |
| Snapshot | Isi lengkap pada satu saat, dikirim saat mulai berlangganan |
| msgpack | Format biner seperti JSON, tetapi lebih padat. Urutan kunci memengaruhi byte-nya |
| `connectionId` | Hash aksi yang ditandatangani |
| Agent, atau API wallet | Kunci kedua yang boleh bertransaksi untuk akun, tetapi tidak boleh menarik dana |
| Nonce | Angka sekali pakai. Di sini berupa waktu dalam milidetik |
| Backoff | Jeda yang makin panjang di antara percobaan ulang |
| Bobot | Biaya satu permintaan terhadap batas per menit |

## Contoh hitungan per bagian

**Bagian 5, angka ke string.**

| Masukan | Hasil | Jebakan |
|---|---|---|
| `100` | `"100"` | Membuang semua nol di belakang memberi `"1"` |
| `1670.10` | `"1670.1"` | `toFixed(8)` saja memberi `"1670.10000000"` |
| `0.0147` | `"0.0147"` | |
| `0.00000012` | `"0.00000012"` | `String(x)` memberi `"1.2e-7"` |
| `0.123456789` | error | Pembulatan diam-diam mengubah pesanan |

**Bagian 7, nonce.** Jam 5000: tiga aksi mendapat 5000, 5001, 5002. Jam 9000: 9000. Jam mundur ke 8000: 9001. Aturan: `max(jam, terakhir + 1)`.

**Bagian 8, jeda sambung ulang.** Jeda 1, 2, 4, 8, 16, 30, 30 detik memberi percobaan pada detik 1, 3, 7, 15, 31, 61, 91. Jadi ada lima percobaan dalam 60 detik, jauh di bawah batas 30.

**Bagian 9, batas per IP.**

- Memantau 10 akun dengan `clearinghouseState` tiap detik: 10 x 2 x 60 = 1.200 bobot per menit. Jatahnya habis tanpa sisa.
- `userFills` yang penuh berbobot 120, jadi paling banyak 10 per menit.
- Websocket memberi data yang sama tanpa bobot REST, tetapi paling banyak 10 pengguna unik.

**Bagian 9, batas per alamat.** Akun baru punya 10.000 permintaan. Bot yang mengirim satu pesanan per detik menghabiskannya dalam 10.000 / 3.600 = 2,8 jam. Kalau pesanannya terisi 500 USDC selama itu, jatahnya bertambah 500. Batch 40 pesanan tetap dihitung 40 di batas ini, walau di batas IP bobotnya hanya 2.

**Bagian 10, builder.** Pesanan 0,0147 ETH di 1.670,1 bernilai 24,55047 USD.

| `f` | Biaya | Dalam USD |
|---|---|---|
| 10 | 1 bp, 0,01% | 0,002455047 |
| 100 | 10 bp, 0,1%, batas perp | 0,02455047 |

## Kuis

| # | Bagian | Pertanyaan | Benar | Salah dan alasannya |
|---|---|---|---|---|
| 1 | 2 | Bot testnet memakai ID aset ETH dari `meta` mainnet, yaitu 1. Apa akibatnya? | Pesanannya menuju aset lain, karena di testnet ID 1 adalah APT | "Ditolak karena bukan ETH": server hanya melihat angka. "Tidak ada, ID-nya sama": ETH bernilai 4 di testnet |
| 2 | 4 | Jawabannya HTTP 200 dan `"status":"ok"`. Sudahkah pesanan terpasang? | Belum tentu, periksa `statuses` | "Sudah": `statuses` bisa berisi `error`. "Belum, tunggu websocket": hasilnya sudah ada di jawaban yang sama |
| 3 | 5 | Server menjawab `User or API Wallet 0x33ba… does not exist`, dan kamu tidak mengenal alamat itu. Apa yang diperiksa dulu? | Byte yang di-hash: urutan field, angka, nonce, dan sumber jaringan | "Kuncinya dicuri": alamat itu hanya hasil pemulihan dari hash yang lain. "Daftarkan alamat itu sebagai agent": alamatnya berubah pada pesanan berikutnya |
| 4 | 5 | Pemulihan tanda tangan di komputermu memberi alamat yang benar, tetapi server menolak. Mungkinkah? | Mungkin. Kamu memulihkan dari hash buatanmu sendiri, sedangkan server menghitung ulang hash dari JSON | "Tidak, tanda tangannya sah": sah hanya untuk hash itu. "Hanya kalau server rusak": ini penyebab yang disebut docs |
| 5 | 7 | Kiriman pesanan kehabisan waktu. Langkah berikutnya? | Tanya `orderStatus` lewat cloid, lalu kirim ulang permintaan yang sama kalau tidak dikenal | "Kirim lagi dengan nonce baru": dua pesanan bisa terpasang. "Anggap gagal": pesanan mungkin sudah menetap di buku |
| 6 | 8 | Kode memeriksa `data.isSnapshot === false` untuk mengenali pembaruan. Apa yang terjadi di mainnet? | Semua pembaruan terlewat, karena field-nya tidak ada | "Berjalan benar, sesuai docs": jaringan tidak mengirim field itu. "Snapshot terhitung dua kali": snapshot bernilai `true`, jadi tidak lolos pemeriksaan ini |
| 7 | 8 | Akun ramai putus dua menit. Cukupkah snapshot `userFills`? | Tidak, snapshot hanya 30 fill. Isi celahnya dengan `userFillsByTime` | "Cukup, docs menjanjikannya": isinya terbatas. "Tidak, dan datanya hilang selamanya": REST masih menyimpan 10.000 fill terbaru |
| 8 | 9 | Batch 79 pesanan dihitung berapa? | Bobot 2 per IP, dan 79 permintaan per alamat | "79 di keduanya": batas IP menghitung per 40. "1 di keduanya": batching tidak menghemat jatah alamat |

Panjang jawaban benar sengaja berbeda-beda. Acak urutan pilihannya.

## Lab

Dua lab TypeScript di `lab/1-tanda-tangan/` dan `lab/2-tahan-putus/`. Aturan filenya mengikuti "Mesin untuk `tes.ts`" di `CLAUDE.md`. `awal.ts` harus lolos pemeriksaan tipe. Pakai field kelas biasa, bukan `constructor(private x)`, karena Node menolak bentuk itu saat menjalankan TypeScript langsung, dan pelajar akan menyalin kodenya ke Portofolio 2.

### Lab 1: `1-tanda-tangan` (bagian 5)

**Diberikan:** tipe `Nilai` (union rekursif seperti JSON), `Pesanan {aset, beli, harga, ukuran, tif, reduceOnly?, cloid?}`, `Builder {alamat, biaya}`, `Jaringan`, dan `Opsi {vault?, expiresAfter?}`. Juga `teksKeByte(t)`, `bulatKeByte(n, panjang)` yang big-endian, dan kasus boolean di `msgpack`.

**Yang ditulis pelajar:**

1. `angkaKeWire(x)`: `toFixed(8)`, error kalau selisihnya 1e-12 atau lebih atau bukan angka terhingga, lalu buang nol pecahan di belakang.
2. `buatAksi(pesanan[], builder?)`: urutan `type, orders, grouping, builder` dan `a, b, p, s, r, t, c`. `c` dan `builder` tidak ada kalau tidak dipakai. Alamat builder huruf kecil.
3. `msgpack(nilai)`: string, bilangan bulat positif dengan bentuk terpendek, array, dan objek dengan urutan kunci apa adanya. Bilangan pecahan atau negatif ditolak.
4. `hashAksi(aksi, nonce, opsi)`: msgpack + nonce 8 byte + penanda vault + `00` dan 8 byte `expiresAfter` kalau ada.
5. `tandaTangani(aksi, nonce, kunci, jaringan, opsi)`: mengembalikan `{r, s, v}`, `v` 27 atau 28.

**Tes, berurutan:**

| Tes | Yang diperiksa |
|---|---|
| 1 `angka_ke_wire` | 1670.1, 0.0147, 100, 1500, `0.1 + 0.2` menjadi `"0.3"`, 0.00000012, dan 0 |
| 2 `menolak_pembulatan` | `0.123456789`, `1583.100000001`, `NaN`, dan angka tak terhingga |
| 3 `isi_aksi` | Isi dan urutan field, field kosong tidak ada, builder huruf kecil, serta dua pesanan sekaligus dengan `tif` lain dan builder berbiaya 0 |
| 4 `msgpack_angka` | 0, 4, 127, 128, 255, 256, 10107, 65536, 2^32, dan 1798318697353 = `cf000001a2b425ab89`. 1.5 ditolak |
| 5 `msgpack_susunan` | Boolean, `"0x01"` = `a430783031`, `[1, "a"]` = `9201a161`, `{b: 1, a: []}` = `82a16201a16190`, kepala string 31 dan 32 byte, dan kepala array berisi 16 = `dc0010` |
| 6 `hash_resmi` | `connectionId` resmi pesanan acuan |
| 7 `masa_berlaku` | `expiresAfter` 1677777616040 memberi `0x17f179bebcf617ad4c976b8195818bc574296e7a2207b03b37bf0870565e5b34` |
| 8 `tanda_tangan_mainnet_dan_testnet` | Aksi dummy SDK, nonce 0, di kedua jaringan |
| 9 `tanda_tangan_pesanan` | Beli aset 1, ukuran 100 di harga 100, GTC, nonce 0: mainnet tanpa cloid, testnet dengan cloid |
| 10 `atas_nama_vault` | Aksi dummy atas nama vault, mainnet |

Hash tes 6 dan tanda tangan tes 8 sampai 10 berasal dari `tests/signing_test.py` di SDK. Contoh resmi tidak memuat `expiresAfter` atau builder. Nilai tes 7 dihitung dengan program Python terpisah, yang juga menghasilkan hash resmi. Aset 4 di pesanan acuan adalah ETH di testnet, bukan di mainnet.

| Salah | Tertangkap tes |
|---|---|
| Nol di belakang tidak dibuang | 1, 3, 6, 7, 9 |
| Nol bilangan bulat ikut dibuang | 1, 3, 9 |
| Pembulatan diam-diam | 2 |
| `s` sebelum `p` | 3, 6, 7, 9 |
| `c: ''` ikut dikirim | 3, 6, 7, 9 |
| Alamat builder tidak dikecilkan | 3 |
| Bilangan di atas 127 selalu 8 byte | 4 |
| Teks dibaca sebagai hex | 5, 9 |
| Kunci diurutkan abjad | 5 sampai 10 |
| Nonce dikemas dengan msgpack | 6 sampai 10 |
| `expiresAfter` dilupakan, atau tanpa penanda `00` | 7 |
| Vault tanpa penanda `01` | 10 |
| `source` selalu "a" | 8, 9 |
| `chainId` 999 atau 998 | 8, 9, 10 |
| `v` 0 atau 1 | 8, 9, 10 |
| Angka tak terhingga negatif lolos | 2 |
| Hanya pesanan pertama dikirim, builder berbiaya 0 dibuang, atau `reduceOnly` diabaikan | 3 |
| `tif` ditulis tetap | 3, 9 |
| String 32 byte memakai kepala pendek | 5 |

Disengaja: objek berisi 16 kunci ke atas dan string 256 byte ke atas tidak diuji. Aksi tidak memerlukannya, dan pelajaran menyebut batas itu.

**Varian benar:** hash disusun dari string hex, nol dibuang dengan perulangan, objek diisi field demi field, dan `r`, `s`, `v` dipotong langsung dari string tanda tangan.

### Lab 2: `2-tahan-putus` (bagian 7 dan 8)

**Diberikan:** tipe `Fill`, `Pesan`, `Permintaan`, `JawabanKirim`, dan `StatusPesanan`. Antarmuka `Alat {sekarang, bukaSoket, tanyaInfo, nanti}`, `Soket {kirim, saatBuka, saatPesan, saatTutup}`, dan `Bursa {kirim, status}`. Jam, timer, dan jaringan disuntikkan supaya tes bisa memutus sambungan kapan saja. Kerangka `Klien` dengan ping tiap 50 detik sudah diberikan.

**Yang ditulis pelajar:**

1. `PembuatNonce.berikutnya()`: `max(jam, terakhir + 1)`.
2. `BukuFill.terima(fills)`: mengembalikan fill yang belum pernah diterima, dengan kunci `time`, `coin`, dan `tid`. `waktuTerakhir` mencatat waktu terbaru.
3. `Klien`:
   - Di setiap `saatBuka`, kirim langganan `userFills` dan `orderUpdates`.
   - Di `saatTutup`, sambung lagi lewat `nanti` dengan jeda 1, 2, 4 detik dan seterusnya, paling lama 30 detik.
   - Titik awal celah pertama adalah jam saat `mulai()`. Sesudah itu, catat saat putus, sebelum snapshot baru masuk. Isi dengan `userFillsByTime`, mulai tepat dari waktu itu. Ulangi kalau jawabannya 2.000 baris. Titik awal dihapus hanya setelah celah terisi. Kalau gagal, coba lagi sesudah 1 detik.
4. `kirimAman(bursa, permintaan)`: paling banyak tiga kiriman. Sesudah waktu habis atau `err`, tanya status lewat cloid. Kalau dikenal, kembalikan. Kalau tidak, kirim ulang permintaan yang sama persis. Sesudah tiga kali, lempar `Error`.

**Tes, berurutan:** 1 nonce selalu naik, 2 buku menyaring kembar, 3 kunci fill, 4 langganan dan pembaruan tanpa `isSnapshot`, 5 putus sebentar, 6 putus lama, 7 milidetik yang sama, 8 lebih dari 2.000, 9 isi celah gagal lalu putus lagi, juga putus lagi saat info API belum menjawab, 10 server mati 10 menit, 11 kirim sekali, 12 jawaban hilang, 13 pesanan hilang, 14 status terlambat, 15 menyerah.

Server tiruan mengirim snapshot 30 fill, pembaruan tanpa `isSnapshot`, serta pesan `pong` dan `subscriptionResponse`. Tes 10 membatasi 30 sambungan baru dalam 60 detik pertama, dan meminta klien pulih dalam 40 detik sesudah server hidup, lalu menyambung lagi dalam 10 detik pada putus berikutnya. Bursa tiruan menerima tiap nonce sekali. Teks galat nonce-nya buatan, karena teks aslinya belum diketahui. Tulis itu di tes.

| Salah | Tertangkap tes |
|---|---|
| Nonce dari jam saja, atau hanya `terakhir + 1` | 1 |
| Fill disaring dengan `oid`, atau `tid` saja | 3 |
| Tanpa penyaringan | 2, 5 sampai 10 |
| Hanya menerima `isSnapshot === false` | 4, 5 |
| Snapshot dibuang dan celah tidak diisi | 4 sampai 10 |
| Tidak berlangganan lagi | 5 |
| Mengandalkan snapshot saja | 6, 7, 8, 9 |
| Titik awal diambil sesudah snapshot | 6, 7, 8, 9 |
| `startTime` ditambah satu | 7, 8 |
| Hanya halaman pertama | 8 |
| Kegagalan mengisi celah dibiarkan, atau titik awal lama ditimpa | 9 |
| Sambung ulang tanpa jeda, atau jeda tanpa batas atas | 10 |
| Kirim ulang tanpa bertanya | 12, 14 |
| Kirim ulang dengan nonce baru | 14 |
| Hanya sekali mencoba | 13, 14, 15 |
| Mencoba terus | 15 |
| `waktuTerakhir` mundur karena fill lama | 2 |
| Titik awal tidak pernah dihapus | 5 |
| Jawaban info API lama menghapus titik awal sesudah sambungannya putus | 9 |
| Jeda tidak kembali ke awal sesudah tersambung | 10 |
| Jawaban `err` langsung dipercaya | 14 |

**Varian benar:** titik awal celah yang aman dengan gaya lain, jeda tetap 5 detik, dan penyaringan dengan array tanpa `Set`.

**Penyederhanaan yang disebut di pelajaran:** `BukuFill` menyimpan semua kunci selamanya, urutan fill antar-sumber tidak dijamin, dan sambungan yang menggantung tanpa `saatTutup` belum ditangani. Yang terakhir menjadi tugas Portofolio 2.

## Proyek: Portofolio 2, layanan integrasi Hyperliquid

Semua kode ditulis pelajar. Tidak ada kunci jawaban. Penulis pelajaran tidak boleh menambah potongan kode proyek, termasuk di `<details>`. Kode lab boleh dipakai ulang karena pelajar menulisnya sendiri.

**Yang dibuat:** repo publik `hl-gateway` di `C:\web3\hl-gateway`. Sebuah layanan HTTP kecil yang memantau satu akun di mainnet dan mengirim pesanan di testnet. Satu akun, satu proses, tanpa strategi.

**Alat:** Node 24 menjalankan TypeScript langsung dan sudah memiliki `fetch`, `WebSocket`, serta `node:test`. Pakai `tsc --noEmit` untuk memeriksa tipe, dengan `erasableSyntaxOnly`. Pustaka tambahan yang diperlukan hanya `viem`, `typescript`, dan `@types/node`. Tanpa yang terakhir, `tsc` menolak `node:http` dan `node:test`.

| Permintaan | Perilaku |
|---|---|
| `GET /health` | Keadaan sambungan, umur data terakhir, dan apakah celah sudah terisi. Bukan 200 kalau datanya basi |
| `GET /book/:coin` | Harga beli dan jual terbaik beserta umur datanya. Koin yang tidak dikenal dijawab 404 |
| `GET /fills?since=` | Fill akun yang dipantau, tanpa ganda dan tanpa celah |
| `POST /orders` | Menerima koin, sisi, harga, ukuran, dan cloid. Tanpa kunci agent: mode kering, yang mengembalikan aksi dan hash tanpa mengirim. Dengan kunci: kirim ke testnet |
| `DELETE /orders/:cloid` | Batalkan lewat cloid |

**Tahap kerja.** Tiap tahap ditutup dengan tes yang lulus dan satu commit:

1. Klien `info` dengan batas waktu, pemeriksaan bentuk jawaban, dan penghitung bobot.
2. Pemantau fill: websocket, pengisian celah, dan penyimpanan ke file. Sesudah proses dimatikan dan dinyalakan, tidak ada fill yang hilang.
3. Penyusun dan penanda tangan pesanan, dicocokkan dengan contoh resmi.
4. Layanan HTTP dengan mode kering.
5. Pengiriman testnet, diuji dengan bursa tiruan. Kiriman asli adalah pilihan.
6. README: gambar alur, cara menjalankan, keputusan, dan batasannya.

| Invariant | Isi | Jenis tes |
|---|---|---|
| P1 | Fill yang disimpan sama dengan `userFillsByTime` untuk rentang yang sama | Bandingkan dengan data asli |
| P2 | Nonce selalu naik, juga sesudah proses dinyalakan ulang | Unit dengan jam tiruan |
| P3 | Satu cloid menghasilkan paling banyak satu pesanan, walau jawabannya hilang | Unit dengan bursa tiruan |
| P4 | URL mainnet tidak pernah menerima aksi, apa pun pengaturannya | Unit |
| P5 | Kunci agent tidak pernah muncul di log, jawaban, atau pesan galat | Unit dengan kunci uji |
| P6 | Pesanan yang melanggar tick, lot, atau nilai minimum ditolak sebelum dikirim, dengan alasan | Unit |
| P7 | Sambungan yang menggantung tanpa pesan ditutup dan diganti | Unit dengan soket tiruan |
| P8 | Layanan hanya mendengarkan di `127.0.0.1`. `POST` dan `DELETE` memerlukan token | Unit |

**Kriteria lulus:**

- `tsc --noEmit` dan semua tes lulus di GitHub Actions, tanpa jaringan dan tanpa rahasia.
- Berjalan satu jam terhadap satu vault anak HLP yang aktif di mainnet, dengan lebih dari 100 fill, dengan minimal tiga pemutusan yang disengaja, satu di antaranya lebih dari dua menit. Hasil P1: 0 hilang dan 0 ganda. Perintah dan keluarannya ada di README.
- Hash mode kering cocok dengan contoh resmi SDK. Tanda tangan dicocokkan di unit test dengan kunci uji publik, karena mode kering tidak punya kunci.
- Riwayat git tidak pernah memuat kunci atau `.env`.
- Pilihan, kalau punya dana testnet: satu pesanan `Alo` jauh dari harga, statusnya dibaca lewat cloid, lalu dibatalkan.

Bukti ini cukup untuk syarat Tahap 3 "berjalan terhadap testnet atau data asli", juga tanpa dana testnet.

**Pertanyaan pemandu** (tidak dijawab di halaman):

- Apa yang harus disimpan supaya pengisian celah benar sesudah proses mati di tengah jalan?
- Bagaimana `/health` membedakan pasar yang sepi dari sambungan yang mati?
- Kalau `POST /orders` dipanggil dua kali dengan cloid yang sama, apa jawaban kedua?
- Berapa akun yang bisa dipantau sebelum batas IP atau websocket tercapai?

**Daftar review untuk Claude:** jalur kunci dari lingkungan ke penanda tangan. Tempat `status: "ok"` diperlakukan sebagai berhasil. Promise yang tidak di-`await`. `as` yang menutupi data tak terperiksa. Pesanan yang bisa terkirim dua kali. Tes yang tetap lulus walau perilakunya dirusak. Claude bertanya dan memberi petunjuk, tidak menulis kodenya.

## Visual

Dua komponen di `visual/`, diimpor tanpa props. Hitungan ada di fungsi murni terpisah, dan tabel "Angka rujukan" menjadi tesnya. Keduanya tidak memanggil jaringan.

### `PerjalananTandaTangan` (bagian 5)

**Pertanyaan:** mengapa satu byte yang berbeda membuat server melihat orang lain?

**Tampilan:** dua lajur bersebelahan, "Komputermu" dan "Server". Tiap lajur berisi langkah yang sama: JSON aksi, byte msgpack, hash, dan `Agent(source, connectionId)`. Lajur kiri berakhir di tanda tangan, lajur kanan di alamat yang dipulihkan. Langkah pertama yang berbeda diberi tanda "mulai berbeda di sini". Menyorot satu field JSON menyorot byte-nya, sesuai tabel msgpack. Di bawahnya jawaban server: diterima, atau `L1 error: User or API Wallet 0x… does not exist.` dengan alamat yang dipulihkan.

**Hitungan:** pakai `viem` di browser (`hashTypedData`, `recoverTypedDataAddress`, `privateKeyToAccount`) dengan kunci uji publik. Encoder msgpack untuk visual ditulis sendiri di folder visual, dan jangan ditampilkan, karena isinya jawaban Lab 1.

**Sakelar kesalahan:** tujuh kesalahan di tabel pertama "Angka rujukan", satu per satu. Untuk `source` dan `chainId`, hash-nya sama dan perbedaannya baru muncul sesudah langkah hash. Untuk vault, perbedaannya muncul di langkah hash.

**Tertutup sampai pelajar menebak:** mulai dari pesanan yang benar. Sebelum sakelar pertama (`s` sebelum `p`) dinyalakan, tanya jawaban server: "tanda tangan tidak sah" / **"alamat yang tidak kamu kenal tidak terdaftar"** / "pesanan diterima, karena isinya sama". Sakelar lain terbuka sesudah menjawab.

**Penyederhanaan:** server menghitung hash dari JSON yang sudah dirapikan. Bagaimana server asli merapikan `"1670.10"` tidak didokumentasikan. Tidak ada yang dikirim.

### `PutusDanPulih` (bagian 8)

**Pertanyaan:** fill mana yang hilang atau terhitung dua kali saat sambungan putus?

**Tampilan:** garis waktu mendatar dengan tiga lajur: fill di server, yang diterima lewat websocket, dan yang diambil lewat `userFillsByTime`. Bagian putus diarsir. Pilihan lama putus: 10, 30, 90, 600, dan 2.500 detik. Di bawahnya empat angka: terlewat, hilang, ganda, dan halaman REST. Untuk 600 dan 2.500 detik, kelompokkan fill menjadi blok dengan jumlah tertulis, jangan menggambar satu titik per fill.

**Sakelar:** "Isi celah lewat REST", "Saring yang kembar", dan "Minta halaman berikutnya". Hitung hasilnya dengan himpunan fill sungguhan di fungsi murni, bukan dengan menyalin rumus. Dengan ketiganya menyala, hilang dan ganda selalu 0. Tanpa pengisian celah, ganda = `max(0, 30 - D)`, karena hanya snapshot yang tumpang tindih.

**Tertutup sampai pelajar menebak:** pilih putus 90 detik, pengisian celah mati. Tanya berapa fill yang hilang: 0 / 30 / **60** / 90. 0 percaya pada kalimat docs. 30 menukar yang diterima dengan yang hilang. 90 lupa bahwa snapshot membawa 30.

**Penyederhanaan:** laju fill tetap satu per detik, tidak ada dua fill di milidetik yang sama, sambungan pulih seketika, dan pengisian celah tidak pernah gagal. Lab 2 menguji tiga yang terakhir. Snapshot 30 fill adalah hasil pengamatan, bukan janji docs.

**Untuk kedua visual:** bisa dipakai dengan keyboard, perubahan diumumkan lewat `aria-live`, dan warna tidak menjadi satu-satunya tanda.

## Wawancara

| Pertanyaan | Poin jawaban |
|---|---|
| Tanda tangan pesananmu ditolak dengan alamat asing. Bagaimana kamu mencari penyebabnya? | Server memulihkan alamat dari hash yang dihitung ulang. Bandingkan msgpack, hash, lalu domain dengan SDK. Pemulihan lokal yang benar bukan bukti. Pastikan skemanya tepat: L1 atau aksi pengguna |
| Bagaimana kamu menjamin tidak ada fill yang hilang atau ganda? | Kunci `(time, coin, tid)`. Titik awal celah dicatat sebelum snapshot. REST inklusif dan berhalaman. Titik awal dihapus hanya sesudah berhasil. Cocokkan berkala dengan REST |
| Pesanan kehabisan waktu. Apa yang kamu lakukan? | Waktu habis berarti belum tahu. Tanya lewat cloid. Kirim ulang dengan nonce yang sama. `expiresAfter` membatasi lamanya ketidakpastian |
| Mengapa nonce Hyperliquid berbeda dari Ethereum? | Ethereum menuntut urutan tanpa lompatan, jadi satu transaksi macet menahan yang lain. Hyperliquid menyimpan 100 tertinggi, sehingga pesanan bisa dikirim bersamaan dan tiba tidak berurutan |
| Bagaimana aplikasi mendapat penghasilan dari builder code? | Biaya per fill, diatur per pesanan. Pengguna menyetujui batasnya dengan kunci akun. Batas perp 0,1%. Builder perlu 100 USDC |

## Mesin

Tidak ada fungsi mesin baru yang diperlukan.

## Status

**Diputuskan lead (2026-12-27):** brief dan kedua lab diterima. Pesanan testnet tetap pilihan. Bukti Portofolio 2 dari data mainnet baca-saja cukup untuk syarat Tahap 3.

**Sudah dijalankan (2026-12-27):** semua varian kedua lab di mesin lab TypeScript, contoh Python bagian 2 ke mainnet, potongan TypeScript bagian 3 dan 4 di mesin lab, dan alamat di tabel kesalahan. Semua uji jaringan hanya membaca.

**Belum dijalankan:** contoh SDK Python bagian 11, dan pengiriman pesanan apa pun.

**Belum pasti:**

- Teks galat asli untuk nonce yang dipakai ulang, dan apakah server menolak cloid yang sama dua kali. Jangan menulis keduanya sebagai fakta.
- Apakah agent bisa memindahkan dana ke vault atau subakun. SDK menandatangani aksi itu dengan skema L1. Jangan menyebutnya di tabel hak agent.
- Apakah ukuran snapshot 30 fill tetap. Klien tidak boleh bergantung padanya.
- `orderUpdates` tidak mengirim apa pun untuk vault yang diuji selama 12 sampai 30 detik, padahal untuk akun biasa berjalan. Penyebabnya belum diketahui.
