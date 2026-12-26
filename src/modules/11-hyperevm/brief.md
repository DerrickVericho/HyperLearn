# Brief: 11-hyperevm

Modul pertama Tahap 3 (`tahap: 3`). Pelajar sudah paham gas, storage, Foundry, keamanan, dan DeFi umum, tetapi selama ini semua kontraknya hidup di EVM tiruan atau anvil. Di sini ia belajar jaringan tujuannya: blok mana yang menampung transaksinya, berapa biayanya, apa yang berbeda dari Ethereum, dan bagaimana menulis skrip deploy yang tetap benar kalau berhenti di tengah.

`HL/` = https://hyperliquid.gitbook.io/hyperliquid-docs/

## Tujuan

Setelah modul ini, pelajar bisa:

1. Menyebut blok mana yang menampung sebuah transaksi dan kapan, dari gas limit, detik kirim, dan flag akunnya.
2. Menghitung gas deploy dari ukuran kode, lalu membandingkannya dengan resi asli.
3. Membedakan gas terpakai dan gas limit, dan menjelaskan mengapa gas limit yang menentukan muat atau tidak.
4. Menghitung base fee blok berikutnya, dan menyebut ke mana fee pergi.
5. Menyebut perbedaan HyperEVM dari Ethereum yang bisa merusak kontrak atau skrip.
6. Memecah pekerjaan besar menjadi beberapa transaksi yang bisa dilanjutkan kapan saja.
7. Menulis `forge script` yang aman dijalankan ulang, dengan kunci terenkripsi.

**Hasil nyatanya:** dua lab browser yang hijau, dan proyek `clubpoints` yang meluncurkan kontrak berisi 300 anggota ke anvil dengan batas 3 juta gas per blok, lalu dijalankan ulang tanpa mengirim apa pun.

| Di luar cakupan | Tempatnya |
|---|---|
| Precompile, konversi desimal harga, CoreWriter, transfer Core dan EVM | Modul 12 dan 13. Cukup sebut keberadaannya |
| Cara kerja signing aksi HyperCore | Modul 14. Di sini SDK dipakai sebagai alat jadi |
| Peta HyperCore dan HyperEVM, cara menemukan blok besar | Modul 1. Ingatkan satu kalimat saja |
| Biaya SLOAD dan SSTORE | Modul 7. Ingatkan satu kalimat saja. Batas kode 24.576 belum pernah dibahas, jadi dijelaskan di sini |
| Pemasangan Foundry, `foundry.toml`, fork, CI | Modul 8 |
| Saran trading atau investasi | Tidak pernah |

## Keputusan rancangan

| Keputusan | Alasan |
|---|---|
| Dua lab browser, lalu satu proyek Foundry | Lab 1 melatih menghitung sebelum mengirim. Lab 2 melatih memecah pekerjaan di dalam kontrak. Proyek melatih memecah di skrip. Ketiganya tidak bisa selesai dengan menyalin perintah |
| Latihan deploy utama di anvil, bukan testnet | Faucet testnet resmi masih mensyaratkan alamat yang pernah deposit di mainnet |
| Anvil dijalankan dengan `--gas-limit 3000000` | Menirukan blok kecil. Skrip awal gagal di sana, dan pelajar melihat sebabnya |
| Skrip memakai CREATE2 | Alamatnya bisa dihitung sebelum deploy, jadi skrip tahu apakah langkah pertama sudah selesai |
| Dua visual: mempool dan biaya deploy | Base fee cukup dengan tabel dan skrip Python |
| Tidak memakai Penjelajah untuk `block.number` dan kawan-kawan | Mesin browser memakai kepala blok tetap (nomor 1, gas limit 30 juta, base fee 0), jadi hasilnya menyesatkan |
| Bagian testnet opsional dan ditandai belum terbukti | Tidak ada transaksi yang dikirim ke testnet selama riset |

## Fakta

Fakta "Diuji" berasal dari RPC publik (hanya membaca) atau anvil lokal. Kalau docs dan chain berbeda, keduanya ditulis.

### Jaringan dan aturan dasar

| Fakta | Sumber | Dicek |
|---|---|---|
| Mainnet chain ID 999, RPC `https://rpc.hyperliquid.xyz/evm`. Testnet 998, RPC `https://rpc.hyperliquid-testnet.xyz/evm`. RPC resmi tidak punya websocket. `eth_chainId` cocok (0x3e7 dan 0x3e6) | HL/for-developers/hyperevm | 2026-12-27 |
| Aturan EVM-nya Cancun tanpa blob, dan EIP-1559 menyala. HYPE memakai 18 desimal | HL/for-developers/hyperevm | 2026-12-27 |
| `PUSH0`, `TLOAD`, `MCOPY`, dan `BLOBHASH` (hasil 0) berjalan. `CLZ` dari Osaka ditolak dengan `EVM error: NotActivated` | Diuji: `eth_call` di RPC mainnet dan testnet | 2026-12-27 |
| Lewat `eth_call`: `PREVRANDAO` 0, `COINBASE` 0, `GASLIMIT` 30.000.000, `BLOBBASEFEE` 1, `NUMBER` blok terbaru, `BLOCKHASH` blok sebelumnya tidak nol. Nilai di dalam transaksi asli belum diukur | Diuji: `eth_call` di RPC mainnet dan testnet | 2026-12-27 |
| Kepala blok: `miner` alamat nol, `mixHash` sama di semua blok sampel, `blobGasUsed` 0, `stateRoot` nol semua | Diuji: RPC mainnet blok 54956839-54957168 | 2026-12-27 |
| Setiap transaksi L1 final begitu bloknya committed. Docs menulis finality satu blok | HL/about-hyperliquid | 2026-12-25 |
| Tag `finalized` dan `safe` mengembalikan blok. `pending` mengembalikan null | Diuji: RPC mainnet dan testnet | 2026-12-27 |
| Urutan kerjanya: blok L1, lalu blok EVM, lalu transfer EVM ke Core, lalu aksi CoreWriter | HL/for-developers/hyperevm/interaction-timings | 2026-12-27 |
| Transaksi lewat server RPC dulu sebelum masuk L1, sehingga bertambah beberapa ratus milidetik | HL/for-developers/hyperevm | 2026-12-27 |
| Galat RPC berkode 10055 berarti ditolak di batas HyperCore dan HyperEVM: nonce, saldo kurang, transaksi ganda, atau pengganti yang terlalu murah | HL/for-developers/hyperevm | 2026-12-27 |

### Dua jenis blok

| Fakta | Sumber | Dicek |
|---|---|---|
| Blok kecil 3.000.000 gas tiap 1 detik, blok besar 30.000.000 gas tiap 1 menit. Satu urutan nomor blok. Docs menyebut angka ini konfigurasi awal yang akan naik | HL/for-developers/hyperevm/dual-block-architecture | 2026-12-27 |
| Dua mempool terpisah, satu per jenis blok. Keduanya bagian dari state L1 | HL/for-developers/hyperevm/dual-block-architecture | 2026-12-27 |
| Mempool hanya menerima 8 nonce berikutnya per alamat. Transaksi berumur lebih dari 1 hari dibuang | HL/for-developers/hyperevm/dual-block-architecture | 2026-12-27 |
| Blok besar dipilih dengan aksi HyperCore `{"type":"evmUserModify","usingBigBlocks":true}`. Flag-nya melekat di akun, mengarahkan transaksi akun itu ke blok besar, dan harus dimatikan lagi untuk kembali ke blok kecil | HL/for-developers/hyperevm/dual-block-architecture | 2026-12-27 |
| Pengirim aksi itu harus sudah menjadi pengguna HyperCore. Alamat biasa menjadi pengguna setelah menerima aset Core, misalnya USDC | HL/for-developers/hyperevm/dual-block-architecture | 2026-12-27 |
| Akun HyperCore baru dikenai biaya 1 token quote saat menerima transfer pertama | HL/for-developers/api/activation-gas-fee | 2026-12-27 |
| Di mainnet, 325 dari 330 blok berurutan memakai batas 3 juta dan 5 memakai 30 juta. Di testnet 187 dan 3 dari 190. Jarak antarblok kecil selalu 1 detik | Diuji: RPC mainnet blok 54956839-54957168, testnet blok 73304279-73304468 | 2026-12-27 |
| Blok besar datang tepat di detik :00, sesudah blok kecil detik itu, dengan timestamp yang sama. Jarak antarblok besar 60 detik dan 61 nomor, di 150 blok besar berurutan per jaringan | Diuji: RPC mainnet blok 54947781-54956870, testnet blok 73295206-73304295 | 2026-12-27 |
| Gas limit tepat 3.000.000 diterima di blok kecil | Diuji: RPC testnet blok 73304279-73304468 | 2026-12-27 |
| `eth_usingBigBlocks(alamat)` memberi tahu apakah flag menyala | HL/for-developers/hyperevm/json-rpc | 2026-12-27 |

### Harga gas

| Fakta | Sumber | Dicek |
|---|---|---|
| Base fee dibakar: dikurangi dari total HYPE di EVM. Priority fee juga dibakar, dengan dikirim ke saldo EVM alamat nol, karena konsensusnya HyperBFT | HL/for-developers/hyperevm | 2026-12-27 |
| Saldo alamat nol 332.939,64 HYPE di mainnet. Bisa memuat kiriman yang salah alamat, jadi bukan ukuran fee yang dibakar | Diuji: `eth_getBalance` di RPC mainnet | 2026-12-27 |
| Target tiap blok adalah setengah batasnya. Base fee berubah paling banyak seperdelapan per blok | https://eips.ethereum.org/EIPS/eip-1559 | 2026-12-27 |
| Rumus EIP-1559 dengan lantai 0,1 gwei cocok di semua pasangan blok kecil (324 mainnet, 186 testnet) dan blok besar (149 per jaringan). Lantai itu hasil pengamatan. Docs yang dibaca tidak menyebutnya | Diuji: RPC mainnet dan testnet, blok yang sama dengan sampel dua jenis blok | 2026-12-27 |
| `eth_gasPrice` memberi base fee blok kecil berikutnya. `eth_maxPriorityFeePerGas` selalu nol | HL/for-developers/hyperevm/json-rpc | 2026-12-27 |
| Halaman dual-block menyebut method `bigBlockGasPrice`, dan RPC menolaknya (-32601). Yang berjalan `eth_bigBlockGasPrice`, sama dengan nama di halaman JSON-RPC | HL/for-developers/hyperevm/json-rpc, diuji di RPC mainnet dan testnet | 2026-12-27 |
| Ramalan `eth_feeHistory` mengabaikan lantai: hasilnya di bawah 0,1 gwei | Diuji: RPC mainnet (0x581e6d5) dan testnet (0x5799dc5) | 2026-12-27 |
| Di dalam satu blok, transaksi berurutan dari priority fee tertinggi (311 dari 311 pasangan mainnet, 411 dari 411 testnet) | Diuji: RPC mainnet dan testnet, blok yang sama dengan sampel dua jenis blok | 2026-12-27 |

### RPC resmi

| Fakta | Sumber | Dicek |
|---|---|---|
| Paling banyak 100 permintaan EVM per menit. Halaman JSON-RPC menulis batasnya sama dengan API server (1.200 bobot per menit), jadi kedua halaman berbeda. Pegang yang lebih ketat | HL/for-developers/api/rate-limits-and-user-limits, HL/for-developers/hyperevm/json-rpc | 2026-12-27 |
| Satu batch JSON-RPC paling banyak 20 panggilan. Lebih dari itu dijawab satu objek galat (-32010), bukan daftar. Docs yang dibaca tidak menyebutnya | Diuji: RPC mainnet dengan 20, 21, dan 62 panggilan | 2026-12-27 |
| Docs: `eth_getLogs` paling banyak 4 topik dan rentang 50 blok | HL/for-developers/hyperevm/json-rpc | 2026-12-27 |
| RPC: rentang 61 blok diterima, 1.101 blok ditolak dengan `query exceeds max block range 1000`. Skrip tetap memakai 50, karena itu yang dijanjikan | Diuji: RPC mainnet dan testnet | 2026-12-27 |
| Method yang membaca state hanya mendukung blok terbaru. Tidak ada state lama | HL/for-developers/hyperevm/json-rpc | 2026-12-27 |
| Nomor blok lama diabaikan tanpa galat: `eth_call` di blok terbaru dikurangi 1.000 menjawab dengan `NUMBER` blok terbaru | Diuji: RPC mainnet dan testnet | 2026-12-27 |
| State lama disediakan arsip pihak lain: Nanoreth, OnFinality, Quicknode | HL/builder-tools/hyperevm-tools | 2026-12-27 |
| Transaksi sistem tidak muncul di blok biasa. Diambil dengan `eth_getSystemTxsByBlockNumber` atau `eth_getSystemTxsByBlockHash` | HL/for-developers/hyperevm/json-rpc | 2026-12-27 |
| Contoh transaksi sistem: `transfer` ERC-20, gas price 0, gas 200.000, tanda tangan r dan s bernilai 0 | Diuji: RPC mainnet blok 54957655 | 2026-12-27 |

### Gas deploy dan ukuran

| Fakta | Sumber | Dicek |
|---|---|---|
| Calldata 16 gas per byte bukan nol, 4 gas per byte nol | https://eips.ethereum.org/EIPS/eip-2028 | 2026-12-27 |
| Initcode paling besar 49.152 byte, dan dikenai 2 gas per kata 32 byte | https://eips.ethereum.org/EIPS/eip-3860 | 2026-12-27 |
| Kode yang disimpan paling besar 24.576 byte | https://eips.ethereum.org/EIPS/eip-170 | 2026-12-27 |
| Rumus gas deploy di bagian "Angka rujukan" cocok dengan resi asli dan resi anvil. Selisihnya hanya eksekusi constructor | Diuji: RPC mainnet tx 0x1bf53cd8d73290a37b6603507581dc5639f55bf746af3cca6002451f8dace020, dan resi anvil | 2026-12-27 |
| Runtime 24.577 byte ditolak `CreateContractSizeLimit`, initcode 49.153 byte ditolak `max initcode size exceeded`. Blok besar tidak menaikkan kedua batas ini | Diuji: `eth_estimateGas` di RPC mainnet dan testnet | 2026-12-27 |
| Dari 150 blok besar mainnet, 43 memakai lebih dari 3 juta gas, dan 25 deploy langsung ada di sana | Diuji: RPC mainnet blok 54947781-54956870 | 2026-12-27 |

### Foundry dan dompet

| Fakta | Sumber | Dicek |
|---|---|---|
| Foundry menasihati agar private key tidak ditaruh di `.env` | https://github.com/foundry-rs/book/blob/master/src/pages/guides/encrypted-env.mdx | 2026-12-27 |
| `cast wallet new <nama>` membuat keystore terenkripsi di `~/.foundry/keystores` tanpa menampilkan kunci. `--account <nama>` memakainya dan menanyakan password | Diuji: Foundry 1.11.0 | 2026-12-27 |
| `forge script` menjalankan skrip lokal, menyimulasikan tiap transaksi, lalu mengirim kalau ada `--broadcast` | Diuji: Foundry 1.11.0 ke anvil lokal | 2026-12-27 |
| Gas limit yang dikirim = perkiraan x 130%. Diubah dengan `--gas-estimate-multiplier` | Diuji: Foundry 1.11.0 ke anvil lokal | 2026-12-27 |
| Di skrip, tiap `call` dan `create` dibatasi gas limit blok milik jaringan tujuan. Skrip yang tidak muat gagal di simulasi, sebelum mengirim apa pun | Diuji: Foundry 1.11.0 ke anvil `--gas-limit 3000000` dan simulasi tanpa kirim ke RPC testnet | 2026-12-27 |
| Beberapa transaksi dari satu skrip tidak atomik. `--slow` menunggu tiap transaksi masuk blok sebelum mengirim yang berikutnya | Diuji: Foundry 1.11.0 ke anvil lokal | 2026-12-27 |
| Setelah broadcast gagal, jalan berikutnya ditolak sampai memakai `--resume` (kirim ulang transaksi yang sama) atau `--start-fresh` (hitung ulang dari keadaan sekarang) | Diuji: Foundry 1.11.0 ke anvil lokal | 2026-12-27 |
| Simulasi ke chain 998 menampilkan peringatan bahwa EIP-3855 (`PUSH0`) tidak didukung. Itu keliru, karena `PUSH0` berjalan di sana | Diuji: Foundry 1.11.0 dan `eth_call` di RPC testnet | 2026-12-27 |
| `new X{salt: s}()` di skrip dikirim lewat pabrik CREATE2 `0x4e59b44847b379578588920cA78FbF26c0B4956C`. Pabrik itu ada di mainnet dan testnet. Akibatnya `msg.sender` di constructor adalah pabrik | Diuji: Foundry 1.11.0, `eth_getCode` di RPC mainnet dan testnet | 2026-12-27 |
| Sourcify mendukung chain 999 dan 998 | https://sourcify.dev/server/chains | 2026-12-27 |
| Etherscan mencantumkan chain 999 hanya untuk paket berbayar | https://docs.etherscan.io/supported-chains | 2026-12-27 |

### Testnet

| Fakta | Sumber | Dicek |
|---|---|---|
| Faucet resmi masih mensyaratkan alamat yang sama pernah deposit di mainnet. Isinya 1.000 USDC tiruan | HL/onboarding/testnet-faucet | 2026-12-27 |
| Faucet HYPE testnet pihak lain: Chainstack dan Quicknode. Syaratnya bisa berubah, dan halaman Quicknode tidak konsisten soal saldo mainnet | HL/builder-tools/hyperevm-tools, https://faucet.quicknode.com/hyperliquid | 2026-12-27 |
| Python SDK punya `exchange.use_big_blocks(True)` dan `(False)`, dengan contoh yang memakai URL testnet | https://github.com/hyperliquid-dex/hyperliquid-python-sdk/blob/master/examples/basic_evm_use_big_blocks.py | 2026-12-27 |
| Contoh SDK menerima `keystore_path` di `config.json` dan menanyakan password. Kalau `secret_key` juga terisi, `secret_key` yang dipakai. Akun tanpa saldo Core ditolak | https://github.com/hyperliquid-dex/hyperliquid-python-sdk/blob/master/examples/example_utils.py | 2026-12-27 |

## Urutan pelajaran

Target sekitar 2.000 kata di luar kuis, proyek, dan wawancara.

| # | Bagian | Gagasan utama |
|---|---|---|
| 1 | Satu rantai, dua irama | Mulai dari skrip Python yang mencetak 62 blok. Pelajar melihat satu atau dua baris BESAR di detik :00. Alasannya: pengguna ingin cepat, pembuat kontrak ingin muat |
| 2 | Dua antrean, satu tombol per akun | Mempool terpisah. Flag milik akun, bukan milik transaksi. Visual `DuaMempool`. Akibat lupa mematikannya: transfer kecil ikut menunggu sampai satu menit |
| 3 | Muat atau tidak | Yang dibandingkan dengan batas blok adalah gas limit, bukan gas terpakai. Rumus gas deploy, resi asli, visual `BiayaDeploy` |
| | **Lab 1** | Menghitung sebelum mengirim |
| 4 | Berapa bayarnya | Base fee bergerak menurut isi blok, dengan lantai. Dua fee sama-sama dibakar |
| 5 | Yang berbeda dari Ethereum | Tabel perbedaan beserta akibatnya bagi kode |
| 6 | RPC yang diam-diam menjawab lain | Blok lama diabaikan tanpa galat. Batas permintaan, batch, dan log |
| 7 | Pekerjaan yang tidak muat di satu blok | Simpan kemajuan di storage, berhenti sebelum gas habis, bisa dilanjutkan siapa pun |
| | **Lab 2** | Memindahkan anggota bertahap |
| 8 | Skrip deploy yang boleh gagal di tengah | Proyek `clubpoints`: keystore, simulasi, `--slow`, CREATE2, jalan ulang |
| 9 | Opsional: testnet dan verifikasi | Dompet baru khusus, faucet, blok besar lewat SDK, Sourcify |
| 10 | Wawancara | |

### Istilah yang dijelaskan saat pertama muncul

| Istilah | Penjelasan | Bagian |
|---|---|---|
| Mempool | Antrean transaksi yang belum masuk blok | 2 |
| Flag akun | Setelan ya atau tidak yang tersimpan di akun HyperCore | 2 |
| Nonce | Nomor urut transaksi per alamat. Yang bernomor 5 menunggu nomor 4 | 2 |
| Gas limit | Gas paling banyak yang boleh dipakai. Ditulis pengirim, dan memesan tempat di blok | 3 |
| Initcode | Kode yang dikirim saat deploy: constructor, kode yang akan disimpan, dan argumen. Dijalankan sekali | 3 |
| Runtime | Kode yang disimpan di alamat kontrak | 3 |
| Base fee, priority fee | Harga wajib per gas dari protokol, dan tambahan untuk didahulukan | 4 |
| Finality | Titik ketika blok tidak bisa dibatalkan lagi | 5 |
| Transaksi sistem | Transaksi yang dibuat protokol, tanpa tanda tangan pengguna | 6 |
| `gasleft()` | Gas yang tersisa saat baris itu dijalankan | 7 |
| Keystore | File berisi kunci yang dienkripsi dengan password | 8 |
| Broadcast | Mengirim transaksi sungguhan ke jaringan | 8 |
| CREATE2 | Cara deploy yang alamatnya dihitung dari pembuat, salt, dan initcode, bukan dari nonce | 8 |
| Atomik | Berhasil semua atau batal semua | 8 |
| Verifikasi | Membuktikan source cocok dengan bytecode di chain | 9 |

### Isi per bagian

**Bagian 1.** Skrip ini hanya memakai pustaka bawaan Python, hanya membaca, dan sudah dijalankan. Taruh di `contoh/lihat_blok.py`. Satu kali jalan memakai 63 panggilan, jadi minta pelajar memberi jeda semenit antarpercobaan.

```python
import json
import urllib.request

RPC = "https://rpc.hyperliquid.xyz/evm"  # hanya membaca


def rpc(calls):
    body = json.dumps(
        [{"jsonrpc": "2.0", "id": i, "method": m, "params": p} for i, (m, p) in enumerate(calls)]
    ).encode()
    headers = {"content-type": "application/json", "user-agent": "latihan"}
    with urllib.request.urlopen(urllib.request.Request(RPC, body, headers), timeout=30) as r:
        answer = json.load(r)
    if isinstance(answer, dict):  # seluruh kiriman ditolak, misalnya karena batas permintaan
        raise SystemExit(answer["error"])
    return [x["result"] for x in sorted(answer, key=lambda x: x["id"])]


latest = int(rpc([("eth_blockNumber", [])])[0], 16)
# 62 blok berurutan selalu memuat minimal satu blok besar
calls = [("eth_getBlockByNumber", [hex(n), False]) for n in range(latest - 61, latest + 1)]
blocks = [b for i in range(0, len(calls), 20) for b in rpc(calls[i : i + 20])]  # RPC menolak lebih dari 20 per kiriman
for b in blocks:
    number, second, limit, used, fee = (
        int(b[k], 16) for k in ("number", "timestamp", "gasLimit", "gasUsed", "baseFeePerGas")
    )
    kind = "BESAR" if limit == 30_000_000 else "kecil"
    print(f"{number}  :{second % 60:02d}  {kind}  {used:>10,} gas  {fee / 1e9:.4f} gwei")
```

Potongan keluaran asli, 2026-12-27:

```
54958942  :59  kecil     295,788 gas  0.1000 gwei
54958943  :00  kecil     895,866 gas  0.1000 gwei
54958944  :00  BESAR     522,130 gas  0.1000 gwei
54958945  :01  kecil     979,488 gas  0.1000 gwei
```

Tunjukkan bahwa blok BESAR ini hanya memakai 522.130 gas. Jenis blok dikenali dari `gasLimit`, bukan dari gas terpakai.

**Bagian 2.** Urutan memakai blok besar: nyalakan flag, tunggu aksinya diterima, kirim deploy, matikan flag. Batas 8 nonce berarti skrip tidak bisa melempar 50 transaksi sekaligus dari satu alamat.

**Bagian 3.** Tiga hal yang sering tertukar:

| Hal | Contoh deploy asli | Dipakai untuk |
|---|---|---|
| Gas terpakai | 5.158.902 | Menghitung biaya |
| Gas limit | 5.201.013 | Menentukan muat atau tidak |
| Batas blok | 30.000.000 | Total gas satu blok |

Kesimpulan yang harus muncul: kontrak yang memakai 2,64 juta gas tetap tidak masuk blok kecil lewat `forge script` bawaan, karena gas limit-nya 3,43 juta. Pilihannya: kecilkan pengali, kecilkan kontrak, atau pakai blok besar. Pengali yang terlalu tipis bisa membuat transaksi kehabisan gas, dan gasnya tetap dibayar.

**Bagian 4.** Pakai tabel base fee di "Angka rujukan". Tekankan bahwa blok kecil rata-rata terisi 14,56% di sampel mainnet, jadi harganya hampir selalu di lantai. Kedua mempool punya harga sendiri menurut docs, tetapi harga blok besar di atas lantai belum pernah terlihat.

**Bagian 5.** Tabel untuk pelajaran:

| Hal | Di HyperEVM | Akibat bagi kode |
|---|---|---|
| Versi EVM | Cancun | `evm_version = "cancun"`. Bawaan Foundry `osaka` bisa menghasilkan opcode yang ditolak |
| Blob | Tidak ada | Jangan memakai transaksi blob |
| `block.prevrandao` | 0 lewat `eth_call`, `mixHash` tetap | Bukan sumber acak. Semua orang tahu nilainya |
| `block.coinbase` | Alamat nol | Mengirim tip ke sana sama dengan membuang HYPE |
| `block.number` | Naik 61 per menit, dan dua blok bisa punya timestamp sama | Pakai `block.timestamp` untuk durasi |
| `block.timestamp` | Bisa sama di dua blok berurutan | Jangan menganggap waktu selalu naik antarblok. Selisih nol tidak boleh menjadi pembagi |
| `block.gaslimit` | 3 juta atau 30 juta. `eth_call` memberi 30 juta | Panggilan yang lolos di `eth_call` belum tentu muat di blok kecil |
| Finality | Begitu committed, final (modul 1). Jangan menulis jumlah blok atau milidetik, karena docs tidak seragam | Skrip tidak perlu menunggu beberapa konfirmasi tambahan |
| Fee | Keduanya dibakar | Tidak ada validator yang menerima tip lewat `coinbase` |

**Bagian 6.** Perangkap utamanya: `cast call --block <lama>` menjawab dengan nilai sekarang, tanpa galat. Grafik saldo masa lalu yang dibuat begitu berisi garis datar yang salah. Jalan keluarnya: simpan event sendiri, atau pakai arsip.

**Bagian 7.** Pola tiga langkah: baca kemajuan dari storage, kerjakan selama gas cukup, simpan kemajuan. Hubungkan dengan modul 9: loop tanpa batas atas daftar yang bisa tumbuh adalah pintu macet permanen.

**Bagian 8.** Lihat "Proyek `clubpoints`".

**Bagian 9.** Tulis di awal bahwa langkah ini belum dibuktikan dan boleh dilewati. Isinya:

1. Dompet baru yang hanya untuk testnet: `cast wallet new hyperevm-testnet`. Jangan memakai dompet yang pernah menyimpan dana.
2. HYPE testnet dari faucet pihak lain. Kalau faucet meminta private key atau seed phrase, tutup halamannya.
3. Kontrak kecil cukup lewat blok kecil. Perintahnya sama dengan anvil, dengan `--rpc-url hyperevm_testnet`.
4. Blok besar memerlukan akun HyperCore testnet. SDK: `exchange.use_big_blocks(True)`, dengan `keystore_path` terisi dan `secret_key` kosong. Matikan lagi sesudahnya, lalu periksa dengan `cast rpc eth_usingBigBlocks <alamat> --rpc-url hyperevm_testnet`.
5. Verifikasi: `forge verify-contract <alamat> src/ClubPoints.sol:ClubPoints --verifier sourcify --chain 998 --watch`.

Mengapa kunci tidak boleh di `.env`: isinya teks biasa, mudah ikut ter-commit, dan tetap ada di riwayat Git setelah dihapus. Bot memindai repo publik terus-menerus. Keystore yang bocor masih dilindungi password. URL RPC yang memuat API key juga rahasia, dan Foundry menyimpan URL itu di `cache/`. Jadi `cache/` masuk `.gitignore`.

### Kuis

| # | Bagian | Pertanyaan | Benar | Salah dan alasannya |
|---|---|---|---|---|
| 1 | 2 | Kamu deploy lewat blok besar lalu lupa mematikan flag. Di detik 10 kamu mengirim transfer 21.000 gas. Kapan masuk? | Di blok besar detik 60 | "Detik 11, karena gasnya kecil": yang memilih antrean adalah flag akun. "Ditolak": blok besar menerima transaksi kecil |
| 2 | 3 | Deploy memakai 2,64 juta gas. `forge script` bawaan ke blok kecil: berhasil? | Tidak, karena gas limit-nya 3,43 juta | "Ya, 2,64 di bawah 3": blok melihat gas limit. "Tidak, kodenya melewati 24.576": kodenya hanya 12.000 byte |
| 3 | 3 | Runtime kontrakmu 26.000 byte. Apa yang membantu? | Memecah kontraknya | "Blok besar": batas ukuran sama di semua blok. "Menaikkan gas limit": yang dilanggar ukuran, bukan gas |
| 4 | 4 | Base fee 0,1 gwei dan blok berikutnya kosong. Berapa base fee sesudahnya? | Tetap 0,1 gwei | "0,0875 gwei": rumusnya memberi itu, tetapi ada lantai yang teramati. "0": base fee tidak pernah turun ke nol dalam sampel |
| 5 | 5 | Undian memilih pemenang dari `block.prevrandao`. Apa masalahnya di HyperEVM? | Nilainya tetap, jadi pemenang bisa dihitung sebelum ikut | "Validator bisa menggesernya sedikit": itu risiko di Ethereum, di sini lebih parah. "Opcode-nya ditolak": opcode-nya berjalan |
| 6 | 6 | `cast call` ke blok seminggu lalu lewat RPC resmi menjawab 500. Artinya? | Nilainya sekarang 500 | "Seminggu lalu 500": nomor blok lama diabaikan. "RPC punya arsip": tidak, dan tidak ada galat yang memberi tahu |
| 7 | 8 | Skrip berhenti setelah 2 dari 6 transaksi. Bagaimana keadaan kontraknya? | Dua transaksi pertama tetap berlaku | "Semua dibatalkan": yang atomik satu transaksi, bukan satu skrip. "Harus deploy ulang": skrip yang membaca keadaan bisa melanjutkan |

## Angka rujukan

### Resi deploy asli

Tx `0x1bf53cd8d73290a37b6603507581dc5639f55bf746af3cca6002451f8dace020`, blok besar 54949062, kontrak `0x8aae8f731022856b582347bdb02591c5eb628128`. Initcode 23.745 byte (2.009 nol, 21.736 bukan nol), runtime 23.715 byte.

```
gas deploy = 21.000 + 32.000
           + 4 x byte nol + 16 x byte bukan nol
           + 2 x ceil(panjang initcode / 32)
           + 200 x panjang runtime
           + eksekusi constructor
```

| Bagian | Gas |
|---|---|
| Dasar transaksi | 21.000 |
| CREATE | 32.000 |
| Calldata | 355.812 |
| Kata initcode (743) | 1.486 |
| Menyimpan runtime | 4.743.000 |
| Constructor (sisanya) | 5.604 |
| **Total di resi** | **5.158.902** |

Gas limit 5.201.013. Biaya sekitar 0,000516 HYPE. Menyimpan kode memakan 92% biaya, jadi kontrak yang lebih kecil adalah penghematan terbesar.

### Base fee

Blok kecil, target 1.500.000 gas. `berikutnya = max(0,1 gwei, p + p x (terpakai - target) / target / 8)`, dengan pembagian bulat.

| Dari | Gas terpakai | Berikutnya |
|---|---|---|
| 1 gwei | 0 | 0,875 |
| 1 gwei | 750.000 | 0,9375 |
| 1 gwei | 1.500.000 | 1 |
| 1 gwei | 2.250.000 | 1,0625 |
| 1 gwei | 3.000.000 | 1,125 |

| Blok penuh berturut-turut dari 0,1 gwei | Base fee (gwei) |
|---|---|
| 1 | 0,1125 |
| 2 | 0,1265625 |
| 3 | 0,142382812 |
| 5 | 0,180203245 |
| 10 | 0,324732096 |
| 20 | 1,054509358 |

Tiga blok penuh lalu kosong: 0,1125; 0,1265625; 0,142382812; 0,124584961; 0,109011841; 0,1; 0,1.

Biaya di 0,1 gwei: 21.000 gas = 0,0000021 HYPE. 3.000.000 gas = 0,0003 HYPE. 5.158.902 gas = 0,00051589 HYPE.

### Sampel blok

| | Mainnet | Testnet |
|---|---|---|
| Blok kecil, rata-rata terisi | 14,56% | 17,91% |
| Blok kecil, base fee | 0,1 sampai 0,102809475 gwei | 0,1 sampai 0,107322 gwei |
| Blok besar (150), rata-rata terisi | 7,61% | 1,07% |
| Blok besar, base fee | selalu 0,1 gwei | selalu 0,1 gwei |
| Blok besar, terisi terbanyak | 13.474.392 | 8.839.447 |
| Blok besar kosong | 0 | 130 |

## Lab

Dua lab bertahap: `lab/1-muat-di-blok` (id `11-hyperevm:1`) dan `lab/2-pindah-bertahap` (id `11-hyperevm:2`). Nama fungsi berbahasa Inggris. Keduanya lulus di mesin browser lewat Node.

### Lab 1: muat di blok mana

**Diberikan:** kontrak `DeployPlanner` dengan `enum BlockKind { Small, Big }`, `SMALL_LIMIT` 3.000.000, `BIG_LIMIT` 30.000.000, `MAX_CODE_SIZE` 24.576, `error CodeTooLarge(uint256 size)`, dan `error DoesNotFit(uint256 gasNeeded)`.

**Ditulis pelajar:**

```solidity
function deployGas(bytes calldata initcode, uint256 runtimeSize, uint256 constructorGas) public pure returns (uint256 total)
function blockFor(uint256 gasLimit) public pure returns (BlockKind)
function smallTxsNeeded(uint256 items, uint256 gasPerItem, uint256 fixedGas) public pure returns (uint256)
```

**Aturan:**

1. `deployGas` mengikuti rumus di atas. Runtime di atas 24.576 ditolak `CodeTooLarge(runtimeSize)`. Tepat 24.576 diterima.
2. `blockFor`: sampai 3 juta `Small`, sampai 30 juta `Big`, di atasnya `DoesNotFit(gasLimit)`. Batasnya termasuk.
3. `smallTxsNeeded`: tiap transaksi membayar `fixedGas` lalu memuat sebanyak mungkin item. Hasilnya dibulatkan ke atas. Nol item memberi 0. Kalau satu item saja tidak muat, `DoesNotFit(fixedGas + gasPerItem)`.

**Contoh:**

| Masukan | Hasil |
|---|---|
| Initcode kosong, runtime 0, constructor 0 | 53.000 |
| 20 byte bukan nol dan 12 byte nol | bertambah 370 |
| 33 byte bukan nol | bertambah 532 (528 + 2 kata) |
| 320 byte bukan nol, runtime 300, constructor 25.000 | 143.140 |
| 24.500 gas per item, tetap 60.000 | 120 item per transaksi |
| 121 dan 240 item | 2 transaksi |
| 241 item | 3 transaksi |
| 1.200 item | 10 transaksi |

**Tes (14):** `1a_biaya_tetap`, `1b_calldata_per_byte`, `1c_kata_dibulatkan_ke_atas`, `1d_kode_yang_disimpan`, `1e_constructor`, `1f_batas_ukuran_kode`, `1g_contoh_utuh`, `2a_blok_kecil`, `2b_blok_besar`, `2c_tidak_muat`, `3a_biaya_tetap_di_setiap_transaksi`, `3b_sisa_butuh_transaksi_sendiri`, `3c_pas_tidak_perlu_tambahan`, `3d_satu_item_tidak_muat`.

| Salah | Tertangkap oleh |
|---|---|
| lupa-dasar, lupa-create | 1a, 1g |
| semua-byte-16 | 1b |
| nol-terbalik, lupa-kata | 1b, 1c, 1g |
| kata-dibulatkan-ke-bawah | 1c |
| initcode-disimpan | 1b, 1c, 1d, 1g |
| lupa-constructor | 1e, 1g |
| tanpa-batas-kode, batas-kode-tepat | 1f |
| batas-kecil-tepat | 2a |
| batas-besar-tepat | 2b |
| selalu-besar | 2c |
| bagi-total | 3b, 3c |
| transaksi-ke-bawah, lupa-biaya-tetap | 3a, 3b |
| selalu-tambah-satu | 3a, 3c, 3d |
| satu-tidak-muat, satu-pas-ditolak | 3d |
| batas-kode-dengan-initcode | 1f |
| item-dibelah | 3b |

`awal.sol` gagal di 14 tes. Gas terbesar sekitar 172.570. `petunjuk.md` berisi 5 petunjuk: kerjakan initcode kosong di kertas; `initcode[i]` bertipe `bytes1`; yang disimpan runtime, bukan initcode; mulai dari batas terkecil; hitung item per transaksi dulu, lalu bulatkan ke atas dengan `(a + b - 1) / b`.

### Lab 2: pindah bertahap

**Cerita:** kontrak lama menyimpan poin 200 anggota. Kontrak baru harus menyalin semuanya, tetapi satu transaksi hanya muat puluhan anggota.

**Diberikan:** `NewPoints(IOldPoints oldPoints_, uint256 memberCount_)` dengan `oldPoints`, `memberCount`, `next`, `totalPoints`, `points`, `error AlreadyDone()`, `error NotEnoughGas()`, `event Migrated(uint256 from, uint256 to)`, dan interface `IOldPoints.points(uint256 id)`. Versi awalnya memindahkan semua dalam satu loop.

**Ditulis pelajar:** `function migrate(uint256 maxItems) external returns (uint256 moved)`.

**Aturan:**

1. Pindahkan paling banyak `maxItems` anggota, mulai dari `next`. Perbarui `next` dan `totalPoints`.
2. Berhenti di ujung daftar. `maxItems` sebesar apa pun boleh, sampai `type(uint256).max`. Setelah selesai, panggilan berikutnya ditolak `AlreadyDone`.
3. Berhenti sebelum gas habis dan simpan kemajuannya. Dengan gas 300.000 ke atas, minimal satu anggota pindah.
4. Kalau satu anggota pun tidak bisa dipindah, tolak dengan `NotEnoughGas`.

**Angka:** sekitar 27.000 gas per anggota, dan sekitar 47.000 untuk penulisan penutup di panggilan pertama. Solusinya memakai cadangan 100.000: `while (moved < left && gasleft() > 100_000)`.

**Tes (9):** `1a_kelompok_pertama`, `1b_lanjut_dari_yang_terakhir`, `2a_sisa_lebih_sedikit`, `2b_maxItems_sebesar_apa_pun`, `2c_sudah_selesai`, `3a_berhenti_sebelum_gas_habis` (700.000 gas), `3b_di_berbagai_batas_gas` (300.000 sampai 315.000), `3c_selesai_dalam_beberapa_panggilan` (40 anggota, 500.000 gas), `3d_gas_terlalu_sedikit` (40.000 gas). Tes aturan 2 dan 3 menampilkan "Selesaikan aturan 1 dulu." selama aturan 1 belum benar.

| Salah | Tertangkap oleh |
|---|---|
| abaikan-max, lompat-satu, next-tidak-disimpan | 1a, 1b, sisanya ditahan |
| selalu-dari-nol, next-diganti-bukan-ditambah, max-sebagai-id | 1b, sisanya ditahan |
| lupa-total | semua kecuali 3d |
| total-diganti | 1b, 2a, 2b, 3b, 3c |
| lewat-ujung | 2a, 2b, 3c |
| ujung-meluap | 2b, 3b, 3c |
| selesai-diam | 2c |
| tanpa-cek-gas | 3a, 3b, 3c, 3d |
| sisa-gas-tipis (60.000) | 3a, 3d |
| sisa-gas-berlebihan (500.000) | 3b, 3c |
| next-sebelum-loop | 3a, 3b, 3c |
| diam-tanpa-kemajuan, periksa-atas-saja, selalu-delapan, cadangan-65-ribu | 3d. Tes ini mencoba 40.000 sampai 130.000 gas dari keadaan awal yang sama |

`awal.sol` gagal di 9 tes. Dua bentuk benar lain juga lulus: `benar-periksa-di-awal` dan `benar-simpan-tiap-anggota`. Gas terbesar sekitar 2,48 juta dari 3 juta, jadi jangan menambah anggota di tes. `petunjuk.md` berisi 5 petunjuk.

## Proyek `clubpoints`

Pelajar menyalin `proyek/` ke `C:\web3\clubpoints`, lalu memasang forge-std seperti di modul 8 (`git init`, `forge install foundry-rs/forge-std@v1.18.0`). Tugasnya mengubah satu file: `script/Launch.s.sol`.

**Diberikan:**

- `src/ClubPoints.sol`: `constructor(address owner_)`, `add(uint256 start, address[] members, uint256[] amounts)`, dan `open(uint256 expectedCount)`, keduanya `onlyOwner`. `add` menolak `start` yang tidak sama dengan `count` (`WrongStart`). `open` menolak kalau jumlahnya belum lengkap (`WrongCount`) atau sudah terbuka (`AlreadyOpen`).
- `script/Members.sol`: 300 anggota buatan, dengan `Members.TOTAL` dan `Members.slice(start, end)`.
- `test/Launch.t.sol`: 6 tes.
- `foundry.toml`: Cancun, optimizer 200, alias `anvil` dan `hyperevm_testnet`.

**Skrip awal:**

```solidity
/// Skrip ini berjalan di rantai tanpa batas gas, tetapi tidak muat di blok kecil.
/// Ubah supaya setiap transaksinya muat, dan aman dijalankan ulang kapan pun.
contract Launch is Script {
    bytes32 public constant SALT = "club-points-v1";

    function run() external returns (ClubPoints club) {
        address owner = msg.sender;
        (address[] memory members, uint256[] memory amounts) = Members.slice(0, Members.TOTAL);

        vm.startBroadcast(owner);
        club = new ClubPoints(owner);
        club.add(0, members, amounts);
        club.open(Members.TOTAL);
        vm.stopBroadcast();
    }
}
```

**Aturan:**

1. Alamat kontrak selalu sama untuk `SALT` dan pemilik yang sama. Skrip deploy hanya kalau alamat itu masih kosong.
2. Tiap transaksi muat di blok kecil, termasuk gas limit-nya.
3. Skrip melanjutkan dari `count`, bukan dari nol.
4. Jalan kedua tidak mengirim apa pun.

**Langkah dan perintah.** Terminal pertama:

```
anvil --hardfork cancun --gas-limit 3000000 --base-fee 100000000
```

Terminal kedua:

```
cast wallet new latihan
cast wallet address --account latihan
cast rpc anvil_setBalance <alamat> 0x56bc75e2d63100000 --rpc-url anvil
forge test
forge script script/Launch.s.sol --rpc-url anvil --account latihan --broadcast --slow
```

`anvil_setBalance` mengisi 100 HYPE tiruan, jadi tidak ada kunci yang perlu disalin. Kalau broadcast gagal lalu skripnya diubah, tambahkan `--start-fresh`. `--resume` hanya mengirim ulang transaksi lama yang sama.

**Urutan pengalaman:**

1. Jalankan skrip awal. Ia gagal di simulasi dengan `Error: script failed: EvmError: Revert`. Jejaknya menunjukkan `[3000000] ClubPoints::add` dan `OutOfGas`. Belum ada yang terkirim.
2. Tebak dulu: 100 anggota per kelompok memakai sekitar 2,36 juta gas. Muat? Coba, lalu lihat `intrinsic gas too high -- tx.gas_limit > env.block.gas_limit`. Gas limit kelompok pertama sekitar 3,27 juta (terukur 3.265.493 pada 2026-12-27, anvil).
3. Kecilkan kelompoknya, jalankan dengan `--start-fresh`, sampai `isOpen` bernilai true.
4. Jalankan lagi. Nonce tidak berubah.

**Angka:**

| Percobaan | Hasil |
|---|---|
| Skrip awal di anvil 30 juta | Berhasil. `add` 300 anggota memakai 6.996.235 gas dengan limit 10.231.993 |
| Kelompok 100, pengali bawaan | Gagal setelah deploy |
| Kelompok 100, `--gas-estimate-multiplier 100` | Berhasil. Limit terbesar 2.659.654 |
| Kelompok 75, `--slow` | Berhasil, 6 transaksi. Gas limit 490.921, 2.610.774, 2.586.028, 2.586.099, 2.586.099, 64.989 |

Jangan menyebut ukuran kelompok maksimum yang pasti, karena perkiraan gasnya tidak sepenuhnya lurus terhadap jumlah anggota.

**Mengapa `--slow` dan `open(expectedCount)`.** Dalam percobaan tanpa keduanya, broadcast kelompok 100 gagal tetapi `open()` dengan nonce 4 sudah menunggu di mempool. Jalan berikutnya mengisi nonce 1 sampai 3, lalu `open()` lama itu ikut masuk. Kontraknya terbuka permanen dengan 225 dari 300 anggota. `--slow` mencegah antrean seperti itu. Pemeriksaan di kontrak tetap melindungi kalau orang lain lupa `--slow`. Percobaannya di anvil. Di HyperEVM, mempool juga menerima 8 nonce berikutnya, jadi antrean serupa masuk akal tetapi belum diuji.

**Perangkap CREATE2:** `msg.sender` di constructor adalah pabriknya, sehingga pemilik harus dikirim sebagai argumen.

**Tes (6):** `test_1_AddressIsPredictable`, `test_2_FreshLaunchFinishes`, `test_3_SecondRunSendsNothing`, `test_4_ContinuesAfterDeployOnly`, `test_5_ContinuesFromTheMiddle` (131 anggota sudah masuk), `test_6_OpensWhenOnlyOpenIsMissing`. Kontrak tes menjadi pengirim, jadi skrip memakai `vm.startBroadcast(msg.sender)`.

| Skrip salah | Tertangkap oleh |
|---|---|
| Skrip awal, atau `new` tanpa salt | 1 sampai 6: "alamat harus berasal dari CREATE2 dengan SALT dan owner" |
| Pemilik = pabrik | 1 sampai 6: `NotOwner` |
| Tidak memeriksa kode di alamat | 3, 4, 5, 6 |
| Selalu mulai dari nol | 3 `AlreadyOpen`, 5 `WrongStart(0, 131)`, 6 `WrongStart(0, 300)` |
| `open` tanpa memeriksa `isOpen` | 3 `AlreadyOpen` |
| Ujung kelompok melewati 300 | 5 `WrongCount(356, 300)` |
| Berhenti kalau kontraknya sudah ada | 4, 5, 6 |
| Semua anggota dalam satu kelompok | Lolos semua tes. Hanya tertangkap anvil `--gas-limit 3000000` |

Baris terakhir perlu disebut di pelajaran: tes hijau tidak membuktikan skripnya muat di blok.

**Jawaban rujukan**, hanya di dalam `<details>` sesudah pelajar mencoba:

```solidity
contract Launch is Script {
    bytes32 public constant SALT = "club-points-v1";
    uint256 internal constant BATCH = 75;

    function run() external returns (ClubPoints club) {
        address owner = msg.sender;
        bytes32 initCodeHash = keccak256(abi.encodePacked(type(ClubPoints).creationCode, abi.encode(owner)));
        club = ClubPoints(vm.computeCreate2Address(SALT, initCodeHash));

        vm.startBroadcast(msg.sender);
        if (address(club).code.length == 0) new ClubPoints{salt: SALT}(owner);
        for (uint256 start = club.count(); start < Members.TOTAL; start = club.count()) {
            uint256 end = start + BATCH;
            if (end > Members.TOTAL) end = Members.TOTAL;
            (address[] memory members, uint256[] memory amounts) = Members.slice(start, end);
            club.add(start, members, amounts);
        }
        if (!club.isOpen()) club.open(Members.TOTAL);
        vm.stopBroadcast();
    }
}
```

## Visual

Dua komponen di `visual/`, diimpor tanpa props: `./visual/DuaMempool` dan `./visual/BiayaDeploy`. Hitungan ditaruh di fungsi murni yang terpisah dari tampilan, dan tabel di bawah menjadi tesnya.

### 1. `DuaMempool`

**Pertanyaan:** transaksiku masuk blok mana, dan berapa lama menunggu?

Dua jalur: blok kecil tiap detik dan blok besar tiap menit, masing-masing dengan antreannya. Kontrol: detik kirim (0 sampai 59), gas limit, dan sakelar flag blok besar. Transaksi terlihat masuk ke satu antrean, lalu mendarat di blok yang tepat.

**Model:** detik 0 berisi blok kecil 1000 lalu blok besar 1001.

- Blok kecil di detik t: nomor `1000 + t + ceil(t / 60)`.
- Blok besar di detik 60m: nomor `1001 + 61m`.
- Transaksi yang dikirim di detik s masuk ke blok pertama yang sesuai dengan detik lebih dari s.
- Flag mati: tidak muat kalau gas limit di atas 3.000.000. Flag menyala: tidak muat kalau di atas 30.000.000.

**Tertutup sampai pelajar menebak:** deploy lewat blok besar baru selesai dan flag masih menyala. Di detik 10 kamu mengirim transfer 21.000 gas. Kapan masuk? Pilihan: detik 11, detik 60, ditolak. Jawaban: detik 60. Sebelum menebak, sakelar flag terkunci di posisi mati.

| Detik kirim | Gas limit | Flag | Masuk di detik | Menunggu | Blok |
|---|---|---|---|---|---|
| 10 | 21.000 | mati | 11 | 1 | 1012 |
| 10 | 5.200.000 | menyala | 60 | 50 | 1062 |
| 10 | 21.000 | menyala | 60 | 50 | 1062 |
| 59 | 21.000 | mati | 60 | 1 | 1061 |
| 59 | 21.000 | menyala | 60 | 1 | 1062 |
| 0 | 21.000 | menyala | 60 | 60 | 1062 |
| 30 | 2.999.999 | mati | 31 | 1 | 1032 |
| 30 | 3.000.000 | mati | 31 | 1 | 1032 |
| 30 | 3.000.001 | mati | tidak muat | | |
| 30 | 30.000.001 | menyala | tidak muat | | |

**Penyederhanaan:** blok lain kosong, tanpa jeda RPC, satu transaksi, dan tanpa urusan nonce. "Tidak muat" berarti tidak ada blok yang bisa menampungnya. Jawaban RPC untuk transaksi seperti itu belum diuji.

### 2. `BiayaDeploy`

**Pertanyaan:** sebesar apa kontrak yang masih masuk blok kecil?

Penggeser ukuran runtime (500 sampai 24.576 byte). Satu batang bertumpuk: dasar, CREATE, calldata, kata initcode, penyimpanan runtime, constructor. Garis batas di 3 juta. Batang kedua menunjukkan gas limit dengan pengali 130%. Tombol contoh memuat resi deploy asli dari "Angka rujukan" (terpakai 5.158.902, limit 5.201.013, tanpa pengali).

**Model:** initcode = runtime + 139 byte, byte nol = 8% dari initcode dibulatkan ke bawah, constructor 5.000 gas, gas limit = total x 1,3 dibulatkan ke bawah.

**Tertutup sampai pelajar menebak:** kontrak 12.000 byte dikirim dengan `forge script` bawaan. Masuk blok kecil? Jawaban: tidak. Sebelum menebak, batang gas limit disembunyikan.

| Runtime | Initcode | Byte nol | Gas deploy | Gas limit x 1,3 |
|---|---|---|---|---|
| 500 | 639 | 51 | 167.652 | 217.947 |
| 1.296 | 1.435 | 114 | 338.882 | 440.546 |
| 3.000 | 3.139 | 251 | 705.410 | 917.033 |
| 5.000 | 5.139 | 411 | 1.135.614 | 1.476.298 |
| 8.000 | 8.139 | 651 | 1.780.922 | 2.315.198 |
| 10.000 | 10.139 | 811 | 2.211.126 | 2.874.463 |
| 10.400 | 10.539 | 843 | 2.297.168 | 2.986.318 |
| 10.500 | 10.639 | 851 | 2.318.678 | 3.014.281 |
| 12.000 | 12.139 | 971 | 2.641.332 | 3.433.731 |
| 13.600 | 13.739 | 1.099 | 2.985.496 | 3.881.144 |
| 13.700 | 13.839 | 1.107 | 3.007.006 | 3.909.107 |
| 14.000 | 14.139 | 1.131 | 3.071.536 | 3.992.996 |
| 18.000 | 18.139 | 1.451 | 3.931.946 | 5.111.529 |
| 24.576 | 24.715 | 1.977 | 5.346.462 | 6.950.400 |

Gas terpakai melewati 3 juta sesudah runtime 13.667 byte. Gas limit x 1,3 melewatinya sesudah 10.448 byte.

**Penyederhanaan:** isi byte dan constructor dibuat seragam, dan deploy dilakukan langsung, bukan lewat pabrik CREATE2. Angkanya perkiraan untuk kontrak lain. Kontrak sungguhan dihitung dengan `forge build --sizes` dan perkiraan gas.

## Wawancara

| Pertanyaan | Poin jawaban |
|---|---|
| Mengapa HyperEVM punya dua jenis blok, dan bagaimana kamu memilihnya? | Kecepatan dan ukuran dipisah. 3 juta per detik, 30 juta per menit. Flag di akun lewat aksi HyperCore, bukan parameter transaksi. Harus dimatikan lagi |
| Deploy gagal walaupun perkiraan gasnya di bawah 3 juta. Apa yang kamu periksa? | Gas limit setelah pengali, bukan gas terpakai. Lalu ukuran runtime dan initcode, flag akun, dan saldo |
| Kontrakmu harus memindahkan data 100.000 pengguna. Bagaimana rancangannya? | Kemajuan di storage, jumlah per panggilan dibatasi, berhenti sebelum gas habis, bisa dilanjutkan, tolak setelah selesai. Alternatif: pengguna menarik datanya sendiri |
| Skrip deploy berhenti di tengah. Bagaimana kamu memastikan jalan ulang aman? | Transaksi skrip tidak atomik. Alamat CREATE2, baca keadaan sebelum tiap langkah, `--slow`, dan penjaga di kontrak. Ceritakan `open()` yang tertinggal di mempool |
| Apa yang kamu ubah saat memindahkan kontrak dari Ethereum ke HyperEVM? | `evm_version` Cancun, tanpa blob, jangan memakai `prevrandao` dan `coinbase`, durasi dengan timestamp, uji batas 3 juta, RPC tanpa state lama |
| Di mana kamu menyimpan kunci deployer? | Keystore terenkripsi dan dompet khusus dengan dana secukupnya. Bukan `.env`. Kepemilikan kontrak penting dipindah ke multisig |

## Keputusan lead

- Alur `forge script` di pelajaran dijalankan lead di PowerShell pada 2026-12-27, dengan `--keystore`: skrip awal gagal (nonce 0), kelompok 100 gagal (nonce 1), tanpa `--start-fresh` ditolak, kelompok 75 selesai (nonce 6), dan jalan ulang tidak mengirim apa pun (nonce 6).
- Brief diterima pada 2026-12-27.
- Bagian testnet opsional. Modul selesai tanpa transaksi testnet.
- `lab/`, `contoh/lihat_blok.py`, dan `proyek/` sudah ada di folder modul. Jawaban proyek ada di `jawaban/Launch.s.sol`, di luar `proyek/` supaya tidak ikut tersalin. Pelajaran boleh menampilkannya di dalam `<details>`.

## Yang belum pasti

### Belum dijalankan

- Deploy dan verifikasi sungguhan di testnet. Tidak ada transaksi yang dikirim ke mainnet atau testnet.
- `use_big_blocks` dan `evmUserModify`. Hanya kode contoh dan docs yang dibaca.
- Halaman web dengan kedua lab, dan kedua visual sebagai komponen. Yang diuji mesin dan angkanya.
- `git init` dan `forge install` untuk proyek ini. forge-std disalin dari folder lain.
- `cast wallet new latihan` lalu `--account latihan` sebagai satu alur utuh. Broadcast diuji dengan file keystore lewat `--keystore`.

### Belum pasti

- Jawaban RPC HyperEVM untuk gas limit di atas 3 juta dengan flag mati.
- Apakah base fee blok besar bergerak terpisah saat ramai. Dalam sampel selalu di lantai.
- Apakah lantai 0,1 gwei aturan tetap atau setelan yang bisa berubah.
- Nilai `block.prevrandao`, `block.coinbase`, dan `block.gaslimit` di dalam transaksi asli. Kepala blok mendukung nilai yang ditulis, tetapi tidak diukur langsung.
- Perilaku antrean nonce di mempool HyperEVM setelah satu transaksi gagal terkirim.
- Apakah batas 100 permintaan per menit menghitung tiap panggilan di dalam batch. Dua kali jalan `lihat_blok.py` dalam semenit (126 panggilan) diterima, sementara satu jalan lain ditolak dengan objek galat yang tidak terekam.
- Syarat faucet pihak lain, dan apakah HYPE testnet cukup untuk mengaktifkan akun HyperCore yang dibutuhkan `evmUserModify`.
