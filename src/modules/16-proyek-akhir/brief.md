# Brief modul 16: Proyek akhir

Modul ini mengajarkan cara merancang vault yang uangnya berada di dua tempat: HyperEVM dan HyperCore. Semua bahannya sudah pernah dipelajari satu per satu. Yang baru adalah keputusan yang muncul saat bahan itu digabung, dan pusatnya satu pertanyaan: berapa nilai vault sekarang, kalau sebagian uangnya sedang di jalan? Modul berakhir di Portofolio 3, `HypeVault`.

Singkatan sumber: `HL/` berarti `https://hyperliquid.gitbook.io/hyperliquid-docs/`. Jangan mengulang share dan ERC-4626 (modul 10), serangan dan Foundry (modul 8 dan 9), precompile (modul 12), serta aksi, tick, lot, dan `StakeDesk` (modul 13). Cukup diingatkan satu kalimat dan ditautkan.

**Batas isi:** kode `HypeVault` ditulis pelajar. Pelajaran, lab, dan visual tidak memuat kode yang menjawabnya, termasuk di `<details>`, komentar, atau petunjuk. Kode yang boleh ditampilkan hanya milik `ReserveDesk`, `SteadyBuyer`, dan `FakeCore`.

## Tujuan

Setelah modul ini pelajar bisa:

1. Menghitung nilai vault (NAV) saat uangnya tersebar di EVM, di HyperCore, dan di jalan, tanpa ada yang hilang atau terhitung dua kali.
2. Memilih harga mana yang dipakai untuk setoran dan mana untuk penarikan, lalu menunjukkan siapa yang dirugikan kalau salah.
3. Merancang vault yang tetap benar saat aksi CoreWriter gagal, terisi sebagian, atau terlambat.
4. Merancang antrean penarikan yang tidak bisa dimacetkan oleh satu orang, satu precompile, atau operator yang hilang.
5. Membatasi apa yang bisa dilakukan operator, dan menghitung kerugian terburuknya.
6. Menguji kontrak HyperCore tanpa HyperCore, lalu membuktikan bahwa tesnya bisa gagal.
7. Menulis README dan analisis risiko yang jujur.

**Hasil nyatanya:** dua lab yang lulus, lalu repo publik `hype-vault` dengan kontrak, tes, `MUTATIONS.md`, dan `RISK.md`.

| Di luar modul ini | Tempatnya |
|---|---|
| Merapikan profil GitHub, kontribusi, dan wawancara | Modul 17 |
| Tampilan web untuk vault | Modul 15 mengajarkan caranya. Tidak wajib di sini |
| Strategi trading | Tidak diajarkan |

## Keputusan rancangan

| Keputusan | Alasan |
|---|---|
| `HypeVault` menerima HYPE native, dan hanya berdagang di pasar spot HYPE/USDC | Menyentuh lima isi kurikulum tanpa margin, likuidasi, dan funding. HYPE menyeberang tanpa kontrak tambahan |
| USDC hanya ada di HyperCore, tidak pernah dibawa ke EVM | USDC memakai jalur dan biaya lain (modul 13). Satu jalur jembatan cukup untuk belajar |
| Satu operasi tertunda pada satu waktu | Dua operasi yang mengubah saldo yang sama membuat bukti tidak bisa dibaca. Lab 1 memperlihatkan lubangnya |
| Setoran dan pembayaran antrean ditutup selama ada operasi tertunda. Meminta penarikan dan mengambil uang tetap terbuka | Menghapus satu kelas kesalahan harga. Biayanya menunggu paling lama kira-kira satu menit |
| Nilai vault punya dua sisi, rendah dan tinggi | Satu harga selalu merugikan salah satu pihak |
| Penarikan lewat antrean, dan kepala antrean boleh dibayar sebagian | Kas EVM tidak selalu cukup. Permintaan besar tidak boleh menunggu semuanya pulang |
| Vault tidak mengaku ERC-4626 | ERC-4626 menuntut penarikan langsung. Bentuknya lebih dekat ke ERC-7540, tetapi tidak mengaku itu juga |
| Operator tidak bisa diganti dan tidak ada pemilik | Lebih sedikit kekuasaan untuk dijelaskan. Kalau operator hilang, ada jalan keluar tanpa operator |
| Semua catatan tertunda ditutup sesudah 60 blok, termasuk jembatan | Vault orang banyak tidak boleh terkunci selamanya. `StakeDesk` di modul 13 memilih sebaliknya karena pemiliknya satu orang. Pelajaran wajib menjelaskan perbedaan ini |
| `FakeCore` diberikan jadi | Yang dinilai adalah vault, bukan peniru HyperCore. Tes hanya sekuat tiruannya, jadi semua orang memakai tiruan yang sama |

## Fakta

"Diuji" berarti dibaca dari mainnet, atau dijalankan lokal. Kalau docs dan chain berbeda, keduanya ditulis.

### Waktu dan jembatan

| Fakta | Sumber | Dicek |
|---|---|---|
| Urutannya: blok L1, blok EVM, transfer EVM ke Core, lalu aksi CoreWriter. Transfer EVM ke Core masuk di blok L1 yang sama, tepat sesudah blok EVM | HL/for-developers/hyperevm/interaction-timings | 2026-12-27 |
| Transfer Core ke EVM diantrekan sampai blok EVM berikutnya. Artinya ada saat uang sudah keluar dari Core dan belum ada di EVM | HL/for-developers/hyperevm/interaction-timings | 2026-12-27 |
| Halaman transfer menulis lain: ditunda sampai blok EVM berikutnya yang timestamp-nya minimal 400 ms sesudahnya. Terukur: aksi 1798316093386 ms masuk ke blok 54959791 (timestamp 1798316094), blok berikutnya | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers, diuji RPC mainnet | 2026-12-27 |
| Order dan transfer lewat CoreWriter sengaja ditunda "up to a few seconds". Terukur 338 sampai 505 ms | HL/for-developers/hyperevm/interacting-with-hypercore, diuji di modul 13 | 2026-12-27 |
| Docs meminta kontrak menganggap setiap aksi CoreWriter bisa gagal, dan menangani kegagalannya di keadaan kontrak | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-27 |
| Docs: Core ke EVM berbiaya 200.000 gas. Ledger kiriman 160 HYPE menunjukkan `fee` 0,0 dan `nativeTokenFee` 0,0, dan EVM menerima tepat 160 HYPE. Keduanya ditulis, jangan berjanji gratis | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers, diuji info `userNonFundingLedgerUpdates` dan RPC blok 54959791 | 2026-12-27 |
| Bagian HYPE di bawah 10^10 wei yang dikirim ke Core dibakar | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers | 2026-12-27 |
| HYPE dari Core datang dari `0x2222…2222` dengan batas 30.000 gas, dan kira-kira 9.000 tersisa untuk `receive()` | Diuji: RPC mainnet, modul 13 | 2026-12-27 |
| Blok kecil tiap 1 detik dan blok besar tiap 60 detik, jadi `block.number` naik 61 per menit. Dua blok bisa bertimestamp sama | Diuji: RPC mainnet blok 54956839 sampai 54957168 | 2026-12-27 |

### Akun, order, dan biaya

| Fakta | Sumber | Dicek |
|---|---|---|
| Akun baru dikenai 1 token quote pada transaksi pertama yang menujunya. Akun yang belum aktif tidak bisa mengirim aksi. Orang lain bisa mengaktifkan alamat kontrak lebih dulu | HL/for-developers/api/activation-gas-fee | 2026-12-27 |
| Di mode akun apa pun, saldo spot dan `hold` dibaca dari spot clearinghouse. HYPE hanya menjadi jaminan di mode portfolio margin | HL/trading/account-abstraction-modes | 2026-12-27 |
| Order spot minimal 10 token quote. IOC yang tidak bertemu lawan dibatalkan. Harga terlalu jauh dari oracle ditolak | HL/for-developers/api/error-responses | 2026-12-27 |
| Harga paling banyak 5 angka penting dan `8 - szDecimals` desimal untuk spot. HYPE punya `szDecimals` 2, jadi lot 0,01 | HL/for-developers/api/tick-and-lot-size, diuji info `spotMeta` | 2026-12-27 |
| Biaya spot tingkat dasar: taker 0,070%, maker 0,040% | HL/trading/fees | 2026-12-27 |
| Biaya dipotong dari token yang diterima: beli HYPE dibayar HYPE, jual HYPE dibayar USDC | Diuji: info `userFills` pasar `@107` | 2026-12-27 |
| Saldo spot di bawah 1 lot dan bernilai paling banyak 1 dolar disapu tiap 00:00 UTC | HL/hyperliquid-improvement-proposals-hips/hip-1-native-token-standard | 2026-12-27 |
| HYPE: perp 159, token 150, pasar spot `@107` = asset 10107, 8 desimal di Core dan 18 di EVM. UBTC: token 197, pasar `@142` = asset 10142, 10 desimal di Core dan 8 di EVM. BTC: perp 0 | Diuji: precompile lewat fork Foundry 1.11.0 dan info `spotMeta` | 2026-12-27 |

### Harga

| Fakta | Sumber | Dicek |
|---|---|---|
| Oracle diperbarui kira-kira tiap 3 detik, memakai median tertimbang dari validator | HL/hypercore/oracle | 2026-12-27 |
| Untuk perp yang likuiditas spot utamanya di Hyperliquid, misalnya HYPE, sumber luar tidak dipakai sampai likuiditasnya cukup. Oracle HYPE bisa ikut bergerak bersama buku Hyperliquid | HL/hypercore/oracle | 2026-12-27 |
| Pada blok 55005334 oracle HYPE 69,2285, sedangkan bid 69,231 dan ask 69,232. Oracle bisa berada di luar bid dan ask | Diuji: RPC mainnet, `0x807` dan `0x80e` | 2026-12-27 |

### Standar dan alat

| Fakta | Sumber | Dicek |
|---|---|---|
| ERC-7540: share harus keluar dari kendali pemilik saat `requestRedeem`. Permintaan yang masih menunggu boleh tidak punya kurs tetap. Ada keadaan Pending dan Claimable | https://eips.ethereum.org/EIPS/eip-7540 | 2026-12-27 |
| Virtual share membuat serangan penyetor pertama tidak menguntungkan. Offset lebih besar menaikkan biaya penyerang | https://docs.openzeppelin.com/contracts/5.x/erc4626 | 2026-12-27 |
| `hyper-evm-lib` berlisensi MIT, versi v1.1, commit `e3cc676`. Simulator spot-nya sederhana: tanpa kedalaman buku dan tanpa isi sebagian | https://github.com/hyperliquid-dev/hyper-evm-lib | 2026-12-27 |
| Di fork Foundry 1.11.0, precompile `0x800` sampai `0x8ff` dijawab mainnet, selalu blok terbaru. Saldo Core tidak berubah karena transaksi di fork | Diuji: Foundry 1.11.0, modul 12 dan 13 | 2026-12-27 |
| Precompile yang gagal menghabiskan semua gas. Di Foundry `vm.mockCallRevert` tidak meniru itu. `FakeCore` menirunya | Diuji: Foundry 1.11.0 dan RPC mainnet, modul 12 | 2026-12-27 |

### Kasus nyata

| Fakta | Sumber | Dicek |
|---|---|---|
| OpenVaultsX, temuan C-1: setoran yang sudah tiba di Core tidak dicatat tiba, lalu terhitung "di jalan" lagi sesudah vault menarik dari Core. Di contoh serangan utamanya NAV terbaca 150.999 padahal 50.999, dan untungnya 10.993,99 | https://github.com/OpenVaultsX/app/issues/1 | 2026-12-27 |
| Hyperbeat, audit Nethermind: penerima yang menolak HYPE bisa menghentikan seluruh antrean penarikan selamanya | https://nethermind.io/blog/hardening-liquid-staking-infrastructure-on-hyperliquid | 2026-12-27 |
| Rigoblock: nilai di jalan hanya ditambahkan di blok EVM yang sama dengan pengirimannya | https://docs.rigoblock.com/api/protocol/libraries/hyperliquidlib | 2026-12-27 |

## Angka rujukan

Harga acuan di semua contoh: oracle 70,0000, bid 69,99, ask 70,01, biaya taker 0,07%.

### Perjalanan lengkap satu vault

Dijalankan dengan `FakeCore`. Satuan HYPE. "Kas" adalah HYPE di EVM yang belum dijanjikan kepada siapa pun.

| Langkah | Kas | HYPE di Core | USDC di Core | Nilai rendah | Nilai tinggi | Share beredar |
|---|---|---|---|---|---|---|
| 1. Ani menyetor 1.000 | 1.000 | 0 | 0 | 1.000 | 1.000 | 1.000 |
| 2. 400 ke Core | 600 | 400 | 0 | 1.000 | 1.000 | 1.000 |
| 3. Jual 100 pada 69,99 | 600 | 300 | 6.994,1007 | 999,901453 | 999,93 | 1.000 |
| 4. Budi menyetor 100 | 700 | 300 | 6.994,1007 | 1.099,901453 | 1.099,93 | 1.100,007000 |
| 5. Ani meminta 900 share, Budi semuanya | 700 | 300 | 6.994,1007 | tetap | tetap | tetap |
| 6. Antrean diproses | 0 | 300 | 6.994,1007 | 399,901453 | 399,93 | 399,939828 |
| 7. 300 pulang ke EVM | 300 | 0 | 6.994,1007 | 399,901453 | 399,93 | 399,939828 |
| 8. Antrean diproses lagi | 0,088952 | 0 | 6.994,1007 | 99,990405 | 100,018952 | 100 |

- Langkah 3: 100 x 69,99 = 6.999 USDC, dikurangi biaya 0,07% = 6.994,1007. Menjadi HYPE lagi: dibagi 70,01 = 99,901453 (rendah), dibagi 69,99 = 99,93 (tinggi).
- Langkah 4: Budi mendapat 100 x 1.000 / 999,93 = 100,007 share. Share-nya lebih dari 100 karena satu share kini bernilai sedikit di bawah 1 HYPE.
- Langkah 6: kas 700 tidak cukup untuk Ani, jadi Ani dibayar 700 lebih dulu dan tetap di kepala antrean. Budi belum mendapat apa-apa.
- Langkah 8: Ani menerima total 899,913643 dan Budi 99,997405. Pulang-pergi Budi tidak untung: rugi 0,002595.

### Angka lain

| Yang dihitung | Hasil |
|---|---|
| Jual 100 HYPE lalu beli kembali, bid 69,99 dan ask 70,01 | tersisa 99,8315 |
| Operator nakal, vault 1.000 HYPE seluruhnya di Core, 24 order sehari, setiap order 1% lebih buruk dari oracle | tersisa 773,51 HYPE, rugi 22,6% |
| Sama, tetapi 12 order sehari | tersisa kira-kira 879,5 HYPE, rugi 12,0% |
| Penyetor pertama 1 wei lalu donasi 100 HYPE, korban menyetor 10 HYPE, dengan virtual share 10^6 | korban memegang senilai 9,99995 HYPE |
| Sama, tanpa virtual share, donasi 100 dan korban 150 HYPE | korban mendapat 1 share, senilai 125 HYPE |

Rumus operator nakal: tiap pasang jual-beli menyisakan (0,99 x 0,9993) x (0,9993 / 1,01). Dua belas pasang menyisakan 0,7735.

## Pelajaran

Sasaran 4.000 sampai 5.500 kata, tidak termasuk kode. Nada: teman yang sudah pernah membangun vault dan menunjukkan di mana ia hampir salah.

| # | Bagian | Gagasan utama |
|---|---|---|
| 1 | Satu vault, tiga tempat | Uang bisa berada di EVM, di Core, atau di jalan. Kontrak hanya melihat dua yang pertama. Perkenalkan `HypeVault` dalam satu gambar alur dan tabel "Perjalanan lengkap" |
| 2 | Uang yang tidak kelihatan | **Visual `DiManaUangnya`.** Lupa menghitung yang di jalan membuat share murah. Menambahkannya terlalu lama membuat share mahal. Dua-duanya memindahkan uang antar pemegang |
| 3 | Yang tiba harus dicatat tiba | Kasus OpenVaultsX. Saldo Core bisa turun lagi, jadi "pernah tiba" adalah keadaan, bukan rumus. **Lab 1** |
| 4 | Satu operasi pada satu waktu | Lubang yang tersisa di Lab 1. Mengapa vault menutup setoran selama menunggu. Mengapa catatan tetap ditutup sesudah tenggat, tidak seperti `StakeDesk` |
| 5 | Dua harga, bukan satu | **Visual `HargaMana`.** Oracle dan buku bisa berselisih. Setoran memakai nilai tinggi, pembayaran memakai nilai rendah. Pembulatan mengikuti arah yang sama |
| 6 | Antrean penarikan | Share dikunci, bukan dibakar. Harga ditentukan saat dibayar. Bayar sebagian. Uang diambil sendiri, tidak didorong. Kasus Hyperbeat |
| 7 | Order dari kontrak | Siapa yang memilih harga? Batas yang menjaga vault dari operatornya. Hasil dibaca dari saldo, bukan dari permintaan. **Lab 2** |
| 8 | Kalau sesuatu mati | Precompile gagal, akun belum aktif, operator hilang, aksi terlambat. Fungsi mana yang wajib tetap jalan |
| 9 | Menguji HyperCore yang diam | Tiga pilihan dan alasan memakai `FakeCore`. Tes yang hijau karena tidak pernah sampai ke keadaan yang sulit |
| 10 | Portofolio 3 | Spesifikasi, tahap, sifat, dan kriteria lulus |
| 11 | Menulis risiko dengan jujur | `RISK.md`: siapa dipercaya, apa yang bisa hilang, berapa, dan apa yang tidak ditangani. Kuis dan wawancara |

### Isi yang wajib ada

**Bagian 2.** Sebut satu jawaban lain yang dipakai orang: Rigoblock menambahkan nilai yang di jalan hanya di blok pengirimannya. Itu cocok untuk kiriman ke Core, yang tiba tepat sesudah blok itu. Untuk arah sebaliknya, aksinya sendiri baru jalan sesudah tertunda, jadi satu blok tidak cukup.

**Bagian 3.** Tunjukkan urutan OpenVaultsX dengan angka sendiri: saldo Core 5, kirim 2 sehingga yang diharapkan 7. Kiriman tiba, saldo 7. Lalu 1,5 dibayarkan, saldo 5,5. Rumus "pakai yang lebih besar antara saldo dan yang diharapkan" kembali menjawab 7. Kelebihannya 1,5, selamanya. Obatnya: pada saat 7 terlihat, catat tiba dan lupakan angka 7.

**Bagian 4.** Lubang Lab 1, dengan EVM 10 dan Core 5. Dibayarkan 1,5 lewat `payOut`, tetapi aksinya belum jalan. Lalu dikirim 2 ke Core, sehingga yang diharapkan 7. Sesudah semuanya selesai saldo Core 5,5, dan 7 tidak akan pernah tercapai. `holdings()` menjawab 15, padahal 13,5. `confirm()` selalu false dan `payOut` terkunci `InFlight`. Tidak ada rumus yang bisa memperbaikinya, karena dua sebab mengubah satu angka. Jalan keluarnya adalah aturan: satu operasi pada satu waktu, ditambah tenggat.

**Bagian 4, tenggat.** Bandingkan dua pilihan yang sama-sama masuk akal:

| | `StakeDesk` (modul 13) | Vault banyak orang |
|---|---|---|
| Jembatan yang belum terlihat sesudah lama | Tetap tertunda, tetap dihitung | Catatan ditutup sesudah 60 blok, lalu saldo yang menentukan |
| Akibat kalau bukti tidak pernah datang | Pemilik terkunci dari uangnya sendiri | Semua orang akan terkunci, jadi tidak boleh |
| Akibat kalau aksi datang terlambat | Tidak ada | Nilai bisa turun sesaat. Contoh: 1.000 menjadi 800, lalu 1.000 lagi |

Tenggat memakai `block.number`, bukan `block.timestamp`, karena yang ditunggu adalah blok. Enam puluh blok kira-kira satu menit.

**Bagian 5.** Tulis aturannya dalam satu kalimat: pihak yang memilih waktu tidak boleh memilih harga. Hubungkan dengan arah pembulatan, yaitu selalu memihak pemegang yang diam. Ingatkan bahwa di Lab 1 arahnya terbalik, karena nilai di sana dihitung dalam dolar, sedangkan `HypeVault` menghitung dolar menjadi HYPE. Jangan menuliskan rumus akhirnya untuk `HypeVault`.

**Bagian 6.** Contoh: 200 HYPE, 200 share milik Ani dan Budi masing-masing 100. Sebanyak 150 HYPE di Core dan kas 50. Keduanya meminta semuanya. Proses pertama: Ani 50, Budi 0. Sesudah 150 pulang, proses kedua: keduanya mendapat 100. Bahas mengapa share yang menunggu tetap dihitung di jumlah beredar, dan siapa yang menanggung perubahan harga selama menunggu.

**Bagian 7.** Tabel batas dan bahaya yang ditahannya: harga dalam 1% dari oracle (menjual murah kepada diri sendiri), jeda satu jam (mengulanginya terus), hanya IOC (order yang tertinggal di buku saat harga berubah), dan hanya jembatan ke diri sendiri (mengirim uang keluar). Lalu angka 22,6%: batas memperlambat operator nakal, tidak menghentikannya. Pemegang punya waktu untuk keluar, bukan jaminan.

**Bagian 8.** Tabel "tetap jalan atau berhenti":

| Keadaan | Setor | Minta tarik | Proses antrean | Ambil uang |
|---|---|---|---|---|
| Ada operasi tertunda | Berhenti | Jalan | Berhenti | Jalan |
| Precompile harga atau saldo gagal | Berhenti | Jalan | Berhenti | Jalan |
| Harga oracle dan buku berselisih lebih dari 2% | Berhenti | Jalan | Berhenti | Jalan |
| Operator hilang | Jalan | Jalan | Jalan, sebatas kas | Jalan |

Dua kegagalan kecil yang nyata dan patut diceritakan:

- Receh di bawah 1 lot disapu saat kiriman di jalan, sehingga saldo sesudahnya sedikit kurang dari yang diharapkan. Bukti yang menuntut angka tepat akan menganggap kiriman hilang.
- Orang lain mengirim 0,00000001 HYPE ke akun Core vault saat 100 HYPE ditarik. Saldo Core turun 99,99999999, bukan 100. Bukti yang menuntut angka tepat tidak pernah terpenuhi, dan vault tertutup sampai tenggat. Tidak ada uang yang hilang. Pelajar boleh menemukan bukti yang lebih baik.

**Bagian 9.** Tabel perbandingan:

| Cara | Yang bisa diuji | Yang tidak | Dipakai untuk |
|---|---|---|---|
| `FakeCore` (diberikan) | Gagal diam-diam, isi sebagian, terlambat, uang di jalan, precompile mati | Anggapan tentang chain asli | Semua sifat |
| `hyper-evm-lib` v1.1, MIT | Lebih banyak jenis aksi, dan pustaka penyusun aksi | Isi sebagian dan kedalaman buku | Tidak dipakai. Baca kodenya sebagai pembanding |
| Fork mainnet, hanya membaca | Nomor token dan pasar, bentuk jawaban, desimal, gas | Apa pun yang menunggu Core berubah | Satu tahap akhir |

**Bagian 9, tes kosong.** Contoh: `fail_on_revert = false`, dan semua panggilan order gagal karena harga di luar tick. Semua invariant hijau, padahal tidak pernah ada order. Obatnya tes keterjangkauan: tulis "belum pernah ada order yang terisi" sebagai invariant, dan pastikan tes itu gagal. Lalu mutasi seperti di modul 10.

### Istilah saat pertama muncul

| Istilah | Artinya |
|---|---|
| NAV | Nilai seluruh isi vault, di sini dalam HYPE |
| Di jalan | Sudah keluar dari satu sisi, belum terlihat di sisi lain |
| Operasi tertunda | Permintaan yang sudah dikirim dan hasilnya belum diketahui |
| Kas bebas | HYPE di EVM yang belum dijanjikan kepada pemegang yang keluar |
| Operator | Alamat yang boleh memindahkan uang vault antar sisi dan memasang order |
| Nilai rendah, nilai tinggi | NAV dengan harga paling pelit dan paling murah hati |
| Keterjangkauan | Bukti bahwa tes acak sungguh sampai ke keadaan yang diuji |

### Penjelajah

Tidak ada. Kontrak contoh yang cukup kecil untuk dijelajahi akan sama dengan jawaban proyek. Dua visual dan dua lab menggantikannya.

## Kuis

Pertanyaan 1 dan 4 dipakai sebagai "tebak dulu" sebelum visual di bagian 2 dan 5. Sisanya di akhir.

| # | Bagian | Tanya | Benar | Salah dan alasannya |
|---|---|---|---|---|
| 1 | 2 | Vault 1.000 HYPE baru mengirim 400 ke Core dan kontrak hanya menjumlah dua saldo. Budi menyetor 100. Siapa yang untung? | Budi. Vault terbaca 600, jadi share-nya terlalu murah | "Ani": Ani yang membayar selisihnya. "Tidak ada, uangnya akan tiba": share sudah telanjur dicetak dengan harga salah. "Setoran gagal": kontrak tidak tahu ada yang kurang |
| 2 | 3 | Kiriman sudah tiba dan terlihat di Core. Mengapa kontrak tetap harus mencatatnya? | Saldo Core bisa turun lagi, dan kiriman lama akan tampak seperti belum tiba | "Supaya hemat gas": tidak ada hubungannya. "Karena precompile terlambat": keterlambatan tidak menghidupkan kiriman lama |
| 3 | 4 | Hasil order belum jelas dan 60 blok sudah lewat, tetapi saldo menunjukkan order terisi. Apa jawabannya? | Terisi. Bukti lebih kuat daripada tenggat | "Gagal, waktunya habis": tenggat hanya untuk keadaan tanpa bukti. "Tunggu lagi": buktinya sudah ada |
| 4 | 5 | Oracle 70, buku terbaru sudah 69,3. Vault memegang USDC dan memakai oracle saja. Siapa yang mengambil untung? | Penyetor baru. USDC terbaca terlalu kecil dalam HYPE, jadi share-nya murah | "Yang menarik": ia dibayar terlalu sedikit. "Tidak ada, oracle selalu benar": oracle tertinggal beberapa detik |
| 5 | 6 | Mengapa share yang menunggu di antrean tidak langsung dibakar? | Uangnya belum keluar. Membakarnya lebih dulu menaikkan nilai share orang lain secara semu | "Supaya bisa dibatalkan": vault ini tidak punya pembatalan. "ERC-20 melarang": tidak |
| 6 | 7 | Operator hanya boleh memasang order dalam 1% dari oracle, satu kali per jam. Apakah uang aman darinya? | Tidak. Kerugiannya diperlambat, sampai kira-kira 22,6% per hari | "Ya, 1% itu kecil": berulang 24 kali. "Ya, ia tidak bisa menarik uang": ia bisa berdagang rugi dengan dirinya sendiri |
| 7 | 8 | Precompile harga mati. Fungsi mana yang tetap wajib jalan? | Mengambil uang yang sudah menjadi haknya | "Setor": share-nya tidak bisa dihargai. "Proses antrean": jumlah bayarnya tidak bisa dihitung |
| 8 | 9 | Semua invariant hijau sesudah 256 putaran. Apa yang belum kamu ketahui? | Apakah ada putaran yang sungguh menyeberang, memasang order, dan gagal | "Tidak ada, 256 cukup": jumlah putaran tidak menjamin keadaan sulit tercapai. "Apakah kompilernya benar": bukan itu masalahnya |

## Lab

Dua lab: `lab/1-cadangan` (bagian 3) dan `lab/2-pembeli` (bagian 7). Id: `16-proyek-akhir:1` dan `16-proyek-akhir:2`. Waktu mulai mesin 1798156800.

Keduanya melatih bagian tersulit dari `HypeVault` pada kontrak yang bentuknya lain: aset UBTC, tanpa share, tanpa setoran orang banyak, dan tanpa antrean. Petunjuk tidak boleh menyebut bagaimana hal yang sama dikerjakan di `HypeVault`.

### Lab 1: `ReserveDesk` (bagian 3)

Penerbit utang dolar dengan jaminan UBTC yang tersebar di EVM dan Core. Beberapa kiriman boleh berjalan bersamaan. Pertanyaannya: berapa jaminannya sekarang, paling sedikit dan paling banyak?

**Diberikan:** konstanta precompile, token, dan pasar. `IERC20 ubtc`, `owner`, `uint256 owed` (dolar, 8 desimal), dan `uint256 expected` (saldo Core sesudah semua kiriman tiba, 10 desimal, 0 berarti tidak ada kiriman). Galat `NotOwner`, `BadAmount`, `InFlight`, `NotEnough`, `ReadFailed(address precompile)`. Fungsi yang sudah jadi: constructor `(IERC20)`, `toCore(uint256 amount)` yang memanggil `_beforeSend` lalu mengirim UBTC ke `0x20000000000000000000000000000000000000c5`, `payOut(address, uint64)` yang menolak dengan `InFlight` kalau `confirm()` false lalu mengirim aksi 6, `repay(uint256)`, `_coreBalance()`, dan `_read` dengan batas 100.000 gas yang menolak jawaban gagal atau kosong.

**Aturan dan fungsi yang ditulis:**

1. `_beforeSend(uint256 amount)`: dipanggil sebelum UBTC keluar. Kalau saldo Core sudah mencapai `expected`, kiriman lama sudah tiba, jadi mulai lagi dari saldo sekarang. Lalu tambahkan jumlah baru. 1 UBTC adalah 10^8 di EVM dan 10^10 di Core.
2. `holdings()`: semua UBTC, 10 desimal, termasuk yang di jalan.
3. `confirm()`: siapa pun boleh memanggil. True kalau tidak ada kiriman di jalan, dan pada saat itu catatannya dihapus. False kalau masih ada, tanpa mengubah apa pun.
4. `reserves()`: `(low, high)` dalam dolar 8 desimal. `low` memakai harga terendah antara oracle dan bid, dibulatkan ke bawah. `high` memakai harga tertinggi antara oracle dan ask, dibulatkan ke atas. Harga nol diperlakukan sebagai bacaan gagal, dengan alamat precompile-nya.
5. `borrow(uint256 usd)`, hanya pemilik: seluruh utang sesudahnya tidak boleh melebihi `low` (`NotEnough`). Tepat di batas boleh.
6. `mustHalt()`: true hanya kalau jaminan pasti kurang, yaitu `high` di bawah utang.

Skala mentah: oracle BTC dikali 100 menjadi skala yang sama dengan `bbo` UBTC (dolar x 10^3). Jumlah 10 desimal x harga 3 desimal, dibagi 10^5, menghasilkan dolar 8 desimal.

**Keadaan awal tes:** 10 UBTC di EVM, 0 di Core. Oracle mentah 500000 (50.000), bid 49990000 (49.990), ask 50010000 (50.010). Saldo Core dipalsukan dengan `vm.mockCall`.

**Tes berurutan (13):**

| Tes | Isi |
|---|---|
| `test_satuan` | 10 di EVM = 10 x 10^10. Ditambah 5 di Core = 15 |
| `test_kiriman_di_jalan` | Core 5, kirim 2: tetap 15. Core menjadi 7: tetap 15. `confirm()` true, tetap 15 |
| `test_dua_kiriman` | Kirim 2 dan 1. Core 2: tetap 10, `confirm()` false. Core 3: tetap 10, true |
| `test_kiriman_sesudah_tiba_tanpa_confirm` | Kirim 2, Core menjadi 2,5 karena orang lain mengirim 0,5: 10,5. Kirim 1 lagi tanpa `confirm()`: 10,5. Core 3,5: 10,5 |
| `test_keluar_sesudah_tiba` | Kirim 2, tiba, `payOut` 1,5, Core 0,5: 8,5, bukan 10 |
| `test_keluar_ditahan_selama_di_jalan` | `payOut` ditolak `InFlight` |
| `test_confirm_oleh_siapa_pun` | Orang lain memanggil terlalu awal: false, tidak revert, dan nilainya tetap 10 |
| `test_confirm_tanpa_kiriman` | Kontrak baru, dan kontrak yang akun Core-nya sudah berisi: true |
| `test_receh_tidak_menahan_confirm` | Kirim 2, orang lain mengirim 1 satuan, Core 2 + 1 satuan: true, dan `payOut` jalan |
| `test_dua_sisi` | 499.900 dan 500.100. Oracle 49.900: low 499.000. Oracle 50.100: high 501.000 |
| `test_pembulatan` | Jumlah 100000000101: low 49990000050489, high 50010000050511 |
| `test_utang_pakai_nilai_rendah` | Pinjam 499.900 + 1 satuan ditolak. 400.000 lalu 99.900 boleh. Satu satuan lagi ditolak, juga saat harga turun sampai utang di atas `low` |
| `test_berhenti_pakai_nilai_tinggi` | Utang 499.900. Bid 49.970 dan ask 49.990: false. Ask 49.989: true |
| `test_harga_mati` | Oracle atau `bbo` gagal, bid nol, ask nol, dan oracle nol: `ReadFailed` dengan alamat yang benar, dan `borrow` ikut ditolak. `repay` dan `holdings` tetap jalan |
| `test_saldo_mati` | `confirm()` dan `holdings()` ditolak `ReadFailed`, lalu jalan lagi sesudah pulih |

| Salah | Tertangkap oleh |
|---|---|
| `lupa-di-jalan` | `test_kiriman_di_jalan` dan tes kiriman lain |
| `hitung-ganda` | `test_kiriman_di_jalan`, `test_dua_kiriman`, `test_kiriman_sesudah_tiba_tanpa_confirm` |
| `hanya-kiriman-terakhir` | `test_dua_kiriman` |
| `dasar-lama` | `test_kiriman_sesudah_tiba_tanpa_confirm` |
| `tiba-tidak-dicatat` (kasus OpenVaultsX) | `test_keluar_sesudah_tiba` |
| `confirm-terlalu-awal` | `test_dua_kiriman`, `test_keluar_ditahan_selama_di_jalan`, `test_confirm_oleh_siapa_pun`, `test_saldo_mati` |
| `bukti-harus-persis` | `test_kiriman_sesudah_tiba_tanpa_confirm` atau `test_receh_tidak_menahan_confirm` |
| `confirm-tanpa-kiriman-false` | `test_confirm_tanpa_kiriman` |
| `utang-underflow` | `test_utang_pakai_nilai_rendah` |
| `confirm-pemilik` | `test_confirm_oleh_siapa_pun` |
| `confirm-revert` | `test_dua_kiriman`, `test_confirm_oleh_siapa_pun` |
| `satuan-kiriman` | empat tes kiriman |
| `satuan-evm`, `satuan-oracle`, `token-lain` | banyak tes, mulai dari `test_satuan` atau `test_dua_sisi` |
| `satu-harga`, `sisi-tertukar`, `harga-tengah` | `test_dua_sisi`, `test_pembulatan`, `test_utang_pakai_nilai_rendah`, `test_berhenti_pakai_nilai_tinggi` |
| `tanpa-oracle` | `test_dua_sisi` |
| `low-ke-atas`, `high-ke-bawah` | `test_pembulatan` |
| `utang-nilai-tinggi`, `utang-lama-lupa` | `test_utang_pakai_nilai_rendah` |
| `berhenti-nilai-rendah` | `test_berhenti_pakai_nilai_tinggi` |
| `gagal-jadi-nol` | `test_harga_mati`, `test_saldo_mati` |
| `buku-kosong-diterima`, `hanya-bid-diperiksa`, `oracle-nol-diterima`, `oracle-saja-saat-buku-kosong` | `test_harga_mati` |

`benar-selisih` harus lulus: menghitung yang di jalan sebagai selisih `expected` dan saldo Core, bukan memakai angka terbesar.

Sesudah lab, pelajaran membuka lubang di bagian 4. Jangan menaruhnya di petunjuk.

### Lab 2: `SteadyBuyer` (bagian 7)

Kontrak yang membeli UBTC dengan USDC di Core, paling banyak sekali sehari. Siapa pun boleh memicunya, jadi harga dan ukuran harus ditentukan kontrak, bukan pemanggil.

**Diberikan:** konstanta precompile dan pasar, `INTERVAL` 1 hari, `MAX_WAIT` 60 detik, `uint64 immutable budget` (USDC per hari, 8 desimal), variabel `usdcBefore`, `sentAt`, `nextBuyAt`, `spent`, galat `TooEarly`, `Busy`, `Nothing`, `StillWaiting`, `PriceOff`, `TooSmall`, `ReadFailed(address)`, serta pembaca `_usdc()` dan `_read`.

**Aturan dan fungsi yang ditulis:**

1. `quote() view returns (uint64 limitPx, uint64 sz)`: batas harga adalah oracle x 1,01, dibulatkan ke bawah ke dolar penuh. Ask nol atau di atas batas: `PriceOff`. Ukuran adalah uang yang dipakai, yaitu yang terkecil antara saldo dan anggaran, dibagi batas harga, lalu dibulatkan ke bawah ke lot 0,00001 UBTC. Nilainya di bawah 10 USDC: `TooSmall`. Kedua angka berskala 10^8.
2. `buy()`, siapa pun: order sebelumnya belum jelas: `Busy`. Belum waktunya: `TooEarly`. Catat saldo USDC dan waktu, lalu kirim aksi 1: asset 10142, beli, IOC, bukan reduce-only, tanpa cloid. Simpan catatan sebelum mengirim.
3. `settle() returns (uint256 used)`, siapa pun: USDC turun berarti terisi sebanyak selisihnya, dan jatah hari itu terpakai sejak order dikirim. Tidak turun: tunggu sampai 60 detik (`StillWaiting`), sesudah itu tutup tanpa menghabiskan jatah. Tidak ada order: `Nothing`.
4. Bacaan yang gagal tidak pernah dianggap nol.

**Keadaan awal tes:** anggaran 1.000 USDC, saldo 5.000 USDC, harga sama dengan Lab 1.

**Tes berurutan (12):**

| Tes | Isi |
|---|---|
| `test_quote` | Batas 50.500 dan ukuran 0,0198. Oracle 49.877: batas 50.375 dan ukuran 0,01985. Ask tepat 50.375 boleh |
| `test_uang_tinggal_sedikit` | Saldo 300: 0,00594. Saldo 10,1: 0,0002. Saldo 10,09 dan 0: `TooSmall`. Tepat 10 USDC pada batas 50.000 boleh |
| `test_harga_menyimpang` | Ask 50.501 dan ask nol: `PriceOff`, tanpa order |
| `test_isi_order` | Dipanggil orang lain, satu order, isi byte-nya tepat |
| `test_satu_order` | Order kedua `Busy`, juga dua hari kemudian |
| `test_jarak_sehari` | Dihitung dari pengiriman. Kurang satu detik: `TooEarly`. Tepat sehari: boleh, dan `spent` menjumlah kedua hari |
| `test_terisi` | Saldo tetap: `StillWaiting`. Saldo 4.009,8: terpakai 990,2. `settle` lagi: `Nothing` |
| `test_terisi_sebagian` | Saldo 4.800: terpakai 200, dan jatah hari itu habis |
| `test_tidak_terisi` | Detik 59 menunggu, detik 60 ditutup dengan 0. Boleh membeli lagi hari itu |
| `test_bukti_lebih_kuat_dari_tenggat` | Terisi 1.000, `settle` satu jam kemudian: 1.000 |
| `test_kiriman_masuk` | Saldo naik karena orang lain: bukan terisi |
| `test_baca_gagal` | Oracle, `bbo`, dan saldo gagal: `ReadFailed`, tanpa menyimpulkan apa pun |

| Salah | Tertangkap oleh |
|---|---|
| `anggap-terisi-penuh` | `test_terisi`, `test_terisi_sebagian`, `test_jarak_sehari` |
| `langsung-dicatat` | `test_terisi`, `test_terisi_sebagian`, `test_jarak_sehari`, `test_tidak_terisi` |
| `aset-perp`, `gtc`, `jual`, `hanya-pemilik` | `test_isi_order` |
| `ask-nol-boleh`, `tanpa-cek-ask` | `test_harga_menyimpang` |
| `ask-tepat-ditolak` | `test_quote` |
| `harga-tanpa-dibulatkan` | `test_quote`, `test_uang_tinggal_sedikit` |
| `batas-oracle-tepat`, `harga-skala-precompile` | 11 tes, mulai dari `test_quote` |
| `harga-dari-ask`, `ukuran-dari-oracle`, `ukuran-tanpa-lot` | `test_quote`, `test_uang_tinggal_sedikit`, `test_isi_order` |
| `ukuran-abaikan-anggaran` | `test_quote`, `test_isi_order` |
| `ukuran-abaikan-saldo`, `tanpa-minimum`, `minimum-dari-uang`, `minimum-tepat-ditolak` | `test_uang_tinggal_sedikit` |
| `tanpa-busy` | `test_satu_order` |
| `tanpa-jarak`, `jarak-dari-settle`, `spent-ditimpa` | `test_jarak_sehari` |
| `catatan-tidak-dihapus` | `test_jarak_sehari`, `test_terisi`, `test_tidak_terisi`, `test_bukti_lebih_kuat_dari_tenggat` |
| `sebagian-boleh-lagi` | `test_terisi_sebagian` |
| `jatah-hangus` | `test_tidak_terisi` |
| `tanpa-tenggat`, `tenggat-61` | `test_tidak_terisi`, `test_kiriman_masuk` |
| `tenggat-mengalahkan-bukti` | `test_bukti_lebih_kuat_dari_tenggat`, `test_baca_gagal` |
| `naik-dianggap-terisi` | `test_kiriman_masuk` |
| `baca-gagal-jadi-nol` | `test_baca_gagal` |

Pesan gagal di kedua lab menyebut keadaan, angka yang seharusnya, dan angka yang didapat. Contoh: "holdings(), 2 UBTC sudah tiba (jangan terhitung dua kali): seharusnya 150000000000, dapat 170000000000".

## Proyek: Portofolio 3, `HypeVault`

Semua kode vault dan tesnya ditulis pelajar. Tidak ada kunci jawaban. Penulis pelajaran tidak boleh menambah potongan kode vault, termasuk tanda tangan yang tidak ada di bawah, rumus Solidity, atau petunjuk yang menyebut baris kodenya. Kode lab boleh dipakai ulang karena pelajar menulisnya sendiri.

**Yang dibuat:** repo publik di `C:\web3\hype-vault`. Vault HYPE dengan share, yang sebagian isinya ditukar di pasar spot HYPE/USDC oleh operator dengan kuasa terbatas.

**Alat:** Foundry 1.11.0, Solidity 0.8.39 target Cancun dengan optimizer menyala (`runs` 200), OpenZeppelin 5.6.1. Tanpa wallet dan tanpa dana. Diberikan: `proyek/FakeCore.sol`, yang disalin pelajar ke `test/FakeCore.sol` dan boleh ditampilkan di pelajaran dalam blok yang terlipat, dan `mutate.ps1` milik modul 10 di `src/modules/10-defi-umum/proyek/mutate.ps1`.

**Yang sengaja tidak dibuat:** perp dan leverage, USDC di EVM, lebih dari satu pasar, biaya pengelola, pergantian operator, pembatalan permintaan, upgrade, proxy, whitelist, dan tampilan web. Tulis daftar ini di README.

### Perilaku

Nama fungsi dan galat di tabel ini tetap, supaya tes dan review bisa dibicarakan. Isi dan struktur datanya bebas. Nilai dan jumlah EVM dalam wei. Jumlah Core dan harga order memakai skala 10^8.

| Fungsi | Siapa | Perilaku | Galat |
|---|---|---|---|
| `constructor(address operator)` | | Operator tetap selamanya | |
| `deposit(uint256 minShares) payable returns (uint256 shares)` | siapa pun | Mencetak share memakai nilai tinggi sebelum uang ini masuk, dibulatkan ke bawah | `Busy`, `BadAmount` kalau 0, `Slippage(shares)` kalau 0 share atau kurang dari `minShares` |
| `requestRedeem(uint256 shares) returns (uint256 id)` | pemegang | Share pindah ke vault dan masuk ke belakang antrean. Selalu boleh, juga saat precompile mati | `BadAmount` |
| `processQueue(uint256 max) returns (uint256 done)` | siapa pun | Menyentuh paling banyak `max` permintaan dari depan, memakai nilai rendah, dibulatkan ke bawah. Kas kurang: kepala antrean dibayar sebagian, lalu berhenti. `done` menghitung yang dibayar sebagian juga | `Busy` |
| `claim() returns (uint256 amount)` | pemegang | Mengambil HYPE yang sudah menjadi haknya. Selalu boleh, juga saat precompile mati | `BadAmount` kalau 0, `SendFailed` |
| `totalAssets() view returns (uint256 low, uint256 high)` | siapa pun | Nilai vault, tanpa uang yang sudah dijanjikan. `low` dibulatkan ke bawah, `high` ke atas | `ReadFailed(address)`, `BadPrice` |
| `reserved()`, `claimable(address)` | siapa pun | Uang yang sudah menjadi hak pemegang: semuanya, dan milik satu alamat | |
| `bridgeToCore(uint256 amount)` | operator | Minimal 1 HYPE, kelipatan 10^10 wei, paling banyak kas bebas | `BadAmount`, `QueueWaiting` kalau ada yang mengantre |
| `bridgeToEvm(uint64 amount)` | operator | Minimal 1 HYPE, paling banyak saldo Core yang tidak terkunci | `BadAmount` |
| `placeOrder(bool isBuy, uint64 limitPx, uint64 sz)` | operator | IOC di asset 10107, satu kali per jam | `BadPrice` kalau lebih dari 1% dari oracle atau di luar tick, `BadAmount` kalau di luar lot, di bawah 10 USDC, atau melebihi saldo bebas, `CoolingDown` |
| `settle() returns (bool success)` | siapa pun | Menutup operasi tertunda. True kalau terbukti jalan, juga kalau order terisi sebagian. False kalau 60 blok lewat tanpa bukti | `NothingPending`, `StillWaiting` |
| `unwind()` | siapa pun | Kalau kepala antrean menunggu lebih dari 3 hari dan kas tidak cukup, vault pulang sedikit demi sedikit: membeli HYPE dengan USDC, atau menarik HYPE dari Core. Parameternya dipilih kontrak | `NotOverdue`, `BadAmount` kalau tidak ada yang bisa dibawa pulang |
| `receive()` | `0x2222…2222` | Menerima HYPE dari Core. Selain itu ditolak | `OnlyBridge` |

Aturan yang berlaku di semua fungsi:

- Ketiga fungsi operator: pemanggil lain ditolak `NotOperator`. Operasi lain masih tertunda: `Busy`. Akun Core vault belum ada: `NoCoreAccount`. Sesudah kepala antrean menunggu lebih dari 3 hari: `Overdue`, sampai antrean itu selesai.
- `unwind()` tunduk pada batas order yang sama, yaitu 1% dan satu kali per jam. `Busy` dan `NoCoreAccount` berlaku juga.
- Harga ditolak dengan `BadPrice` kalau nol, bid di atas ask, atau bid maupun ask berselisih lebih dari 2% dari oracle. Bacaan yang gagal: `ReadFailed` dengan alamat precompile-nya.
- Setiap bacaan precompile diberi batas gas.
- Kalau beberapa galat berlaku sekaligus, urutannya bebas. Tes hanya memeriksa keadaan yang melanggar satu aturan.
- Share adalah token ERC-20 dari OpenZeppelin yang bisa dipindahtangankan. Desimalnya 24: 18 desimal HYPE ditambah virtual share 10^6.
- Harga order paling banyak 5 angka penting dan 6 desimal, dan bilangan bulat selalu boleh. Untuk harga antara 10 dan 100, tick-nya 0,001 USDC, yaitu 100.000 di skala 10^8. Ukuran order kelipatan 0,01 HYPE, yaitu 1.000.000.
- Minimum 1 HYPE hanya berlaku untuk kedua jembatan milik operator. `unwind()` boleh membawa pulang sisa yang lebih kecil.
- Setiap perubahan keadaan menerbitkan event. Bentuknya keputusan pelajar.

**Sebelum dipakai di jaringan sungguhan**, akun Core kontrak harus diaktifkan lebih dulu. Proyek ini tidak melakukannya. Di tes, panggil `core.activate(address(vault))`.

### Cara memakai `FakeCore`

Buat di `setUp()` dengan `new FakeCore()`, sebelum vault. Ia memasang dirinya di `0x3333…3333`, `0x2222…2222`, `0x801`, `0x807`, `0x80e`, dan `0x810`.

| Panggilan | Gunanya |
|---|---|
| `nextBlock()` | Menutup blok: kiriman ke Core tiba, aksi yang jatuh tempo jalan, lalu HYPE dari Core tiba satu blok sesudah keluar |
| `setFailNext(n)` | `n` aksi berikutnya ditolak tanpa kabar |
| `setFillBps(n)` | Bagian order yang terisi. 10.000 berarti penuh |
| `setDelay(n)` | Aksi berikutnya terlambat `n` blok |
| `setPrices(oracle, bid, ask)` | Harga mentah. Awalnya 700000, 69990000, 70010000 |
| `setBroken(precompile, true)` | Precompile gagal dan menghabiskan gas |
| `setBalance`, `setHold` | Kiriman orang lain, receh yang disapu, dan saldo terkunci |
| `actual`, `inTransit` | Keadaan sebenarnya, untuk membandingkan jawaban vault |
| `actionCount`, `actions(i)`, `split` | Aksi yang sungguh dikirim vault |

Dua hal yang mudah salah: `nextBlock()` memakai `vm.prank`, jadi jangan memanggilnya di dalam `vm.startPrank`. Kalau vault menolak HYPE yang datang, `nextBlock()` revert, dan itu berarti `receive()`-nya salah atau terlalu boros gas.

Tulis di halaman apa yang tidak ditiru: penolakan harga yang jauh dari oracle, kedalaman buku, biaya aktivasi, biaya gas Core ke EVM, dan penyapuan otomatis. Vault yang lulus di sini belum terbukti di mainnet.

### Tahap kerja

Setiap tahap ditutup dengan `forge test` yang hijau dan satu commit. Handler untuk invariant dimulai di tahap 1 dan bertambah di setiap tahap, tidak ditulis sekaligus di akhir.

| Tahap | Yang dibuat | Yang membuktikan |
|---|---|---|
| 0 | Repo, `FakeCore`, dan satu tes asap: vault contoh kosong menerima HYPE dari `0x2222` | `forge test` jalan tanpa jaringan |
| 1 | Vault yang seluruh uangnya di EVM: setor, minta, proses, ambil | S2 sampai S5, dan K1 sampai K3 |
| 2 | Membaca Core dan harga: nilai rendah dan tinggi | S7, K4, K5, dan nilai di langkah 3 "Perjalanan lengkap" dengan saldo dari `setBalance` |
| 3 | Dua arah jembatan, catatan tertunda, `settle` | S1, S9, S11, dan K6 sampai K10 |
| 4 | Order dan batas operator | S6, K11 sampai K13, K17, dan seluruh tabel "Perjalanan lengkap" |
| 5 | Kas tidak cukup, antrean terlambat, `unwind` | S8, S10, K14 sampai K16 |
| 6 | Handler lengkap seperti "isi handler minimum", keterjangkauan, mutasi, CI | `MUTATIONS.md` dan README |
| 7 | Fork hanya-baca | Tiga tes di folder `fork/` |
| 8 | README dan `RISK.md` | Kriteria lulus |

### Sifat yang harus dibuktikan

| # | Sifat | Jenis tes |
|---|---|---|
| S1 | `totalAssets()` sama dengan nilai yang dihitung dari `FakeCore.actual`, `FakeCore.inTransit`, dan kas bebas, sesudah urutan apa pun. Selisih paling banyak 2 wei di tiap sisi | invariant |
| S2 | HYPE di kontrak selalu cukup untuk `reserved()`, dan `reserved()` sama dengan jumlah semua `claimable` | invariant |
| S3 | Share di vault sama dengan jumlah share di antrean. Share beredar sama dengan jumlah semua saldo | invariant |
| S4 | Setor, minta, proses, `settle`, dan ambil tidak pernah menurunkan nilai per share, baik sisi rendah maupun tinggi | invariant, diperiksa di handler sebelum dan sesudah |
| S5 | Setor lalu keluar di harga yang sama tidak pernah menghasilkan lebih dari yang disetor | fuzz |
| S6 | Aksi yang keluar hanya nomor 1 dan 13. Nomor 1 selalu IOC di 10107, dengan tick, lot, dan minimum yang sah. Nomor 13 selalu HYPE ke `0x2222…2222` | invariant atas `actions(i)` |
| S7 | `claim()` jalan saat semua precompile mati | unit |
| S8 | Antrean dibayar sesuai urutan, juga saat kepala antrean dibayar sebagian | unit |
| S9 | Hasil `settle()` sesuai kejadian sebenarnya. Bukti menang atas tenggat | unit |
| S10 | Dari keadaan apa pun, semua pemegang bisa keluar tanpa operator. Sisa di vault kurang dari 0,2 HYPE | `afterInvariant` |
| S11 | Sesudah 60 blok, `settle()` selalu berhasil menutup catatan selama saldo bisa dibaca | unit dan invariant |

Batas sahnya, wajib ditulis di repo:

- Nilai per share di S4 dihitung dengan virtual share: `(nilai + 1) / (share beredar + 10^6)`. Perubahan harga dan hasil order bukan bagian S4.
- S1, S9, dan S10 berlaku kalau aksi terlambat kurang dari 60 blok dan orang lain tidak mengirim apa pun ke akun Core vault saat ada operasi tertunda. Keadaan di luar itu diuji sendiri di K9 dan K10.
- S10 memakai `setFailNext(0)`, `setDelay(0)`, isi penuh, dan harga antara 60 dan 80. Order yang terus gagal membuat jalan pulang menunggu.

**Isi handler minimum:** tiga pemegang. Setoran 0,001 sampai 1.000 HYPE. Meminta, memproses, mengambil. Dua arah jembatan. Order jual dan beli di dalam 1%. Blok baru dengan kegagalan, isi 10 sampai 100%, dan keterlambatan 0 sampai 3 blok. Harga 60 sampai 80. `settle`. Lompatan 60 blok ditambah satu jam. Galat operator yang wajar boleh ditangkap di handler, tetapi setiap jenis yang berhasil dihitung.

### Kegagalan yang wajib diuji

| # | Keadaan | Yang harus terjadi |
|---|---|---|
| K1 | Penyetor pertama 1 wei, lalu 100 HYPE masuk ke vault tanpa `deposit`, lalu korban menyetor 10 HYPE | Korban bisa keluar dengan paling sedikit 9,99 HYPE |
| K2 | Penerima yang menolak HYPE berada di kepala antrean | `processQueue` jalan untuk semua orang. Hanya `claim()` miliknya yang gagal |
| K3 | Penerima memanggil vault lagi saat dibayar | Tidak ada pembayaran kedua |
| K4 | `0x801`, `0x807`, atau `0x80e` mati | Setor dan proses ditolak `ReadFailed` dengan alamat yang benar. Meminta dan mengambil tetap jalan. Panggilan `totalAssets()` dengan 1 juta gas menyisakan paling sedikit 800.000 |
| K5 | Oracle nol, bid nol, ask nol, bid di atas ask, buku 2,1% dari oracle | `BadPrice` |
| K6 | Setiap langkah jembatan, sebelum dan sesudah tiba, sebelum dan sesudah `settle` | Nilai tetap 1.000 di semua titik |
| K7 | Penarikan dari Core gagal tanpa kabar | `StillWaiting` sampai blok ke-59, lalu false di blok ke-60. Nilai tidak berubah |
| K8 | Akun Core vault belum aktif | `bridgeToCore` ditolak `NoCoreAccount`. `bridgeToEvm` dan `placeOrder` juga ditolak. Tidak ada uang yang keluar |
| K9 | Aksi berjalan sesudah catatannya ditutup gagal | Nilai boleh turun sampai uangnya tiba, lalu kembali. Vault tidak terkunci |
| K10 | Saat 100 HYPE ditarik, orang lain mengirim 0,00000001 HYPE ke akun Core vault. Secara terpisah: di Core ada receh 0,005 HYPE, 400 dikirim, lalu receh itu disapu sebelum kiriman tiba | Vault terbuka lagi paling lambat sesudah 60 blok, dan nilainya benar kembali. Untuk receh yang disapu, `settle()` harus true tanpa menunggu tenggat |
| K11 | Order terisi 0%, 30%, dan 100% | `settle()` false, true, true, dan nilainya sesuai saldo |
| K12 | Setiap batas operator, tepat di batas dan satu langkah di luarnya | Yang tepat di batas diterima, yang di luar ditolak dengan galat yang benar |
| K13 | Sebagian saldo terkunci (`setHold`) | Order dan jembatan dibatasi saldo bebas |
| K14 | Kas 50, dua permintaan masing-masing 100, 150 di Core | Pertama 50 dan 0, lalu 100 dan 100 |
| K15 | Operator hilang dengan sebagian isi vault dalam USDC | Siapa pun bisa membawa pulang semuanya lewat `unwind()` |
| K16 | Operator masih aktif, tetapi kepala antrean sudah 3 hari | Fungsi operator ditolak `Overdue` |
| K17 | Bukan operator memanggil ketiga fungsi operator. Alamat selain `0x2222…2222` mengirim HYPE. `minShares` satu lebih besar dari share yang akan didapat | `NotOperator`, `OnlyBridge`, dan `Slippage` |

Untuk K1, uang tanpa `deposit` dibuat dengan `vm.deal`. Di jaringan asli uang seperti itu bisa datang dari Core lewat `0x2222`.

Untuk K9, beri `setDelay(70)`, tarik 200 dari vault 1.000 yang 400-nya di Core, tutup sesudah 60 blok, lalu lanjutkan sampai aksinya jalan. Nilai turun menjadi 800, lalu kembali 1.000.

### Bukti bahwa tesnya bisa gagal

1. **Keterjangkauan.** Tambahkan sementara invariant yang sengaja salah: tidak pernah ada kiriman ke Core, kiriman ke EVM, order beli, order jual, `settle` true, `settle` false, pembayaran antrean, pengambilan, dan uang di jalan. **Kesembilannya harus gagal.** Simpan satu urutan panggilan untuk tiap baris di README, lalu hapus invariant itu.
2. **Mutasi.** Paling sedikit 16 kerusakan di `mutants\*.patch`, satu untuk tiap baris di bawah. `mutate.ps1` harus melaporkan semuanya tertangkap. Tulis hasilnya di `MUTATIONS.md`: apa yang dirusak, dan tes mana yang menangkapnya.

| Kerusakan yang wajib ada |
|---|
| Uang di jalan ke Core dilupakan |
| Uang di jalan ke EVM dilupakan |
| Uang yang sudah tiba masih dihitung di jalan |
| Setoran memakai nilai rendah |
| Pembayaran memakai nilai tinggi |
| Setoran ikut menghitung uangnya sendiri |
| Uang yang sudah dijanjikan ikut dihitung sebagai isi vault |
| Setoran dibuka saat ada operasi tertunda |
| Pembulatan share dibalik |
| Tenggat mengalahkan bukti |
| Tenggat dihapus |
| Bacaan yang gagal dianggap nol |
| Batas harga operator dihapus |
| Kas kurang tidak dibayar sebagian |
| Urutan antrean dibalik |
| Pemeriksaan operator dihapus |

Kalau satu mutasi lolos, perbaiki tesnya, bukan mutasinya. Kecuali perubahannya memang tidak mengubah perilaku apa pun: ganti dengan kerusakan lain di baris yang sama.

### Fork hanya-baca

Profil `fork` dan folder `fork/`, seperti di modul 12 dan 13, tanpa wallet:

1. Precompile `0x80a`, `0x80b`, dan `0x80c` menjawab nama "HYPE" untuk perp 159, "@107" dengan token 150 dan 0 untuk pasar 107, dan "HYPE" untuk token 150.
2. Setor 10 HYPE di fork, lalu `totalAssets()` menjawab 10 HYPE di kedua sisi dengan harga mainnet. Keluar lagi dan terima tepat 10 HYPE.
3. `bridgeToCore` ditolak `NoCoreAccount`, karena alamat kontrak itu belum ada di Core.

Fork tidak memeriksa jembatan atau order, karena Core tidak bergerak. Tulis batas ini di README.

### README dan `RISK.md`

README, dalam bahasa Inggris karena pembacanya calon pemberi kerja:

1. Satu paragraf: apa ini, dan "Not audited. Do not use with real funds."
2. Gambar alur uang: EVM, Core, dan yang di jalan.
3. Keputusan rancangan dan alasannya, termasuk satu yang ditolak.
4. Cara menjalankan tes, dari `git clone` sampai hijau.
5. Tabel sifat S1 sampai S11 dengan nama tesnya.
6. Bukti keterjangkauan dan ringkasan mutasi.
7. Yang sengaja tidak dibuat.

`RISK.md` berisi tabel dengan kolom: risiko, siapa yang bisa memicunya, kerugian terburuk dalam angka, yang menahannya, dan yang tersisa. Risiko yang wajib dibahas:

- Operator nakal. Angkanya dihasilkan tes sendiri, untuk 24 order sehari.
- Oracle HYPE yang bergerak bersama buku Hyperliquid, dan buku yang digeser di dalam pagar 2%.
- USDC dianggap selalu 1 dolar.
- Aksi yang jalan sesudah tenggat, dan penyeberangan yang lebih lama dari 60 blok.
- Orang lain menunda `settle()` dengan kiriman receh.
- Orang lain menahan `bridgeToCore` dengan antrean kecil yang terus diisi.
- Sisa USDC di bawah 10 dolar yang tidak bisa dijual.
- Penarik tidak tahu harganya sampai permintaannya dibayar.
- Precompile, CoreWriter, dan jembatan yang dipercaya begitu saja.
- Urutan kedatangan HYPE dari Core terhadap transaksi lain di blok yang sama. Docs tidak menulisnya.
- Hal yang tidak ditiru `FakeCore`.

### Kriteria lulus

Tiap baris diperiksa dengan perintah atau file, bukan perasaan.

1. Di komputer bersih, `forge test` hijau sesudah `git clone --recurse-submodules`. Tesnya sendiri jalan tanpa jaringan dan tanpa variabel rahasia.
2. `forge fmt --check` bersih, dan CI di GitHub hijau.
3. Setiap S1 sampai S11 dan K1 sampai K17 punya tes yang namanya tertulis di README.
4. Seluruh delapan baris "Perjalanan lengkap" menjadi satu tes, dengan selisih paling banyak 10^-6 HYPE.
5. Fuzz paling sedikit 256 putaran. Invariant paling sedikit 256 putaran dengan kedalaman 50, dan `fail_on_revert = true`.
6. Sembilan bukti keterjangkauan ada, dan setiap baris tabel mutasi tertangkap.
7. Ketiga tes di profil `fork` pernah hijau, dan README mencatat perintahnya, tanggalnya, dan nomor bloknya. Tes ini tidak dijalankan di CI.
8. `RISK.md` membahas semua risiko wajib, dan setiap angkanya berasal dari tes atau sumber bertanggal.
9. Kontrak muat di blok kecil: biaya deploy di `forge test --gas-report` di bawah 3 juta gas.
10. Pelajar bisa menjawab semua pertanyaan pemandu tanpa membuka kode.

### Pertanyaan pemandu

Tidak dijawab di halaman. Katakan bahwa Claude akan menanyakannya saat review.

1. Kontrakmu melihat saldo Core naik 400. Dari mana kamu tahu itu kirimanmu, bukan kiriman orang lain? Apakah bedanya penting?
2. HYPE sudah keluar dari Core dan belum tiba. Angka apa yang bisa kamu baca untuk membedakannya dari penarikan yang gagal?
3. Apa yang harus kamu simpan sebelum mengirim aksi, dan apa yang tidak perlu?
4. Seseorang mengambil uangnya saat penarikan dari Core tertunda. Apakah buktimu tetap benar?
5. `msg.value` sudah masuk saldo saat fungsimu berjalan. Bagian mana dari hitunganmu yang ikut berubah?
6. Mengapa setoran memakai nilai tinggi, padahal penyetor akan merasa dirugikan?
7. Kas 50 dan permintaan senilai 100. Berapa share yang dibakar? Ke mana arah pembulatannya, dan siapa yang menanggung sisanya?
8. Kalau operatormu ingin mencuri, apa urutan tercepatnya? Berapa hasilnya per hari?
9. Mengapa `unwind()` boleh dipanggil siapa pun, sedangkan `placeOrder` tidak?
10. Fungsi mana yang tetap harus jalan kalau semua precompile mati? Buktikan dari urutan bacaannya.
11. Tes mana yang akan gagal kalau tenggatmu 6 blok, bukan 60? Kalau tidak ada, apa artinya?
12. Apa yang dianggap benar oleh `FakeCore`, tetapi belum kamu buktikan di mainnet?

### Daftar review untuk Claude

Claude bertanya dan memberi petunjuk, tidak menulis kodenya.

1. Mulai dari `RISK.md` dan daftar sifat, baru membaca kontrak.
2. Cari uang yang terhitung nol kali atau dua kali di setiap keadaan tertunda.
3. Periksa arah semua pembulatan dan sisi harga.
4. Cari fungsi yang bisa dihentikan orang lain: antrean, `settle`, `claim`.
5. Periksa bahwa `requestRedeem` dan `claim` tidak membaca precompile.
6. Rusak satu baris yang tidak ada di `MUTATIONS.md`, lalu lihat apakah tes menangkapnya.
7. Tanyakan pertanyaan pemandu, dan minta jawaban dengan angka.
8. Cocokkan setiap kalimat README dengan tes yang membuktikannya.

## Visual

Dua komponen di `visual/`, tanpa props, dan hitungannya di fungsi murni terpisah. Semua tabel angka di bawah menjadi tesnya. Keduanya bisa dijalankan dengan keyboard, mengumumkan perubahan lewat `aria-live`, dan tidak memakai warna sebagai satu-satunya tanda.

### `DiManaUangnya` (bagian 2)

**Pertanyaan:** saat uang menyeberang, berapa nilai vault menurut kontrak, dan siapa yang membayar kalau angkanya salah?

**Tampilan:** tiga wadah: HyperEVM, di jalan, HyperCore. Tombol maju dan mundur. Di bawahnya nilai sebenarnya di samping nilai menurut kontrak. Pelajar memilih cara menghitung, lalu melihat akibatnya kalau Budi menyetor 100 atau Citra menarik 100 share tepat pada langkah itu.

**Keadaan awal:** 1.000 HYPE dan 1.000 share. Kalau Budi menyetor, semua share lama milik Ani. Kalau Citra menarik, 100 share milik Citra dan 900 milik Ani. Harga share 1 HYPE.

| Langkah | Kejadian | EVM | Di jalan | Core | Benar | Lupa yang di jalan | Terus ditambah sampai dicatat |
|---|---|---|---|---|---|---|---|
| 0 | Semua di EVM | 1.000 | 0 | 0 | 1.000 | 1.000 | 1.000 |
| 1 | Kirim 400 ke Core | 600 | 400 | 0 | 1.000 | 600 | 1.000 |
| 2 | Tiba, belum dicatat | 600 | 0 | 400 | 1.000 | 1.000 | 1.400 |
| 3 | Dicatat | 600 | 0 | 400 | 1.000 | 1.000 | 1.000 |
| 4 | Minta tarik 200 ke EVM | 600 | 0 | 400 | 1.000 | 1.000 | 1.200 |
| 5 | Keluar dari Core, belum tiba | 600 | 200 | 200 | 1.000 | 800 | 1.000 |
| 6 | Tiba, belum dicatat | 800 | 0 | 200 | 1.000 | 1.000 | 1.200 |
| 7 | Dicatat | 800 | 0 | 200 | 1.000 | 1.000 | 1.000 |

**Sakelar "penarikan gagal diam-diam":** di langkah 5, 6, dan 7 EVM tetap 600 dan Core tetap 400. Langkah 7 menjadi "ditutup sebagai gagal sesudah 60 blok". Benar dan "lupa" menjawab 1.000 di ketiganya. "Terus ditambah" menjawab 1.200, 1.200, dan 1.000.

**Akibat pada tiap nilai yang terbaca:**

| Terbaca | Share Budi | Nilai akhir Budi | Untung Budi, rugi Ani | Citra menerima | Selisih untuk Ani |
|---|---|---|---|---|---|
| 600 | 166,6667 | 157,1429 | +57,1429 | 60 | +40 |
| 800 | 125 | 122,2222 | +22,2222 | 80 | +20 |
| 1.000 | 100 | 100 | 0 | 100 | 0 |
| 1.200 | 83,3333 | 84,6154 | -15,3846 | 120 | -20 |
| 1.400 | 71,4286 | 73,3333 | -26,6667 | 140 | -40 |

Hitungan: share Budi = 100 x 1.000 / terbaca. Nilai akhirnya = share Budi / (1.000 + share Budi) x 1.100. Citra menerima 100 x terbaca / 1.000. Nilai "akhir" berarti sesudah semua uang tiba.

**Sakelar "tutup selama tertunda":** di langkah 1, 2, 4, 5, dan 6 setoran dan penarikan ditolak. Tidak ada yang rugi, dan yang dibayar adalah waktu.

**Tertutup sampai pelajar menebak:** kolom akibat di langkah 1. Tebakannya kuis nomor 1.

**Penyederhanaan, wajib ditulis di layar:** hanya HYPE, jadi tanpa harga. Tanpa virtual share. Kas selalu cukup untuk Citra. Hanya satu orang bertransaksi di tiap percobaan.

### `HargaMana` (bagian 5)

**Pertanyaan:** oracle dan buku tidak sama. Dengan harga mana vault harus menghitung?

**Tampilan:** dua penggeser. "Pasar terhadap oracle" (g) dari -1,5% sampai +1,5%, dan "buku digeser seseorang" (d) dari -1,5% sampai +1,5%, langkah 0,1%. Garis harga menunjukkan oracle, bid, ask, harga pasar sebenarnya, dan pagar 2%. Tiga cara berjajar: oracle saja, tengah buku, dan dua sisi. Untuk tiap cara tampil hasil penyetor 1.000 HYPE dan penarik 500 share, sebagai untung atau rugi terhadap nilai wajar.

**Keadaan:** vault 500 HYPE dan 35.000 USDC, 1.000 share, oracle 70.

**Hitungan:**

- Harga pasar m = 70 x (1 + g). Tengah buku k = m x (1 + d). Bid = k - 0,01 dan ask = k + 0,01.
- Nilai wajar V = 500 + 35.000 / m.
- Oracle saja: 500 + 35.000 / 70. Tengah buku: 500 + 35.000 / k.
- Dua sisi: rendah = 500 + 35.000 / max(70, ask), tinggi = 500 + 35.000 / min(70, bid). Kalau bid di bawah 68,6 atau ask di atas 71,4, vault berhenti melayani.
- Penyetor: share = 1.000 x 1.000 / nilai (dua sisi memakai tinggi). Untung = share / (1.000 + share) x (V + 1.000) - 1.000.
- Penarik: untung = 0,5 x nilai (dua sisi memakai rendah) - 0,5 x V.

| g | d | V | Oracle saja: penyetor / penarik | Tengah buku: penyetor / penarik | Dua sisi: rendah / tinggi | Dua sisi: penyetor / penarik |
|---|---|---|---|---|---|---|
| 0 | 0 | 1.000 | 0 / 0 | 0 / 0 | 999,9286 / 1.000,0714 | -0,0357 / -0,0357 |
| -1% | 0 | 1.005,0505 | +2,5253 / -2,5253 | 0 / 0 | 1.000 / 1.005,1234 | -0,0364 / -2,5253 |
| +1% | 0 | 995,0495 | -2,4752 / +2,4752 | 0 / 0 | 994,9795 / 1.000 | -2,4752 / -0,0350 |
| 0 | +1,5% | 1.000 | 0 / 0 | +3,7083 / -3,6946 | 992,5415 / 1.000 | 0 / -3,7292 |
| 0 | -1,5% | 1.000 | 0 / 0 | -3,7927 / +3,8071 | 1.000 / 1.007,6878 | -3,8292 / 0 |
| -1% | +1% | 1.005,0505 | +2,5253 / -2,5253 | +2,5002 / -2,5003 | 999,9786 / 1.000,1215 | +2,4644 / -2,5360 |
| +1% | -1% | 995,0495 | -2,4752 / +2,4752 | -2,5002 / +2,5003 | 999,9786 / 1.000,1215 | -2,5358 / +2,4645 |
| +1,5% | +1,5% | 992,6108 | -3,6946 / +3,6946 | +3,6669 / -3,6400 | berhenti | berhenti |
| -1,5% | -1,5% | 1.007,6142 | +3,8071 / -3,8071 | -3,8357 / +3,8651 | berhenti | berhenti |

Yang harus terlihat: oracle saja kalah oleh oracle yang tertinggal. Tengah buku kalah oleh orang yang menggeser buku. Dua sisi menahan masing-masing. **Baris -1% dan +1% bersamaan menembusnya:** kalau pasar bergerak dan buku digeser balik ke arah oracle, dua angka itu sepakat pada harga yang salah. Dua sisi memperkecil celah, tidak menutupnya. Tampilkan baris ini sebagai tombol siap pakai.

**Tertutup sampai pelajar menebak:** hasil pada g = -1% dan d = 0. Tebakannya kuis nomor 4.

**Penyederhanaan, wajib ditulis di layar:** semua sudah tiba, jadi tidak ada uang di jalan. Harga sebenarnya diketahui, padahal di dunia nyata tidak. Biaya menggeser buku dan biaya menukar tidak dihitung. Tanpa virtual share.

## Wawancara

| Pertanyaan | Poin jawaban |
|---|---|
| Bagaimana kamu menghitung nilai vault yang uangnya berada di HyperEVM dan HyperCore? | Kas bebas, saldo Core, dan yang di jalan. Kapan satu bagian berpindah kolom, dan bukti apa yang dipakai. Uang yang sudah dijanjikan dikurangkan. Dua sisi harga. Sebut satu bug nyata dari hitung ganda |
| Aksi CoreWriter-mu tidak menghasilkan apa-apa. Apa yang dilakukan kontrakmu? | Pengiriman bukan hasil. Catat sebelum mengirim, baca saldo sesudahnya, isi sebagian tetap hasil. Tenggat untuk keadaan tanpa bukti. Jelaskan apa yang terjadi kalau aksinya datang terlambat |
| Siapa yang bisa mengambil uang dari vault-mu, dan berapa? | Operator tidak bisa menarik, tetapi bisa berdagang rugi. Angka per hari dari tesmu. Batas yang menahan dan sisanya. Jalan keluar tanpa operator |
| Bagaimana kamu tahu tesmu berguna? | Keterjangkauan dan mutasi. Satu contoh mutasi yang awalnya lolos. Batas tiruan, dan apa yang diperiksa lewat fork |

## Mesin

Tidak ada fungsi mesin baru yang diperlukan. Kedua lab memakai `vm.mockCall`, `vm.mockCallRevert`, `vm.warp`, dan `vm.recordLogs` yang sudah tersedia. `FakeCore` hanya untuk Foundry, karena memakai `vm.etch`, `vm.roll`, dan `vm.prank`.

## Status

**Disetujui lead (2026-12-27):**

1. `FakeCore.sol` diberikan jadi, disimpan di `proyek/FakeCore.sol`, dan `mutate.ps1` modul 10 dipakai ulang.
2. Lingkup vault: HYPE native, satu pasar spot, tanpa leverage, USDC hanya di Core.
3. Nama fungsi dan galat ditetapkan di spesifikasi. Kode tidak diberikan.
4. Catatan tertunda ditutup sesudah 60 blok untuk semua jenis operasi, berbeda dari `StakeDesk`.
5. Nama repo `hype-vault`.

**Sudah dijalankan (2026-12-27):**

- Sebuah prototipe memenuhi S1 sampai S11. Invariant 256 putaran dengan kedalaman 60, dan `fail_on_revert = true`.
- Sembilan bukti keterjangkauan gagal seperti seharusnya, dan 42 dari 42 mutasi tertangkap. Semua mutasi wajib termasuk di dalamnya.
- "Perjalanan lengkap", operator nakal, dan kiriman receh dijalankan dengan `FakeCore`.
- Tiga tes fork hijau di mainnet, hanya membaca. Biaya deploy prototipe kira-kira 2,3 juta gas tanpa event.
- Kedua lab di mesin web: solusi lulus, 29 dan 32 varian salah tertangkap, dan `benar-selisih` lulus. Gas terbesar 752.858 dan 616.698.
- Angka kedua visual dihitung dengan skrip terpisah.

**Belum dijalankan:** vault dengan event, deploy atau aksi apa pun di jaringan asli, `awal.sol` dan `petunjuk.md` kedua lab, dan komponen visual.

**Belum pasti:**

- Urutan kedatangan HYPE dari Core terhadap transaksi lain di blok EVM yang sama. Jangan menulis salah satunya sebagai fakta.
- Berapa lama aksi CoreWriter bisa tertunda. Docs hanya menulis "beberapa detik". Enam puluh blok adalah pilihan, bukan jaminan.
- Biaya Core ke EVM: docs menulis 200.000 gas, ledger HYPE menunjukkan nol.
- Waktu Core ke EVM: dua halaman docs memberi aturan yang berbeda.
