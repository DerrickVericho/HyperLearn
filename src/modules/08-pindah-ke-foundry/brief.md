# Brief: Pindah ke Foundry

Foundry belum terpasang di sistem. Pengguna mengizinkan Foundry v1.11.0, solc 0.8.39, dan forge-std v1.18.0 diunduh ke folder sementara (2026-12-26, tercatat di `STATUS.md`), dan semua langkah pelajaran sudah dijalankan dengan forge asli di sana, lewat PowerShell 5.1. Hasilnya ada di [Hasil uji](#hasil-uji-dengan-forge-asli).

**Belum diuji**, dan dikerjakan pengguna sendiri di modul ini: enam baris pemasangan, perubahan Path, jendela baru, unduhan solc otomatis, dan pemasangan OpenZeppelin. Pelajaran menyebutnya dengan jujur.

Draf lengkap (proyek awal, jawaban, lab browser, port algoritma pengecilan, laporan hasil):
`C:\Users\asus\AppData\Local\Temp\claude\s\539168599859\scratchpad\penulis-08-f3k9\`

Untuk menguji ulang, masuk ke `kerja` lalu jalankan `node node_modules/vitest/vitest.mjs run`. Setel `ISI=proyek` untuk memeriksa kerangka awal, bukan jawabannya.

## Tujuan

Setelah modul ini, pelajar bisa:

1. Memasang Foundry di PowerShell dan menjelaskan apa yang berubah di komputernya.
2. Menulis tes yang terbukti berguna: lulus di kontrak yang benar dan gagal di kontrak yang rusak.
3. Mengubah satu kalimat tentang kontrak menjadi fuzz test, dan membaca masukan gagal yang sudah dikecilkan.
4. Menulis handler dan invariant sendiri, lalu membuktikan bahwa pengujiannya tidak kosong.
5. Membandingkan gas sebelum dan sesudah perubahan dengan `forge snapshot`, dan membaca tata letak storage dengan `forge inspect`.
6. Menjalankan chain lokal dengan anvil, lalu men-deploy dan memanggil kontrak dengan `forge create` dan `cast`.
7. Menulis fork test terhadap WHYPE asli di HyperEVM, dan menyebut dua batasannya.

Hasil nyatanya: repo Git `hypejar` di laptop. Tesnya ditulis pelajar, dan menangkap enam versi HypeJar yang rusak. Modul 10 meminta fuzz dan invariant test untuk Portofolio 1, dan bekalnya dari sini.

Di luar cakupan, dan ke mana ditunda:

| Topik | Modul |
|---|---|
| Reentrancy, serangan, pemeriksaan keamanan | 9 |
| AMM dan invariant `x * y = k` | 10 |
| Dua jenis blok HyperEVM, harga gas, deploy ke testnet dari kerangka lengkap | 11 |
| Isi precompile dan CoreWriter, menguji kontrak yang membacanya | 12 |
| Dasar Git (commit, branch, remote) | Tidak dibahas, pelajar sudah bisa |
| `forge script`, verifikasi kontrak, keystore | Modul saat deploy publik pertama. Di sini cukup `forge create` ke anvil |
| `forge coverage`, `chisel`, symbolic test, `forge test --mutate` | Satu kalimat dengan tautan |

## Keputusan rancangan

| Pertanyaan | Keputusan | Alasan |
|---|---|---|
| Lab di browser | Satu: menulis tes yang menangkap kontrak rusak | Bisa jalan dengan mesin sekarang, tanpa cheatcode baru. Pelajar belajar idenya sebelum berurusan dengan instalasi. Kalau Foundry ditunda, bagian ini tetap terpakai |
| Lab di laptop | Tujuh tugas dalam satu proyek: tes satuan, fuzz, invariant, fork | `prank`, `expectRevert`, fuzz, dan invariant memang milik forge. Membuat tiruannya di browser berarti mengajarkan alat yang tidak ada di tempat kerja |
| Letak proyek awal | `src/modules/08-pindah-ke-foundry/proyek/` | Jangan di dalam `lab/`, karena `tes/lab.ts` menganggap setiap folder di sana sebagai lab browser |
| Kontrak latihan | HypeJar v2 (modul 5) dalam bahasa Inggris, ditambah `depositSplit`, tanpa target dan jeda | `depositSplit` memberi bug pembulatan. `saverCount` (dulu `jumlahPenabung`) memberi bug urutan panggilan. HypeJar v3 (ERC-4626) menjadi tantangan akhir |
| Alamat WHYPE | Lewat constructor, disimpan `immutable` | Di chain lokal tidak ada WHYPE. Ini juga memenuhi janji modul 5: menguji token palsu yang mengembalikan `false` |
| Cara tahu tes sudah benar | `check.ps1` menjalankan tes pelajar terhadap kontrak benar lalu enam versi rusak | Sama dengan yang dilakukan mesin lab selama ini, hanya dibalik. Tidak pernah menimpa file pelajar, karena versinya dipilih lewat variabel lingkungan `JAR` |
| `forge test --mutate` sebagai pengganti `check.ps1`? | Tidak | Docs menyebutnya masih awal, mutan yang lolos tidak membuat perintahnya gagal, dan ia memakai symlink yang bisa ditolak Windows. Disebut di akhir sebagai bacaan |
| Dependency | Hanya forge-std v1.18.0 | OpenZeppelin baru dipasang di tantangan. Perintahnya sama, jadi tidak perlu dilatih dua kali |
| Fork test | Folder dan profil sendiri: `fork/` dan `[profile.fork]` | `forge test` biasa tidak pernah menyentuh jaringan, jadi cepat dan tidak kena batas permintaan |

**Peralihan ke bahasa Inggris**, untuk pelajaran (dua kalimat): "Mulai modul ini nama fungsi, event, dan error ditulis dalam bahasa Inggris, karena begitulah kode yang akan kamu baca dan kirim di tempat kerja. HypeJar-nya sama: `setor` menjadi `deposit`, `tarik` menjadi `withdraw`, `kunci` menjadi `lock`, `bukaPada` menjadi `unlockAt`, `penabung` menjadi `saver`." Tampilkan sebagai tabel kecil. Penjelasan dan nama akun (Ani, Budi, Citra) tetap bahasa Indonesia.

## Fakta

### Instalasi

| Fakta | Sumber | Dicek |
|---|---|---|
| Foundry bisa dipasang langsung dari PowerShell, tanpa WSL. Perintah persisnya ada di bagian [Instalasi](#instalasi-di-powershell) | https://github.com/foundry-rs/book/blob/master/src/pages/introduction/installation.md | 2026-12-26 |
| Rilis stabil terbaru v1.11.0, terbit 2026-12-17. Zip Windows 132.194.494 byte | https://github.com/foundry-rs/foundry/releases/tag/v1.11.0 | 2026-12-26 |
| foundryup v2.0.0 terbit 2026-10-24, `foundryup_win32_amd64.exe` 4.340.224 byte, SHA-256 `d77a2383071e31dd5d8a70dc3168340277e260b847ab8aefa99075644d0be3a2` | https://github.com/foundry-rs/foundryup/releases | 2026-12-26 |
| foundryup menaruh semuanya di `%USERPROFILE%\.foundry`: `bin`, `versions`, `share`. Forge kemudian menambah `cache` di sana | https://github.com/foundry-rs/foundryup (`src/config.rs`, `src/install.rs`, v2.0.0) | 2026-12-26 |
| foundryup mencocokkan SHA-256 dengan catatan rilis. README v2 menyebut tanda tangan Sigstore wajib untuk rilis sejak v1.3.0-rc1. **Docs berbeda:** halaman "verifying releases" di book masih menggambarkan foundryup lama yang belum memeriksa tanda tangan | https://github.com/foundry-rs/foundryup dan https://github.com/foundry-rs/book | 2026-12-26 |
| foundryup menolak bekerja kalau `anvil`, `forge`, atau `cast` sedang berjalan | https://github.com/foundry-rs/foundryup (`src/process.rs`, v2.0.0) | 2026-12-26 |
| Windows Defender pernah menandai `forge.exe` (Januari 2024, versi nightly), dan Smart App Control pernah memblokirnya (April 2024). Keduanya sudah ditutup | https://github.com/foundry-rs/foundry/issues/6723 dan https://github.com/foundry-rs/foundry/issues/7752 | 2026-12-26 |
| `solc = "0.8.39"` membuat forge mengunduh compiler versi itu kalau belum ada | https://github.com/foundry-rs/book (config/reference/solidity-compiler) | 2026-12-26 |
| `SetEnvironmentVariable` menulis Path User ke registry. Nilai yang ditulis lewat jalur itu menjadi teks biasa, sehingga bagian seperti `%USERPROFILE%` berubah menjadi alamat lengkapnya | https://learn.microsoft.com/en-us/dotnet/api/system.environment.setenvironmentvariable dan https://learn.microsoft.com/en-us/dotnet/api/microsoft.win32.registrykey.setvalue (gabungan keduanya adalah simpulan saya) | 2026-12-26 |

### Forge

| Fakta | Sumber | Dicek |
|---|---|---|
| `evm_version` bawaan adalah `osaka`. HyperEVM memakai Cancun, jadi harus diisi sendiri | https://github.com/foundry-rs/book (config/reference/default-config) | 2026-12-26 |
| Optimizer mati kalau tidak diatur | https://github.com/foundry-rs/book (config/reference/solidity-compiler) | 2026-12-26 |
| Di chain lokal `block.timestamp` mulai dari 1, dan `block.chainid` 31337 | https://github.com/foundry-rs/book (config/reference/testing) | 2026-12-26 |
| Fungsi `test...` dengan parameter otomatis menjadi fuzz test. 256 masukan per tes, seed acak kalau tidak diatur | https://github.com/foundry-rs/book (forge/testing, config/reference/testing) | 2026-12-26 |
| `invariant_...` diperiksa sesudah setiap panggilan. Bawaan 256 run, 500 panggilan per run, dan `fail_on_revert = false` | https://github.com/foundry-rs/book (config/reference/testing) | 2026-12-26 |
| Setiap run invariant mulai lagi dari keadaan sesudah `setUp`. Waktu tidak maju sendiri kecuali diatur atau handler memanggil `vm.warp` | https://github.com/foundry-rs/book (config/reference/testing, guides/invariant-testing) | 2026-12-26 |
| `bound(x, min, max)` mengembalikan `x` apa adanya kalau sudah di dalam rentang, dan melipatnya ke dalam rentang kalau di luar | https://github.com/foundry-rs/forge-std/blob/v1.18.0/src/StdUtils.sol | 2026-12-26 |
| `vm.prank` hanya berlaku untuk satu panggilan berikutnya. `vm.expectRevert` juga | https://github.com/foundry-rs/book (reference/cheatcodes) | 2026-12-26 |
| `vm.expectRevert(bytes4)` menuntut data error persis 4 byte. Error yang membawa argumen harus ditulis dengan `abi.encodeWithSelector(...)` | https://github.com/foundry-rs/book (reference/cheatcodes/expect-revert) | 2026-12-26 |
| Pengecilan angka: coba 0, coba 1, hapus bit dari yang terbesar, lalu cari di tengah. Diulang sampai tidak ada yang bisa dikecilkan | https://github.com/foundry-rs/foundry/blob/v1.11.0/crates/forge/src/symbolic_minimizer.rs (`minimize_uint`) | 2026-12-26 |
| Pengecilan deret: buang blok panggilan (separuh, seperempat, sampai dua), lalu satu per satu. Sesudah itu argumennya dikecilkan. Batasnya 5.000 percobaan | https://github.com/foundry-rs/foundry/blob/v1.11.0/crates/evm/evm/src/executors/invariant/shrink.rs (`shrink_sequence_by_removing`) | 2026-12-26 |
| Kegagalan disimpan di `cache/fuzz` dan `cache/invariant`, lalu dicoba lagi lebih dulu pada `forge test` berikutnya | https://github.com/foundry-rs/book (config/reference/testing) | 2026-12-26 |
| `forge snapshot` menulis `.gas-snapshot`. `--diff` membandingkan, `--check` gagal kalau berbeda. Naik versi Foundry bisa mengubah angkanya | https://github.com/foundry-rs/book (reference/forge/snapshot) dan catatan rilis v1.11.0 | 2026-12-26 |
| Nama field untuk tata letak storage adalah `storageLayout`, bukan `storage-layout` seperti yang tertulis di rencana dan brief modul 7 | https://github.com/foundry-rs/book (reference/forge/inspect) | 2026-12-26 |
| `forge install` menyimpan dependency sebagai git submodule di `lib/`, dan mencatat tag serta commit-nya di `foundry.lock`. File itu ikut di-commit | https://github.com/foundry-rs/book (projects/dependencies) | 2026-12-26 |
| forge-std terbaru v1.18.0 (2026-12-11). OpenZeppelin v5.6.1 (2026-02-27) | https://github.com/foundry-rs/forge-std/releases dan https://github.com/OpenZeppelin/openzeppelin-contracts/releases | 2026-12-26 |
| Anvil menyediakan 10 akun berisi 10.000 ETH di http://localhost:8545. Kuncinya sama untuk semua orang dan diketahui umum | https://github.com/foundry-rs/book (guides/deploying-contracts, anvil) | 2026-12-26 |
| `--unlocked --from <alamat>` mengirim transaksi lewat `eth_sendTransaction`, tanpa private key di perintah | https://github.com/foundry-rs/book (reference/forge/create, reference/cast/send) | 2026-12-26 |
| `--constructor-args` harus ditulis paling akhir, karena mengambil semua kata sesudahnya | https://github.com/foundry-rs/book (guides/deploying-contracts) | 2026-12-26 |

### HyperEVM dan fork

| Fakta | Sumber | Dicek |
|---|---|---|
| RPC resmi hanya melayani blok terbaru untuk `eth_call`, `eth_getBalance`, `eth_getStorageAt`, `eth_getCode`, dan `eth_getTransactionCount` | https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm/json-rpc | 2026-12-26 |
| **Chain berbeda dari yang diduga orang:** permintaan untuk blok lama tidak ditolak. Blok N, N-100, dan N-1.000.000 dijawab tanpa error, dengan keadaan terbaru | API `eth_call` dan `eth_getBalance` di https://rpc.hyperliquid.xyz/evm, sekitar blok 54906813 | 2026-12-26 |
| Akibatnya `--fork-block-number` dengan RPC resmi tidak membuat tes bisa diulang | Diuji dengan forge 1.11.0 lewat https://rpc.hyperliquid.xyz/evm (lead). `block.number` menunjukkan 40000000 yang diminta, tetapi saldo dan total WHYPE sama dengan keadaan terbaru, tanpa error | 2026-12-26 |
| Paling banyak 100 permintaan EVM JSON-RPC per menit | https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/rate-limits-and-user-limits | 2026-12-26 |
| Chain ID 999. WHYPE di `0x5555555555555555555555555555555555555555`, `decimals` 18 | API `eth_chainId` dan `eth_call` di https://rpc.hyperliquid.xyz/evm | 2026-12-26 |
| Docs mendaftar beberapa penyedia archive node, untuk membaca keadaan lama | https://hyperliquid.gitbook.io/hyperliquid-docs/builder-tools/hyperevm-tools | 2026-12-26 |
| **Asumsi awal perlu dikoreksi.** Sejak Foundry v1.11.0, `forge test` yang mem-fork chain 999 atau 998 menjawab precompile baca `0x0800` sampai `0x08ff` dengan bertanya ke RPC | Catatan rilis v1.11.0, https://github.com/foundry-rs/foundry/pull/19241 (digabung 2026-12-15), dan `crates/evm/networks/src/hyperevm.rs` di tag v1.11.0 (tidak ada di v1.10.1) | 2026-12-26 |
| Jawaban itu selalu nilai terkini, walaupun fork-nya dikunci ke satu blok. Biayanya 1.000 + 33 x (input + output) byte, sama dengan hasil ukur proyek ini dan berbeda dari docs Hyperliquid (2.000 + 65 x) | https://github.com/foundry-rs/foundry/pull/19241, file `hyperevm.rs` yang sama, dan komentar di `src/mesin/evm.ts` | 2026-12-26 |
| PR itu menyebut fork **anvil** belum termasuk. Di `forge test` tanpa fork juga tidak ada precompile HyperCore | https://github.com/foundry-rs/foundry/pull/19241 | 2026-12-26 |
| `eth_getCode(0x…0807)` di mainnet menjawab `0x`: precompile bukan kontrak, jadi menyalin state saja tidak membawanya | API `eth_getCode` di https://rpc.hyperliquid.xyz/evm | 2026-12-26 |

## Alur pelajaran

Target sekitar 4.300 kata prosa. Dua bagian pertama di browser, sisanya di laptop. Setiap langkah laptop ditutup dengan "Cek hasil".

| Bagian | Isi | Komponen | Kata |
|---|---|---|---|
| Pembuka | Pewawancara membuka repo dan bertanya "bagaimana kamu tahu tesmu berguna?". Peralihan ke bahasa Inggris | Tabel nama lama dan baru | 150 |
| 1. Tes yang bisa gagal | Tebak: tes hijau membuktikan apa? Peran dibalik: pelajar menulis tesnya, web menjalankannya di kontrak benar dan rusak | Kuis 1, Lab browser | 500 |
| 2. Satu contoh tidak cukup | Lama kunci disimpan dalam `uint8` hari. Tes dengan 1, 7, dan 30 hari lulus. Fuzz menemukan 300, lalu mengecilkannya menjadi 256 | Kuis 2, visual `PengecilAngka` | 450 |
| 3. Pindah ke laptop | Instalasi, apa yang berubah, salin proyek, `forge test` pertama. Rusak: ubah `<` menjadi `<=` dan lihat tes mana yang gagal (belum ada) | Blok perintah | 650 |
| 4. Tes satuan | `vm.deal`, `vm.prank`, `vm.warp`, `vm.expectRevert`. Tugas 1 dan 2. `check.ps1` pertama | Kuis 3 | 550 |
| 5. Fuzz di forge | Parameter menjadi masukan acak. `bound` lawan `vm.assume`. Membaca `counterexample`. Tugas 3 dan 4 | Kuis 4 | 450 |
| 6. Invariant | Bug yang butuh tiga panggilan. Handler, catatan sendiri, dan cara membuktikan pengujiannya tidak kosong. Tugas 5 dan 6 | Visual `DeretPanggilan`, Kuis 5 dan 6 | 800 |
| 7. Gas dan storage | `forge snapshot`, rapatkan struct, `--diff`. `forge inspect` | Tebakan sebelum `--diff` | 250 |
| 8. Chain di laptop | anvil, `forge create`, `cast send`, `cast call`, `cast storage` | Tebakan sebelum `withdrawAsWhype` | 350 |
| 9. Fork HyperEVM | WHYPE asli. Dua batasan: tidak bisa diulang, dan precompile. Tugas 7 | Kuis 7 | 400 |
| Penutup | Isi repo dan Git, tantangan tanpa kerangka, wawancara | Wawancara | 250 |

Bagian 3 paling rawan membuat pelajar hanya menyalin perintah. Karena itu setiap perintah didahului satu kalimat tentang akibatnya, dan sesudah `forge test` pertama pelajar langsung merusak kontraknya.

### Istilah, dan tempat pertama dijelaskan

| Bagian | Istilah |
|---|---|
| 1 | tes satuan (satu contoh, satu harapan), versi rusak (di dunia kerja disebut mutant) |
| 2 | sifat atau property (kalimat yang benar untuk semua masukan), fuzz (mencoba banyak masukan acak), mengecilkan atau shrinking, seed (angka awal yang menentukan urutan acak) |
| 3 | Foundry dan keempat programnya: forge (compile dan tes), cast (bertanya dan mengirim ke chain), anvil (chain di laptop), chisel (tidak dipakai di sini); foundryup, forge-std, `foundry.toml`, profil |
| 4 | cheatcode (perintah tes lewat alamat khusus; pelajar sudah memakai `vm.warp` di lab browser), trace (jejak panggilan) |
| 5 | rentang, membuang masukan |
| 6 | invariant (kalimat yang benar sesudah panggilan apa pun), handler (kontrak perantara), catatan handler (di docs disebut ghost variable), run dan depth |
| 7 | snapshot gas |
| 8 | RPC, akun bawaan anvil |
| 9 | fork (chain lokal yang mengambil isi dari chain asli saat dibutuhkan), archive node |

Aturan kata: **"tes"** satu fungsi `test...`. **"masukan"** satu set argumen fuzz. **"deret"** satu urutan panggilan invariant. **"run"** satu deret dari awal. **"percobaan"** satu langkah mengecilkan. Jangan memakai "kasus" untuk semuanya. "Slot" tetap hanya untuk storage.

### Sintaks yang harus muncul sebelum dipakai

| Dipakai di | Sintaks | Diperkenalkan lewat |
|---|---|---|
| Lab browser | `try jar.f() { ... } catch {}`, `jar.deposit{value: ...}()`, `require(a == b, "...")` | Ulangan modul 5 dan 6. Contoh `try` dengan fungsi `lock` di atas `MAX_LOCK`, bukan `withdraw` |
| Tugas 1 | `import {HypeJar} from "../src/HypeJar.sol"`, `contract X is JarSetup`, `makeAddr("ani")` | Membaca `JarSetup.sol` bersama |
| Tugas 1 | `vm.deal`, `vm.prank`, `assertEq` | `test_DepositIsRecorded` yang sudah jadi |
| Tugas 1 dan 2 | `vm.expectRevert(abi.encodeWithSelector(HypeJar.LockTooLong.selector, a, b))` | Contoh dengan `LockTooLong`, sedangkan tugas memakai `StillLocked` dan `TransferFailed` |
| Tugas 3 | parameter fungsi tes, `bound(x, min, max)`, `assertLe` | Contoh fuzz `uint8` hari dari bagian 2, ditulis untuk forge |
| Tugas 4 | `try ... {} catch {}` dalam fuzz | Lab browser |
| Tugas 6 | `actors[seed % actors.length]`, `if (...) return;` | `deposit` yang sudah jadi, dibaca per baris |
| Tugas 5 | `function invariant_...() public view`, `targetContract(address(handler))`, `super.setUp()` | `invariant_JarIsBacked` yang sudah jadi |
| Tugas 7 | `vm.createSelectFork("hyperevm")`, interface kecil untuk membaca token | `test_ChainIsHyperEvm` yang sudah jadi |

### Perbandingan dengan Python, dan batasnya

| Python | Foundry | Di mana menyesatkan |
|---|---|---|
| `pytest`, fungsi `test_...` | `forge test`, fungsi `test...` di kontrak `Test` | Tesnya sendiri kontrak yang di-deploy. Ia punya alamat dan saldo, dan menjadi `msg.sender` kalau tidak ada `prank` |
| fixture | `setUp()` | `setUp` dipanggil untuk setiap tes dari chain baru. Tidak ada `scope="module"` |
| `with pytest.raises(X):` | `vm.expectRevert(...)` | Tidak ada blok. Harapannya ditulis **sebelum** panggilan, dan hanya untuk satu panggilan berikutnya, termasuk panggilan yang tersembunyi di dalam argumen |
| Hypothesis, `@given(st.integers(1, 100))` | parameter fungsi dan `bound` | Hypothesis membangkitkan masukan dari strategi. Forge memberi angka 256 bit, lalu `bound` melipatnya ke rentang yang diminta |
| `RuleBasedStateMachine` dengan `@rule` dan `@invariant` | handler dan `invariant_...` | Rancangannya sama. Bedanya, panggilan yang revert di forge secara bawaan tidak dianggap gagal |
| `requirements.txt` dengan versi terkunci | `foundry.lock` dan submodule di `lib/` | Yang dipasang adalah kode sumber, dan ikut di-compile. Tidak ada paket jadi |
| `httpx` ke API sungguhan di dalam tes | fork test | Yang diambil hanya isi awalnya. Perubahan yang dibuat tes tetap di laptop, dan tidak pernah terkirim |

Hypothesis dicek di https://hypothesis.readthedocs.io/en/latest/stateful.html (2026-12-26).

## Instalasi di PowerShell

Docs resmi, tanpa perubahan kecuali baris terakhir yang mengunci versi:

```powershell
$bin = "$env:USERPROFILE\.foundry\bin"
New-Item -ItemType Directory -Force -Path $bin | Out-Null
Invoke-WebRequest https://github.com/foundry-rs/foundryup/releases/latest/download/foundryup_win32_amd64.exe -OutFile "$bin\foundryup.exe"
[Environment]::SetEnvironmentVariable('Path', "$bin;" + [Environment]::GetEnvironmentVariable('Path', 'User'), 'User')
$env:Path = "$bin;$env:Path"
foundryup --install 1.11.0
```

| Baris | Akibat |
|---|---|
| 1-2 | Membuat folder `C:\Users\<nama>\.foundry\bin` |
| 3 | Mengunduh pemasangnya, sekitar 4 MB |
| 4 | Menaruh folder itu di awal Path milik akunmu. Tidak butuh hak administrator |
| 5 | Mengubah Path untuk jendela PowerShell yang sedang terbuka |
| 6 | Mengunduh Foundry, sekitar 132 MB, lalu mencocokkan sidik SHA-256-nya |

**Pemeriksaan tambahan sebelum baris terakhir (opsional).** `(Get-FileHash "$bin\foundryup.exe").Hash` dibandingkan dengan SHA-256 di halaman rilis. Nilai di tabel Fakta hanya berlaku untuk v2.0.0, jadi pelajaran harus menautkan halaman rilisnya.

**Cek hasil.** `forge --version`, `cast --version`, dan `anvil --version` menyebut 1.11.0. Buka jendela PowerShell baru dan ulangi. Kalau di jendela baru tidak ditemukan, Path belum terbaca.

**Menghapusnya lagi.** Hapus folder `.foundry` dan satu entri di Path. Kalau pernah menyimpan kunci di `.foundry\keystores`, pindahkan dulu. Modul ini tidak menyimpan kunci apa pun.

| Yang bisa gagal di Windows | Tanda | Jalan keluar |
|---|---|---|
| Terminal lama atau terminal editor belum tahu Path baru | `forge` tidak dikenal | Tutup dan buka lagi, termasuk editornya |
| Defender atau Smart App Control menahan file | File hilang atau diblokir | Baca pesannya, lalu cocokkan sidik SHA-256 dengan halaman rilis. Jangan mematikan pelindung Windows |
| `anvil` masih berjalan saat memperbarui | foundryup menolak | Hentikan anvil dengan Ctrl+C |
| Git tidak ada di Path | `forge install` gagal | Git sudah ada di komputer ini (2.54.0) |
| Tanpa internet saat pertama kali | Compiler tidak bisa diunduh | Jalankan `forge build` sekali saat tersambung |
| Contoh di docs memakai bash | `export X=...` atau `X=... perintah` ditolak | `$env:X = '...'`, dan hapus dengan `Remove-Item Env:X` |
| PowerShell 5.1 tidak mengenal `&&` | Pesan sintaks | Satu perintah per baris |
| Path lebih dari 260 karakter saat memasang OpenZeppelin | `Filename too long` | Proyek ditaruh di path pendek. Hanya mungkin terjadi di tantangan |

Keadaan laptop ini, dibaca tanpa mengubah apa pun: PowerShell 5.1, kebijakan skrip `RemoteSigned` (jadi `check.ps1` lokal boleh berjalan), dukungan path panjang mati, `core.autocrlf` menyala, dan Path User memuat satu entri dengan `%USERPROFILE%`. Baris 4 akan mengubah entri itu menjadi alamat lengkap. Artinya tetap sama selama nama folder pengguna tidak berubah.

## Proyek awal: `proyek/`

```
proyek/
  foundry.toml   .gitignore   check.ps1
  src/HypeJar.sol
  test/JarSetup.sol          bersama, sudah jadi
  test/FakeWhype.sol         WHYPE palsu, sudah jadi
  test/HypeJar.t.sol         tugas 1 dan 2
  test/HypeJar.fuzz.t.sol    tugas 3 dan 4
  test/JarHandler.sol        tugas 5
  test/HypeJar.invariant.t.sol  tugas 6
  test/salah/JarA.sol sampai JarF.sol
  fork/HypeJar.fork.t.sol    tugas 7
```

Pelajar menyalinnya ke luar HyperLearn, ke path pendek tanpa spasi:

```powershell
New-Item -ItemType Directory -Force C:\web3 | Out-Null
Copy-Item -Recurse "C:\1. MLDL Project\HyperLearn\src\modules\08-pindah-ke-foundry\proyek" C:\web3\hypejar
Set-Location C:\web3\hypejar
git init
git add .
git commit -m "Start HypeJar project"
forge install foundry-rs/forge-std@v1.18.0
forge test
```

`Copy-Item` menaruh isinya di `C:\web3\hypejar\proyek` kalau `C:\web3\hypejar` sudah ada. Sebutkan ini di pelajaran.

**Cek hasil.** Folder `lib/forge-std` dan file `foundry.lock` muncul, dan `forge test` tidak melaporkan kegagalan. Semua tes lulus walaupun sebagian besar masih kosong. Pelajaran menunjuk hal itu dan menjalankan `.\check.ps1`: keenam versi rusak LOLOS. Itulah pekerjaan sisanya.

Untuk Portofolio 1 nanti, proyek kosong dibuat dengan `forge init`. Sebutkan satu kalimat, supaya pelajar tidak mengira harus selalu menyalin.

### `foundry.toml`

```toml
[profile.default]
src = "src"
test = "test"
out = "out"
libs = ["lib"]
solc = "0.8.39"
evm_version = "cancun" # HyperEVM. Bawaan Foundry adalah "osaka"
optimizer = true
optimizer_runs = 200

# Tes di folder fork/ membaca mainnet, jadi dijalankan terpisah.
[profile.fork]
test = "fork"

[fuzz]
runs = 256

[invariant]
runs = 256
depth = 100
fail_on_revert = true

[rpc_endpoints]
hyperevm = "https://rpc.hyperliquid.xyz/evm"
```

Tiga baris yang dijelaskan di pelajaran: `evm_version` (bawaannya bukan Cancun), `fail_on_revert` (dijelaskan di bagian 6), dan `[profile.fork]`.

### `src/HypeJar.sol`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// The part of WHYPE that HypeJar uses.
interface IWHYPE {
    function deposit() external payable;
    function transfer(address to, uint256 amount) external returns (bool);
}

/// A savings jar for HYPE. Every number in the books is backed by HYPE held here.
contract HypeJar {
    struct Jar {
        uint256 balance;
        uint256 unlockAt;
        bool registered;
    }

    uint256 public constant BPS = 10_000;
    uint256 public constant MAX_LOCK = 365 days;
    IWHYPE public immutable whype;

    uint256 public totalSaved;
    address[] public savers;
    mapping(address saver => Jar) private _jars;

    event Deposited(address indexed saver, uint256 amount);
    event Withdrawn(address indexed saver, uint256 amount);
    event Locked(address indexed saver, uint256 unlockAt);

    error ZeroAmount();
    error InvalidBps(uint256 bps);
    error InsufficientBalance(uint256 available, uint256 requested);
    error StillLocked(uint256 unlockAt);
    error LockTooLong(uint256 maximum, uint256 requested);
    error TransferFailed(address to, uint256 amount);

    constructor(IWHYPE whype_) {
        whype = whype_;
    }

    receive() external payable {
        deposit();
    }

    /// Saves the HYPE sent with this call.
    function deposit() public payable {
        if (msg.value == 0) revert ZeroAmount();
        _credit(msg.sender, msg.value);
    }

    /// Saves `bps` of the HYPE sent for `friend`, and the rest for the caller.
    function depositSplit(address friend, uint256 bps) external payable {
        if (msg.value == 0) revert ZeroAmount();
        if (bps > BPS) revert InvalidBps(bps);
        uint256 share = msg.value * bps / BPS;
        _credit(friend, share);
        _credit(msg.sender, msg.value - share);
    }

    function withdraw(uint256 amount) external {
        _debit(msg.sender, amount);
        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) revert TransferFailed(msg.sender, amount);
    }

    /// Withdraws as WHYPE, for callers that cannot receive HYPE.
    function withdrawAsWhype(uint256 amount) external {
        _debit(msg.sender, amount);
        whype.deposit{value: amount}();
        if (!whype.transfer(msg.sender, amount)) revert TransferFailed(msg.sender, amount);
    }

    /// Locks the caller's jar for `duration` seconds from now. Can be extended, never shortened.
    function lock(uint256 duration) external {
        if (duration > MAX_LOCK) revert LockTooLong(MAX_LOCK, duration);
        Jar storage jar = _jars[msg.sender];
        uint256 newUnlockAt = block.timestamp + duration;
        if (newUnlockAt < jar.unlockAt) revert StillLocked(jar.unlockAt);
        jar.unlockAt = newUnlockAt;
        emit Locked(msg.sender, newUnlockAt);
    }

    function balanceOf(address saver) external view returns (uint256) {
        return _jars[saver].balance;
    }

    /// Unix seconds. 0 means never locked.
    function unlockAtOf(address saver) external view returns (uint256) {
        return _jars[saver].unlockAt;
    }

    /// How many different addresses have ever saved here.
    function saverCount() external view returns (uint256) {
        return savers.length;
    }

    function _credit(address saver, uint256 amount) internal {
        if (amount == 0) return;
        Jar storage jar = _jars[saver];
        if (!jar.registered) {
            jar.registered = true;
            savers.push(saver);
        }
        jar.balance += amount;
        totalSaved += amount;
        emit Deposited(saver, amount);
    }

    function _debit(address saver, uint256 amount) internal {
        if (amount == 0) revert ZeroAmount();
        Jar storage jar = _jars[saver];
        if (block.timestamp < jar.unlockAt) revert StillLocked(jar.unlockAt);
        if (amount > jar.balance) revert InsufficientBalance(jar.balance, amount);
        jar.balance -= amount;
        totalSaved -= amount;
        emit Withdrawn(saver, amount);
    }
}
```

### `test/JarSetup.sol` dan `test/FakeWhype.sol`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {HypeJar} from "../src/HypeJar.sol";
import {FakeWhype} from "./FakeWhype.sol";

/// Shared by every test file. Runs before each test.
abstract contract JarSetup is Test {
    address internal ani = makeAddr("ani");
    address internal budi = makeAddr("budi");
    address internal citra = makeAddr("citra");

    FakeWhype internal whype;
    HypeJar internal jar;

    function setUp() public virtual {
        whype = new FakeWhype();
        // check.ps1 sets JAR to run your tests against a broken version.
        string memory which = vm.envOr("JAR", string("HypeJar.sol:HypeJar"));
        jar = HypeJar(payable(deployCode(which, abi.encode(whype))));
    }
}
```

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IWHYPE} from "../src/HypeJar.sol";

/// A stand-in for WHYPE. Unlike the real one, it can be told to refuse transfers.
contract FakeWhype is IWHYPE {
    mapping(address => uint256) public balanceOf;
    bool public refuses;

    function setRefuses(bool refuses_) external {
        refuses = refuses_;
    }

    function deposit() external payable {
        balanceOf[msg.sender] += msg.value;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        if (refuses) return false;
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}
```

Pelajar cukup tahu bahwa `deployCode` men-deploy kontrak menurut namanya, dan nama itu bisa diganti dari luar.

### Versi rusak

Setiap file adalah salinan utuh `HypeJar.sol` dengan satu perubahan. Namanya hanya huruf, supaya tidak membocorkan jawabannya. `mutan.py` di draf membuatnya dari kontrak yang benar.

| Versi | Perubahan | Alasan orang menulisnya | Tertangkap oleh |
|---|---|---|---|
| A | `block.timestamp <= jar.unlockAt` di `_debit` | Salah membaca "sampai waktu itu" | Tugas 1, tepat di batas |
| B | Bagian penyetor dihitung `msg.value * (BPS - bps) / BPS` | Terlihat simetris | Tugas 3. Dengan 10 HYPE dan 30% tidak terlihat |
| C | `if (jar.balance == 0) delete _jars[saver];` di `_debit` | Mengosongkan slot memberi pengembalian gas (modul 7) | Tugas 6, butuh tiga panggilan: setor, tarik semua, setor lagi |
| D | Hasil `whype.transfer` tidak diperiksa | WHYPE asli memang tidak pernah mengembalikan `false` | Tugas 2, dengan WHYPE palsu |
| E | `depositSplit` menghitung dua saldo dari nilai yang dibaca di awal | Terlihat menghemat pembacaan | Tugas 6, kalau penyetor membagi ke dirinya sendiri |
| F | `withdrawAsWhype` lupa mengurangi `totalSaved` | Fungsi kedua ditambahkan belakangan | Tugas 6 |

Kode lengkap perubahannya ada di `mutan.py`. Untuk E dan F:

```solidity
// E, di depositSplit
uint256 friendBalance = _jars[friend].balance;
uint256 callerBalance = _jars[msg.sender].balance;
_credit(friend, share);
_credit(msg.sender, msg.value - share);
_jars[friend].balance = friendBalance + share;
_jars[msg.sender].balance = callerBalance + msg.value - share;

// F, di withdrawAsWhype, menggantikan _debit
Jar storage jar = _jars[msg.sender];
if (amount == 0) revert ZeroAmount();
if (block.timestamp < jar.unlockAt) revert StillLocked(jar.unlockAt);
if (amount > jar.balance) revert InsufficientBalance(jar.balance, amount);
jar.balance -= amount;
emit Withdrawn(msg.sender, amount);
```

### `check.ps1`

```powershell
# Menjalankan tesmu terhadap HypeJar yang benar, lalu terhadap setiap versi rusak di test/salah.
$versions = @('HypeJar') + @(Get-ChildItem "$PSScriptRoot\test\salah\*.sol" | ForEach-Object { $_.BaseName })
Push-Location $PSScriptRoot
try {
    foreach ($v in $versions) {
        $env:JAR = "${v}.sol:$v"
        # Di versi rusak, forge juga menulis catatan kegagalan ke stderr. Itu tidak dibutuhkan di sini.
        if ($v -eq 'HypeJar') { $output = forge test } else { $output = forge test 2>$null }
        $green = $LASTEXITCODE -eq 0
        if ($v -eq 'HypeJar') {
            if (-not $green) {
                $output
                Write-Host 'Tesmu belum lulus di kontrak yang benar. Perbaiki ini dulu.'
                exit 1
            }
            Write-Host 'HypeJar: lulus, seperti seharusnya'
        } elseif ($green) {
            Write-Host "${v}: LOLOS. Belum ada tesmu yang gagal di versi ini."
        } else {
            $names = [regex]::Matches(($output -join "`n"), '\[FAIL.*\] ((test|testFuzz|invariant)_\w+)') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
            Write-Host "${v}: tertangkap oleh $($names -join ', ')"
        }
    }
    # Kegagalan yang disimpan forge di atas berasal dari versi rusak, jadi tidak perlu diingat.
    Remove-Item cache\fuzz, cache\invariant -Recurse -ErrorAction SilentlyContinue
} finally {
    Remove-Item Env:JAR -ErrorAction SilentlyContinue
    Pop-Location
}
```

Sudah dijalankan dengan forge asli di setiap tahap tugas. Skrip menghapus `cache/fuzz` dan `cache/invariant` di akhir, supaya kegagalan dari versi rusak tidak muncul lagi sebagai peringatan.

**Batasnya.** Skrip hanya melihat apakah ada tes yang gagal, bukan apakah alasannya tepat. Karena kontrak benar harus lulus dulu, tes yang asal gagal tidak bisa lolos. Fuzz dan invariant memakai masukan acak, jadi secara teori C, E, dan F bisa lolos. Di forge ketiganya tertangkap 10 dari 10 kali (lead), lalu 5 dari 5 kali dengan handler yang disederhanakan.

## Lab

### Lab browser: `lab/1-tes-yang-menangkap/`

**Soal.** Pelajar menulis tiga tes untuk HypeJar. Web menjalankannya di kontrak yang benar dan di tiga kontrak rusak. Kata pengantarnya: "Kali ini kamu di sisi lain. Tesmu yang diuji."

`awal.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Fungsi HypeJar yang bisa dipanggil tesmu.
interface IHypeJar {
    function deposit() external payable;
    function depositSplit(address friend, uint256 bps) external payable;
    function withdraw(uint256 amount) external;
    function lock(uint256 duration) external;
    function balanceOf(address saver) external view returns (uint256);
    function unlockAtOf(address saver) external view returns (uint256);
}

interface Vm {
    function warp(uint256 timestamp) external; // mengubah block.timestamp
}

/// Kali ini kontrakmu adalah tesnya. Penabungnya kontrak ini sendiri: address(this).
contract JarTest {
    Vm constant vm = Vm(0x7109709ECfa91a80626fF3989D68f67F5b1DD12D);
    address constant BUDI = address(0xB0D1);
    IHypeJar jar;

    /// Dijalankan sebelum setiap tes, dengan HypeJar yang masih kosong.
    function setUp(IHypeJar jar_) external {
        jar = jar_;
    }

    /// Supaya kontrak ini bisa menerima HYPE dari withdraw().
    receive() external payable {}

    /// Contoh yang sudah jadi.
    function test_DepositIsRecorded() external {
        jar.deposit{value: 2 ether}();
        require(jar.balanceOf(address(this)) == 2 ether, "saldo harus 2 HYPE");
    }

    /// Tugas 1: tepat pada unlockAt, withdraw harus berhasil.
    function test_WithdrawAtUnlockTime() external {
        // Tulis di sini
    }

    /// Tugas 2: satu detik sebelum unlockAt, withdraw harus gagal.
    function test_RevertWhen_OneSecondEarly() external {
        // Tulis di sini
    }

    /// Tugas 3: berapa pun amount dan bps, tidak ada wei yang hilang.
    /// amount selalu 1 wei sampai 1 HYPE, dan bps selalu 0 sampai 10_000.
    function check_SplitKeepsEveryWei(uint256 amount, uint256 bps) external {
        // Tulis di sini
    }
}
```

Isi tiga fungsi di `solusi.sol`:

```solidity
/// Tugas 1: tepat pada unlockAt, withdraw harus berhasil.
function test_WithdrawAtUnlockTime() external {
    jar.deposit{value: 2 ether}();
    jar.lock(1 days);
    vm.warp(jar.unlockAtOf(address(this)));
    jar.withdraw(2 ether);
    require(jar.balanceOf(address(this)) == 0, "saldo harus habis");
}

/// Tugas 2: satu detik sebelum unlockAt, withdraw harus gagal.
function test_RevertWhen_OneSecondEarly() external {
    jar.deposit{value: 2 ether}();
    jar.lock(1 days);
    vm.warp(jar.unlockAtOf(address(this)) - 1);
    bool succeeded;
    try jar.withdraw(2 ether) {
        succeeded = true;
    } catch {}
    require(!succeeded, "withdraw harus gagal sebelum unlockAt");
}

/// Tugas 3: berapa pun amount dan bps, tidak ada wei yang hilang.
/// amount selalu 1 wei sampai 1 HYPE, dan bps selalu 0 sampai 10_000.
function check_SplitKeepsEveryWei(uint256 amount, uint256 bps) external {
    jar.depositSplit{value: amount}(BUDI, bps);
    require(jar.balanceOf(address(this)) + jar.balanceOf(BUDI) == amount, "ada wei yang hilang");
}
```

`tes.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IHypeJar, JarTest} from "./Lab.sol";

/// HypeJar yang benar. Dua titik yang dirusak dibuat virtual.
contract Benar is IHypeJar {
    mapping(address => uint256) public balanceOf;
    mapping(address => uint256) public unlockAtOf;

    function deposit() external payable {
        balanceOf[msg.sender] += msg.value;
    }

    function depositSplit(address friend, uint256 bps) external payable {
        uint256 share = msg.value * bps / 10_000;
        balanceOf[friend] += share;
        balanceOf[msg.sender] += _rest(msg.value, share, bps);
    }

    function withdraw(uint256 amount) external {
        require(!_locked(unlockAtOf[msg.sender]), "masih terkunci");
        balanceOf[msg.sender] -= amount;
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "kirim gagal");
    }

    function lock(uint256 duration) external {
        unlockAtOf[msg.sender] = block.timestamp + duration;
    }

    function _locked(uint256 unlockAt) internal view virtual returns (bool) {
        return block.timestamp < unlockAt;
    }

    function _rest(uint256 amount, uint256 share, uint256) internal pure virtual returns (uint256) {
        return amount - share;
    }
}

contract TerkunciSatuDetikLebihLama is Benar {
    function _locked(uint256 unlockAt) internal view override returns (bool) {
        return block.timestamp <= unlockAt;
    }
}

contract TerbukaSatuDetikLebihCepat is Benar {
    function _locked(uint256 unlockAt) internal view override returns (bool) {
        return block.timestamp + 1 < unlockAt;
    }
}

contract MembulatkanDuaKali is Benar {
    function _rest(uint256 amount, uint256, uint256 bps) internal pure override returns (uint256) {
        return amount * (10_000 - bps) / 10_000;
    }
}

contract TesLab {
    uint256 constant KALI = 16;

    error Hasil(bool lulus, bytes sebab);

    function test_1_Tugas1LulusDiKontrakBenar() external {
        _siapkan(new Benar()).test_WithdrawAtUnlockTime();
    }

    function test_2_Tugas1MenangkapKunciYangTelatSatuDetik() external {
        JarTest t = _siapkan(new TerkunciSatuDetikLebihLama());
        try t.test_WithdrawAtUnlockTime() {
            revert("tesmu lulus, padahal kontrak ini masih terkunci tepat pada unlockAt");
        } catch {}
    }

    function test_3_Tugas2LulusDiKontrakBenar() external {
        _siapkan(new Benar()).test_RevertWhen_OneSecondEarly();
    }

    function test_4_Tugas2MenangkapKunciYangTerbukaTerlaluCepat() external {
        JarTest t = _siapkan(new TerbukaSatuDetikLebihCepat());
        try t.test_RevertWhen_OneSecondEarly() {
            revert("tesmu lulus, padahal kontrak ini terbuka satu detik lebih cepat");
        } catch {}
    }

    function test_5_Tugas3BenarUntukSemuaMasukan() external {
        JarTest t = _siapkan(new Benar());
        for (uint256 i = 0; i < KALI; i++) {
            (bool lulus, bytes memory sebab) = _coba(t, i);
            if (!lulus) {
                assembly {
                    revert(add(sebab, 32), mload(sebab))
                }
            }
        }
    }

    function test_6_Tugas3MenangkapWeiYangHilang() external {
        JarTest t = _siapkan(new MembulatkanDuaKali());
        for (uint256 i = 0; i < KALI; i++) {
            (bool lulus,) = _coba(t, i);
            if (!lulus) return; // tertangkap
        }
        revert("16 masukan dicoba di kontrak yang menghilangkan wei, dan tesmu selalu lulus");
    }

    /// Selalu revert, supaya setiap masukan mulai dari HypeJar yang kosong.
    function sekali(JarTest t, uint256 amount, uint256 bps) external {
        try t.check_SplitKeepsEveryWei(amount, bps) {
            revert Hasil(true, "");
        } catch (bytes memory sebab) {
            revert Hasil(false, sebab);
        }
    }

    function bacaHasil(bytes calldata isi) external pure returns (bool, bytes memory) {
        return abi.decode(isi[4:], (bool, bytes));
    }

    function _coba(JarTest t, uint256 i) internal returns (bool lulus, bytes memory sebab) {
        (uint256 amount, uint256 bps) = _masukan(i);
        try this.sekali(t, amount, bps) {}
        catch (bytes memory isi) {
            (lulus, sebab) = this.bacaHasil(isi);
        }
    }

    /// Peran forge: angka acak, didahului nilai tepi.
    function _masukan(uint256 i) internal pure returns (uint256 amount, uint256 bps) {
        if (i == 0) return (1, 0);
        if (i == 1) return (1 ether, 10_000);
        amount = uint256(keccak256(abi.encode("amount", i))) % 1 ether + 1;
        bps = uint256(keccak256(abi.encode("bps", i))) % 10_001;
    }

    function _siapkan(Benar jar) internal returns (JarTest t) {
        t = new JarTest();
        (bool ok,) = address(t).call{value: 5 ether}("");
        require(ok, "JarTest harus bisa menerima HYPE");
        t.setUp(jar);
    }
}
```

`petunjuk.md`:

```markdown
Tugas 1 butuh empat langkah: setor, kunci, majukan waktu, tarik. Waktu bukanya bisa dibaca dengan `jar.unlockAtOf(address(this))`. Jangan menghitungnya sendiri.

---

Tes tugas 2 harus gagal kalau `withdraw` berhasil. `try jar.withdraw(...) { ... } catch {}` memberi dua cabang. Catat di sebuah `bool` cabang mana yang dilewati, lalu periksa dengan `require` sesudahnya.

---

Kalau tugas 2 lulus di kontrak yang rusak, tanyakan: apakah `withdraw` gagal karena terkunci, atau karena celengannya kosong?

---

Untuk tugas 3, jangan menghitung bagian masing-masing. Tulis kalimatnya: saldo kontrak ini ditambah saldo Budi sama dengan `amount`. Pakai `amount` dan `bps` dari parameter, bukan angka pilihanmu.
```

| Jawaban | Perubahan | Hasil |
|---|---|---|
| `salah-lewat-satu-detik` | `warp(unlockAt + 1)` | Gagal di tes 2 |
| `salah-terlalu-jauh-sebelum` | `warp(unlockAt - 12 hours)` | Gagal di tes 4 |
| `salah-gagal-karena-saldo-kosong` | Tugas 2 tanpa setoran, jadi `withdraw` gagal karena alasan lain | Gagal di tes 4 |
| `salah-catch-tanpa-pemeriksaan` | `try`/`catch` tanpa `require` sesudahnya | Gagal di tes 4 |
| `salah-angka-tetap` | Mengabaikan parameter, memakai 1 HYPE dan 30% | Gagal di tes 6 |
| `salah-tanpa-require` | Tugas 3 hanya memanggil `depositSplit` | Gagal di tes 6 |
| `salah-hanya-bagian-budi` | Hanya memeriksa bagian Budi | Gagal di tes 6 |
| `salah-toleransi-satu-wei` | Membolehkan selisih 1 wei | Gagal di tes 6 |
| `salah-sifat-keliru` | Menyalin rumus yang rusak ke dalam tes | Gagal di tes 5 dan 6 |
| `benar-low-level-call` | Tugas 2 dengan `call` dan `bool` | Lulus |
| `benar-saldo-kontrak` | Tugas 1 memeriksa HYPE yang kembali | Lulus |

Semua baris sudah dijalankan. Kode awal gagal di tes 2, 4, dan 6 saja: tes kosong memang lulus di kontrak yang benar. Itu pesan utama bagian 1, jadi pelajaran sebaiknya menyuruh pelajar menekan "Jalankan" sebelum menulis apa pun.

Batas mesin: satu tes paling banyak 3.000.000 gas. Tes 5 memakai 2.370.916 gas untuk 16 masukan, jadi jumlah masukannya jangan ditambah. `sekali` selalu revert supaya setiap masukan mulai dari celengan kosong.

### Tugas di laptop

Cara tahu benar: `forge test` lulus dan `.\check.ps1` menandai versi yang sesuai sebagai tertangkap.

| Tugas | Isi | Versi yang harus tertangkap |
|---|---|---|
| 1 | `test_WithdrawAtUnlockTime`, `test_RevertWhen_OneSecondBeforeUnlock` | A |
| 2 | `test_RevertWhen_WhypeRefuses` | D |
| 3 | `testFuzz_SplitKeepsEveryWei` | B |
| 4 | `testFuzz_LockNeverShortens` | Tidak ada. Pelajar memeriksanya sendiri dengan menghapus baris `if (newUnlockAt < jar.unlockAt)` di `src/HypeJar.sol`, lalu mengembalikannya dengan `git restore src/HypeJar.sol`. Forge menangkapnya dengan `args=[1, 0]` |
| 5 | Tiga invariant | Belum ada yang baru. Handler baru bisa menyetor, dan itu pelajarannya |
| 6 | Handler, satu langkah setiap kali | A: `depositSplit` menangkap E. B: `withdraw`, `withdrawAll` menangkap C. C: `withdrawAsWhype` menangkap F. D: `lock`, `passTime` menangkap A lewat invariant |
| 7 | `test_WithdrawAsRealWhype` | Dijalankan dengan profil `fork` |

Urutan 5 dan 6 ditukar dari rancangan pertama, supaya setiap fungsi handler langsung memperlihatkan hasilnya di `check.ps1`.

Hasil `check.ps1` dengan forge 1.11.0 dan semua jawaban (sekitar 21 sampai 30 detik):

| Versi | Tertangkap oleh |
|---|---|
| Benar | Lulus |
| A | `test_WithdrawAtUnlockTime`, dan keempat invariant (handler revert dengan `fail_on_revert`) |
| B | `testFuzz_SplitKeepsEveryWei`, `invariant_TotalMatchesGhost` |
| C | `invariant_SaversCountedOnce` |
| D | `test_RevertWhen_WhypeRefuses` |
| E | `invariant_BalancesAddUp`, kadang juga `invariant_SaversCountedOnce` |
| F | `invariant_BalancesAddUp`, `invariant_JarIsBacked`, `invariant_TotalMatchesGhost` |

Kerangka awal, tanpa jawaban, tidak menangkap satu pun versi rusak. Jadi setiap baris "tertangkap" memang hasil kerja pelajar.

**Kesalahan umum, dan bagaimana terlihat:**

| Kesalahan | Akibat |
|---|---|
| `vm.prank(ani); jar.withdraw(jar.balanceOf(ani));` | `prank` terpakai oleh `balanceOf`. `withdraw` berjalan atas nama kontrak tes dan gagal |
| `vm.expectRevert(HypeJar.StillLocked.selector)` | Error membawa argumen, jadi tidak cocok. Pakai `abi.encodeWithSelector` |
| Lupa `vm.deal` | Penyetor tidak punya HYPE |
| `vm.warp(1 days)` alih-alih `unlockAt` | Waktu lokal mulai dari 1, jadi `lock(1 days)` membuka di 86.401, bukan 86.400 |
| Fuzz dengan `amount` tanpa batas bawah | Masukan 0 ditolak `ZeroAmount`, dan tesnya gagal karena alasan yang salah |
| `vm.assume(amount > 0 && amount < 1 ether)` | Di forge 1.11.0 tetap lulus 256 kali, jadi pelajaran tidak menyebutnya gagal. `bound` tetap lebih baik, karena tidak ada masukan yang terbuang |
| Menghitung harapan dengan rumus yang sama seperti kontrak | Bug di kontrak ikut tersalin ke tes |
| Handler tanpa `withdrawAll` | Bug C lebih jarang ditemukan. Di pemilih acak buatan sendiri 9 dari 20 run, bukan 19. Belum diukur dengan forge |
| Handler tanpa `deposit` dan `depositSplit` | Semua penarikan dilewati. Hijau, 0 revert, dan tidak ada yang diuji |

**Membuktikan pengujian tidak kosong.** Langkah wajib sesudah tugas 6. Tambahkan sementara:

```solidity
function invariant_NobodyEverWithdraws() public view {
    assertEq(handler.ghostWithdrawn(), 0);
}
```

Tebak dulu: lulus atau gagal? Invariant ini **harus gagal**. Kalau lulus, handler tidak pernah berhasil menarik, dan ketiga invariant lain belum membuktikan apa pun tentang penarikan. Hapus lagi sesudahnya. Ini juga cara membaca `fail_on_revert`: di proyek ini `true`, karena handler hanya membuat panggilan yang seharusnya berhasil, sehingga revert apa pun adalah kabar.

#### Jawaban

`test/HypeJar.t.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {HypeJar} from "../src/HypeJar.sol";
import {JarSetup} from "./JarSetup.sol";

contract HypeJarTest is JarSetup {
    // Contoh yang sudah jadi.
    function test_DepositIsRecorded() public {
        vm.deal(ani, 5 ether);
        vm.prank(ani);
        jar.deposit{value: 2 ether}();

        assertEq(jar.balanceOf(ani), 2 ether);
        assertEq(jar.totalSaved(), 2 ether);
        assertEq(ani.balance, 3 ether);
    }

    function test_WithdrawAtUnlockTime() public {
        _save(ani, 2 ether);
        vm.prank(ani);
        jar.lock(1 days);

        vm.warp(jar.unlockAtOf(ani));
        vm.prank(ani);
        jar.withdraw(2 ether);

        assertEq(ani.balance, 2 ether);
        assertEq(jar.balanceOf(ani), 0);
    }

    function test_RevertWhen_OneSecondBeforeUnlock() public {
        _save(ani, 2 ether);
        vm.prank(ani);
        jar.lock(1 days);
        uint256 unlockAt = jar.unlockAtOf(ani);

        vm.warp(unlockAt - 1);
        vm.expectRevert(abi.encodeWithSelector(HypeJar.StillLocked.selector, unlockAt));
        vm.prank(ani);
        jar.withdraw(2 ether);
    }

    function test_RevertWhen_WhypeRefuses() public {
        _save(ani, 2 ether);
        whype.setRefuses(true);

        vm.expectRevert(abi.encodeWithSelector(HypeJar.TransferFailed.selector, ani, 1 ether));
        vm.prank(ani);
        jar.withdrawAsWhype(1 ether);
    }

    function _save(address saver, uint256 amount) internal {
        vm.deal(saver, amount);
        vm.prank(saver);
        jar.deposit{value: amount}();
    }
}
```

`test/HypeJar.fuzz.t.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {JarSetup} from "./JarSetup.sol";

contract HypeJarFuzzTest is JarSetup {
    function testFuzz_SplitKeepsEveryWei(uint256 amount, uint256 bps) public {
        amount = bound(amount, 1, 1_000_000 ether);
        bps = bound(bps, 0, jar.BPS());

        vm.deal(ani, amount);
        vm.prank(ani);
        jar.depositSplit{value: amount}(budi, bps);

        assertEq(jar.balanceOf(ani) + jar.balanceOf(budi), amount);
        assertLe(jar.balanceOf(budi), amount * bps / 10_000);
    }

    function testFuzz_LockNeverShortens(uint256 first, uint256 second) public {
        first = bound(first, 0, jar.MAX_LOCK());
        second = bound(second, 0, jar.MAX_LOCK());

        vm.prank(ani);
        jar.lock(first);
        uint256 before = jar.unlockAtOf(ani);

        vm.prank(ani);
        try jar.lock(second) {} catch {}
        assertGe(jar.unlockAtOf(ani), before);
    }
}
```

`test/JarHandler.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {HypeJar} from "../src/HypeJar.sol";

/// Turns random numbers into calls that make sense, and keeps its own books.
contract JarHandler is Test {
    HypeJar public immutable jar;
    address[] public actors;

    uint256 public ghostDeposited;
    uint256 public ghostWithdrawn;
    uint256 public ghostSavers;
    mapping(address => bool) private _hasSaved;

    constructor(HypeJar jar_, address[] memory actors_) {
        jar = jar_;
        actors = actors_;
    }

    function deposit(uint256 actorSeed, uint256 amount) external {
        address actor = _actor(actorSeed);
        amount = bound(amount, 1, 100 ether);
        vm.deal(actor, amount);
        vm.prank(actor);
        jar.deposit{value: amount}();

        ghostDeposited += amount;
        _markSaved(actor);
    }

    function depositSplit(uint256 actorSeed, uint256 friendSeed, uint256 amount, uint256 bps) external {
        address actor = _actor(actorSeed);
        address friend = _actor(friendSeed);
        amount = bound(amount, 1, 100 ether);
        bps = bound(bps, 0, 10_000);
        vm.deal(actor, amount);
        vm.prank(actor);
        jar.depositSplit{value: amount}(friend, bps);

        ghostDeposited += amount;
        if (jar.balanceOf(friend) > 0) _markSaved(friend);
        if (jar.balanceOf(actor) > 0) _markSaved(actor);
    }

    function withdraw(uint256 actorSeed, uint256 amount) external {
        address actor = _actor(actorSeed);
        if (!_canWithdraw(actor)) return;
        amount = bound(amount, 1, jar.balanceOf(actor));
        vm.prank(actor);
        jar.withdraw(amount);
        ghostWithdrawn += amount;
    }

    function withdrawAll(uint256 actorSeed) external {
        address actor = _actor(actorSeed);
        if (!_canWithdraw(actor)) return;
        uint256 amount = jar.balanceOf(actor);
        vm.prank(actor);
        jar.withdraw(amount);
        ghostWithdrawn += amount;
    }

    function withdrawAsWhype(uint256 actorSeed, uint256 amount) external {
        address actor = _actor(actorSeed);
        if (!_canWithdraw(actor)) return;
        amount = bound(amount, 1, jar.balanceOf(actor));
        vm.prank(actor);
        jar.withdrawAsWhype(amount);
        ghostWithdrawn += amount;
    }

    function lock(uint256 actorSeed, uint256 duration) external {
        address actor = _actor(actorSeed);
        duration = bound(duration, 0, 7 days);
        if (block.timestamp + duration < jar.unlockAtOf(actor)) return;
        vm.prank(actor);
        jar.lock(duration);
    }

    function passTime(uint256 duration) external {
        vm.warp(block.timestamp + bound(duration, 1, 7 days));
    }

    function actorCount() external view returns (uint256) {
        return actors.length;
    }

    function _actor(uint256 seed) private view returns (address) {
        return actors[seed % actors.length];
    }

    function _canWithdraw(address actor) private view returns (bool) {
        return jar.balanceOf(actor) > 0 && block.timestamp >= jar.unlockAtOf(actor);
    }

    function _markSaved(address saver) private {
        if (_hasSaved[saver]) return;
        _hasSaved[saver] = true;
        ghostSavers++;
    }
}
```

`test/HypeJar.invariant.t.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {JarSetup} from "./JarSetup.sol";
import {JarHandler} from "./JarHandler.sol";

contract HypeJarInvariantTest is JarSetup {
    JarHandler internal handler;

    function setUp() public override {
        super.setUp();
        address[] memory actors = new address[](3);
        (actors[0], actors[1], actors[2]) = (ani, budi, citra);
        handler = new JarHandler(jar, actors);
        targetContract(address(handler));
    }

    /// Isi kontrak tidak pernah kurang dari catatannya.
    function invariant_JarIsBacked() public view {
        assertGe(address(jar).balance, jar.totalSaved());
    }

    /// Jumlah semua celengan sama dengan totalnya.
    function invariant_BalancesAddUp() public view {
        uint256 sum;
        for (uint256 i = 0; i < handler.actorCount(); i++) {
            sum += jar.balanceOf(handler.actors(i));
        }
        assertEq(sum, jar.totalSaved());
    }

    /// Total di kontrak cocok dengan catatan handler.
    function invariant_TotalMatchesGhost() public view {
        assertEq(jar.totalSaved(), handler.ghostDeposited() - handler.ghostWithdrawn());
    }

    /// Setiap penabung dihitung sekali.
    function invariant_SaversCountedOnce() public view {
        assertEq(jar.saverCount(), handler.ghostSavers());
    }
}
```

`fork/HypeJar.fork.t.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {HypeJar, IWHYPE} from "../src/HypeJar.sol";

interface IERC20Read {
    function balanceOf(address owner) external view returns (uint256);
    function decimals() external view returns (uint8);
}

contract HypeJarForkTest is Test {
    address internal constant WHYPE = 0x5555555555555555555555555555555555555555;
    HypeJar internal jar;
    address internal ani = makeAddr("ani");

    function setUp() public {
        vm.createSelectFork("hyperevm");
        jar = new HypeJar(IWHYPE(WHYPE));
    }

    function test_ChainIsHyperEvm() public view {
        assertEq(block.chainid, 999);
        assertEq(IERC20Read(WHYPE).decimals(), 18);
    }

    function test_WithdrawAsRealWhype() public {
        vm.deal(ani, 3 ether);
        vm.prank(ani);
        jar.deposit{value: 3 ether}();

        uint256 before = IERC20Read(WHYPE).balanceOf(ani);
        vm.prank(ani);
        jar.withdrawAsWhype(1 ether);

        assertEq(IERC20Read(WHYPE).balanceOf(ani) - before, 1 ether);
        assertEq(jar.totalSaved(), 2 ether);
    }
}
```

Kerangka untuk pelajar dibuat dari file-file ini. Yang dibiarkan utuh: `test_DepositIsRecorded`, `_save`, `deposit` di handler, `invariant_JarIsBacked`, `setUp` di setiap file, dan `test_ChainIsHyperEvm`. Sisanya `// Tulis di sini`. Kerangkanya ada di `proyek/` pada draf.

Di pelajaran, jawaban handler dibuka per fungsi di dalam `<details>`, bukan sekaligus. Penjelasan `invariant_JarIsBacked` memakai `>=`, dan alasannya sudah dibahas di modul 5: HYPE bisa masuk tanpa menjalankan `receive()`.

### Bagian 7: gas dan storage

1. `forge snapshot --no-match-test "testFuzz|invariant"`, lalu buka `.gas-snapshot`. Fuzz dilewati karena angkanya bergantung pada masukan.
2. Ubah struct: `uint64 unlockAt;` dan `jar.unlockAt = uint64(newUnlockAt);`.
3. Tebak dulu: tes mana yang berubah, dan ke arah mana?
4. `forge snapshot --diff --no-match-test "testFuzz|invariant"`.
5. `forge inspect HypeJar storageLayout`. Tabelnya **sama** sebelum dan sesudah, karena anggota struct tidak ditampilkan. Anggota itu hanya ada di `--json`, di `types[...].members`: `registered` pindah dari slot 2 ke slot 1, offset 8.

Hasil forge: `test_WithdrawAtUnlockTime` 248.509 → 231.561, `test_RevertWhen_OneSecondBeforeUnlock` 235.654 → 218.713, dua tes lain naik 17 dan 11.

Angka per panggilan dari mesin kita, optimizer menyala dengan `runs` 200:

| Panggilan | `uint256 unlockAt` | `uint64 unlockAt` |
|---|---|---|
| `deposit` pertama | 112.748 | 112.759 |
| `lock` pertama sesudah menyetor | 24.032 | 7.062 |
| `deposit` kedua | 14.120 | 14.128 |
| `withdraw` sebagian | 21.237 | 21.243 |

`unlockAt` sekarang berbagi slot dengan `registered`, yang sudah berisi `true`. Jadi `lock` mengubah slot berisi, bukan mengisi slot kosong. Angka di `.gas-snapshot` lebih besar karena mencakup seluruh tes. Yang bisa dibandingkan hanya selisih dan arahnya: tes yang memanggil `lock` turun sekitar 17.000, tes lain hampir tetap.

Tata letak dari solc: `totalSaved` slot 0, `savers` slot 1, `_jars` slot 2. `whype` tidak muncul karena `immutable`. Di dalam struct: `balance` 0, `unlockAt` 1, `registered` 2. Sesudah dirapatkan `registered` pindah ke slot 1, offset 8.

### Bagian 8: chain di laptop

Jendela pertama: `anvil`. Jendela kedua, di folder proyek:

```powershell
$url = 'http://127.0.0.1:8545'
$ani = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'
forge create src/HypeJar.sol:HypeJar --rpc-url $url --unlocked --from $ani --broadcast --constructor-args 0x5555555555555555555555555555555555555555
$jar = '0x5FbDB2315678afecb367f032d93F642f64180aa3'
cast send $jar "deposit()" --value 2ether --rpc-url $url --unlocked --from $ani
cast call $jar "balanceOf(address)(uint256)" $ani --rpc-url $url
cast storage $jar 0 --rpc-url $url
```

- `--unlocked` membuat anvil yang menandatangani, jadi pelajar tidak pernah mengetik private key. Jelaskan bahwa ini hanya mungkin karena anvil memegang akun mainan. Akun yang sama tidak boleh dipakai di jaringan publik.
- Alamat `$jar` tetap untuk transaksi pertama akun itu di anvil yang baru. Kalau berbeda, pakai alamat yang dicetak `forge create`.
- **Cek hasil.** `cast call` menjawab 2000000000000000000. `cast storage` menjawab `0x…1bc16d674ec80000`, yaitu angka yang sama dalam hex. Ini slot 0, `totalSaved`, persis seperti modul 7.
- **Tebak, lalu coba:** `cast send $jar "withdrawAsWhype(uint256)" 1ether ...`. Anvil tidak punya WHYPE di `0x5555…5555`. `cast` berhenti saat memperkirakan gas dengan `execution reverted, data: "0x"`, transaksinya tidak terkirim, dan saldonya tetap: Solidity memeriksa dulu apakah alamatnya punya kode.
- Hentikan anvil dengan Ctrl+C. Semua isinya hilang.

Membaca chain asli tanpa mengirim apa pun:

```powershell
cast call 0x5555555555555555555555555555555555555555 "totalSupply()(uint256)" --rpc-url https://rpc.hyperliquid.xyz/evm
```

### Bagian 9: fork

```powershell
$env:FOUNDRY_PROFILE = 'fork'
forge test
Remove-Item Env:FOUNDRY_PROFILE
```

Dua batasan yang harus ada di pelajaran, masing-masing pendek:

1. **Tidak bisa diulang persis.** RPC resmi selalu menjawab dengan keadaan terbaru, juga kalau diminta blok lama. Karena itu tes fork memeriksa selisih (`before`, lalu sesudah), bukan angka tetap seperti total WHYPE. Untuk mengunci blok, dibutuhkan archive node pihak ketiga.
2. **HyperCore bukan bagian dari state EVM.** Di `forge test` lokal dan fork anvil, alamat `0x0807` kosong. Fork `forge test` sejak v1.11.0 meneruskan pertanyaan baca ke RPC. Tanpa fork, panggilan ke `0x0807` berhasil dengan jawaban 0 byte. CoreWriter punya kode di chain (544 byte), jadi panggilannya berhasil di fork, tetapi tidak ada HyperCore yang memprosesnya. Rinciannya di modul 12.

Jangan membuat fuzz test di fork dengan RPC resmi, karena batasnya 100 permintaan per menit.

### Git untuk proyek kontrak

Hanya empat hal:

- `lib/` berisi submodule. Orang lain mengambilnya dengan `git clone --recurse-submodules`, atau `forge install` sesudah clone.
- Ikut di-commit: `foundry.lock`, `.gas-snapshot`, `foundry.toml`.
- Tidak di-commit: `out/`, `cache/`, `broadcast/`, `.env`. Sudah ada di `.gitignore`.
- Private key tidak pernah masuk repo, termasuk di dalam skrip atau riwayat perintah yang ditempel ke README.

CI (GitHub Actions) belum dibahas. `forge init` membuat contohnya, dan modul 10 bisa memakainya untuk Portofolio 1.

### Tantangan tanpa kerangka

Pindahkan HypeJar v3 dari modul 6 (ERC-4626 atas WHYPE) ke proyek ini, dan tulis invariant-nya dari file kosong. Tidak ada `check.ps1` dan tidak ada jawaban. Yang diberikan hanya:

- Pasang OpenZeppelin dengan `forge install OpenZeppelin/openzeppelin-contracts@v5.6.1`.
- Tulis dulu tiga kalimat yang harus selalu benar tentang share dan aset, baru kodenya.
- Rusak kontraknya sendiri di satu tempat, dan tunjukkan invariant mana yang menangkapnya. Kembalikan sesudahnya.

Ini latihan langsung untuk Portofolio 1. Kontrak portofolionya sendiri tetap ditulis pengguna.

## Visual

Keduanya di `visual/`, dengan logika terpisah dan diuji. Port algoritmanya ada di `kerja/visual.mjs` dan `kerja/v2.mjs`.

### `PengecilAngka` (bagian 2)

**Cerita.** Seseorang menghemat storage dengan menyimpan lama kunci dalam `uint8` hari:

```solidity
uint8 lockDays = uint8(days_); // days_ boleh 1 sampai 365
```

Sifatnya: "lama kunci yang tersimpan sama dengan yang diminta". `uint8` hanya sampai 255, dan konversi membuang sisanya tanpa revert. 300 menjadi 44.

**Tampilan.** Garis angka 1 sampai 365. Daerah gagal **tidak** diwarnai sebelum pengecilan selesai, karena forge juga tidak mengetahuinya. Setiap percobaan menaruh satu titik: lulus atau gagal, dengan bentuk dan teks, bukan warna saja. Di samping garis: angka terkecil yang masih gagal, dan daftar percobaan.

**Tombol.** "Coba masukan acak", "Kecilkan satu langkah", "Kecilkan sampai selesai", "Ulangi". Pelajar juga bisa mengetik angka awal 256 sampai 365. Pertanyaan tebakan tampil di atas tombol: "Angka berapa yang akan tersisa di akhir?"

**Hitungan pasti.** Masukan acak tetap: 12, 201, 300. Yang ketiga gagal. Pengecilan dari 300, 16 percobaan:

| # | Cara | Dicoba | Tersimpan | Hasil |
|---|---|---|---|---|
| 1 | coba 0 | 0 | 0 | lulus |
| 2 | coba 1 | 1 | 1 | lulus |
| 3 | hapus bit 256 | 44 | 44 | lulus |
| 4 | hapus bit 32 | 268 | 12 | gagal, simpan 268 |
| 5 | hapus bit 256 | 12 | 12 | lulus |
| 6 | hapus bit 8 | 260 | 4 | gagal, simpan 260 |
| 7 | hapus bit 256 | 4 | 4 | lulus |
| 8 | hapus bit 4 | 256 | 0 | gagal, simpan 256 |
| 9-16 | cari di tengah | 128, 192, 224, 240, 248, 252, 254, 255 | sama | semua lulus |

Hasil akhir 256. Angka 0 dan 1 tidak dicoba lagi pada putaran berikutnya, karena masukan yang sudah pernah dicoba dilewati. Dari 365 butuh 19 percobaan, dari 256 butuh 10, dan hasilnya selalu 256.

**Yang ingin terlihat:** 256 adalah 2^8. Masukan terkecil yang gagal sering menunjuk langsung ke penyebabnya. Angka 300 tidak.

**Penyederhanaan yang ditulis di dekat visual:** "Forge memberi angka 256 bit yang lalu dilipat `bound` ke 1 sampai 365. Di sini angkanya langsung dalam hari. Urutan pengecilannya mengikuti Foundry v1.11.0 dan bisa berubah di versi lain." Pada masukan asli, 0 dilipat menjadi 1, dan hasil percobaannya sama.

### `DeretPanggilan` (bagian 6)

**Cerita.** Versi C dari proyek: `delete` saat saldo habis. Tombol dan judulnya menyebut "versi rusak", tanpa menyebut huruf C, supaya tidak membocorkan `check.ps1`. Kode satu baris yang rusak dibuka sesudah pengecilan selesai.

**Tampilan.** Deret 12 kartu panggilan. Di bawahnya tabel keadaan: saldo Ani, Budi, Citra, `saverCount()` milik kontrak, dan jumlah penabung menurut catatan handler. Sesudah setiap panggilan, invariant "keduanya sama" diperiksa.

**Hitungan pasti,** dalam HYPE. `passTime` memakai hari:

| # | Panggilan | Ani / Budi / Citra | Kontrak | Handler |
|---|---|---|---|---|
| 1 | Budi `deposit` 4 | 0 / 4 / 0 | 1 | 1 |
| 2 | `passTime` 3 | 0 / 4 / 0 | 1 | 1 |
| 3 | Ani `deposit` 5 | 5 / 4 / 0 | 2 | 2 |
| 4 | Budi `withdraw` 1 | 5 / 3 / 0 | 2 | 2 |
| 5 | Citra `deposit` 2 | 5 / 3 / 2 | 3 | 3 |
| 6 | Ani `withdraw` 2 | 3 / 3 / 2 | 3 | 3 |
| 7 | `passTime` 1 | 3 / 3 / 2 | 3 | 3 |
| 8 | Ani `withdrawAll` | 0 / 3 / 2 | 3 | 3 |
| 9 | Budi `deposit` 3 | 0 / 6 / 2 | 3 | 3 |
| 10 | Citra `withdrawAll` | 0 / 6 / 0 | 3 | 3 |
| 11 | `passTime` 2 | 0 / 6 / 0 | 3 | 3 |
| 12 | Ani `deposit` 6 | 6 / 6 / 0 | **4** | 3 |

`saverCount` di setiap langkah sudah dicocokkan dengan kontrak `JarC` di EVM. Kontrak yang benar tetap 3 di langkah 12.

**Pengecilan,** 17 percobaan:

| # | Dibuang | Sisa | Hasil |
|---|---|---|---|
| 1 | 1-6 | 7-12 | lulus, kembalikan |
| 2 | 7-12 | 1-6 | lulus, kembalikan |
| 3 | 1-3 | 4-12 | lulus, kembalikan |
| 4 | 4-6 | 1-3, 7-12 | masih gagal |
| 5 | 7-9 | 1-3, 10-12 | lulus, kembalikan |
| 6 | 10-12 | 1-3, 7-9 | lulus, kembalikan |
| 7 | 1 | 2, 3, 7-12 | masih gagal |
| 8 | 2 | 3, 7-12 | masih gagal |
| 9 | 3 | 7-12 | lulus, kembalikan |
| 10 | 7 | 3, 8-12 | masih gagal |
| 11 | 8 | 3, 9-12 | lulus, kembalikan |
| 12 | 9 | 3, 8, 10-12 | masih gagal |
| 13 | 10 | 3, 8, 11, 12 | masih gagal |
| 14 | 11 | 3, 8, 12 | masih gagal |
| 15 | 12 | 3, 8 | lulus, kembalikan |
| 16 | 3 | 8, 12 | lulus, kembalikan |
| 17 | 8 | 3, 12 | lulus, kembalikan |

Sisanya tiga panggilan: Ani `deposit`, Ani `withdrawAll`, Ani `deposit`. Tidak satu pun bisa dibuang.

**Tombol.** "Panggilan berikutnya", "Kecilkan satu langkah", "Kecilkan sampai selesai", "Ulangi". Sebelum tombol kecilkan aktif, tampil tebakan: "Tiga panggilan mana yang cukup untuk mengulang kegagalan ini?" Pelajar menandai tiga kartu, lalu membandingkannya dengan hasil. Semua bisa dipakai dengan keyboard, dan tanpa animasi saat reduced motion.

**Penyederhanaan yang ditulis:** deretnya dipilih tangan dan hanya 12, sedangkan proyek memakai 100 per run. Forge juga mengecilkan argumen sesudahnya, misalnya setoran 5 HYPE menjadi 1 wei. Jumlah percobaan sebenarnya bisa berbeda.

## Kuis

Semua ditaruh sebelum penjelasannya, dengan kasus yang tidak muncul di lab. Alasan ditulis miring.

**1. Sebuah tes memanggil `jar.lock(30 days)` tanpa memeriksa apa pun sesudahnya, dan hasilnya hijau. Apa yang terbukti?**
- Celengannya terkunci 30 hari. *Tidak ada yang memeriksa `unlockAt`. Kontrak yang mengabaikan argumennya juga hijau.*
- Panggilan itu tidak revert. (benar) *Hanya itu. Tes baru membuktikan sesuatu yang bisa membuatnya gagal.*
- Tidak ada bug di `lock`. *Satu masukan tidak bisa membuktikan itu, apalagi tanpa pemeriksaan.*

**2. Fungsi diskon menghitung `price * 15 / 100`. Kalimat mana yang paling cocok menjadi fuzz test?**
- Untuk harga 200, diskonnya 30. *Benar, tetapi ini satu contoh. Masukan acak tidak berguna di sini.*
- Diskon sama dengan `price * 15 / 100`. *Tesnya menyalin rumus kontrak. Kalau rumusnya salah, keduanya salah bersama.*
- Diskon tidak pernah melebihi harga, dan harga yang lebih besar tidak pernah mendapat diskon lebih kecil. (benar) *Kalimat ini bisa diperiksa tanpa mengulang rumusnya.*

**3. Apa yang terjadi di baris kedua?**
```solidity
vm.prank(budi);
token.transfer(ani, token.balanceOf(budi));
```
- Budi mengirim seluruh saldonya. *Itu maksudnya, tetapi argumen dihitung lebih dulu.*
- `transfer` dikirim oleh kontrak tes. (benar) *`balanceOf` di dalam argumen adalah panggilan berikutnya, jadi `prank` habis di sana. Simpan saldonya di variabel dulu.*
- Compiler menolak. *Kodenya sah.*

**4. `bound(x, 10, 20)` menerima `x = 15`, lalu `x = 3`. Hasilnya?**
- 15 dan 13. (benar) *15 sudah di dalam rentang. Angka 0 sampai 3 dipetakan ke ujung bawah: 10 + 3.*
- 15 dan 10. *Ini kalau `bound` menjepit ke batas terdekat. Yang terjadi pelipatan, supaya masukan berbeda tetap menjadi angka berbeda.*
- 15, dan masukan kedua dibuang. *Itu pekerjaan `vm.assume`.*

**5. Kontrak lelang: penawar tertinggi lama mendapat uangnya kembali saat ada tawaran baru. Selama lelang berjalan, kalimat mana yang harus benar sesudah panggilan apa pun?**
- Penawar terakhir selalu menang. *Tergantung aturan lelangnya, dan tidak bisa diperiksa di tengah jalan.*
- Isi kontrak tidak kurang dari tawaran tertinggi yang tercatat. (benar) *Bisa diperiksa sesudah setiap tawaran, dan tidak bergantung pada urutannya.*
- Setiap tawaran sama dengan 1 HYPE. *Tidak ada aturan seperti itu.*

**6. Invariant test lulus. Laporannya menunjukkan 25.600 panggilan, dan 25.600 di antaranya revert. Artinya?**
- Kontraknya sangat aman. *Tidak ada satu pun keadaan baru yang tercapai.*
- Tidak ada yang diuji selain keadaan awal. (benar) *Dengan `fail_on_revert = false`, revert tidak dianggap gagal. Perbaiki handler, atau nyalakan `fail_on_revert`.*
- Forge rusak. *Forge melakukan yang diminta.*

**7. Fork test memeriksa `assertEq(whype.totalSupply(), 5_000_000 ether)`. Kemarin lulus, hari ini gagal. Kodenya tidak berubah. Kenapa?**
- Forge lupa membersihkan cache. *Membersihkan cache tidak akan mengembalikan angka kemarin.*
- Orang lain memakai WHYPE sejak kemarin. (benar) *Fork mengambil keadaan chain saat ini. Periksa selisih yang dibuat tesmu sendiri.*
- WHYPE punya bug. *Total yang berubah itu wajar: siapa pun bisa membungkus HYPE.*

Angka 5.000.000 di kuis 7 hanya contoh, dan harus disebut begitu.

## Wawancara

1. **"Bagaimana kamu tahu tesmu berguna?"** Poin: tes harus bisa gagal. Rusak kontraknya, dan lihat tes mana yang menangkap. Nilai tepat di batas. Persentase baris yang dilewati tidak sama dengan perilaku yang diperiksa.
2. **"Kapan kamu memakai fuzz, dan kapan invariant?"** Poin: fuzz untuk satu fungsi dengan banyak masukan. Invariant untuk banyak panggilan berurutan. Beri contoh bug yang hanya terlihat sesudah tiga panggilan. Tes satuan tetap perlu untuk error dan batas yang tepat.
3. **"Ceritakan handler yang pernah kamu tulis."** Poin: akun terbatas, masukan dibatasi `bound`, catatan sendiri yang tidak menyalin rumus kontrak, dan jalan ke keadaan tepi. Sebutkan cara membuktikan bahwa handler-nya benar-benar mencapai penarikan.
4. **"Fuzz test di CI gagal, tetapi di laptopmu lulus. Apa langkahmu?"** Poin: ambil masukan gagal dan seed dari laporan. Samakan versi forge, konfigurasi, dan kode. Jadikan masukan itu tes satuan tetap, baru perbaiki.
5. **"Apa yang tidak bisa dibuktikan fork test di HyperEVM?"** Poin: RPC resmi hanya memberi keadaan terbaru. HyperCore bukan bagian state EVM, jadi pembacaan bergantung pada dukungan alat dan tindakan ke HyperCore tidak diproses. Fork juga tidak meniru urutan transaksi orang lain.

## Hasil uji dengan forge asli

forge 1.11.0, PowerShell 5.1, 2026-12-26. "Lead" berarti dijalankan lead. Selain itu dijalankan penulis di salinan proyek.

| Yang diuji | Hasil |
|---|---|
| Kerangka awal, `forge test` | 7 lulus. Invariant selalu dilaporkan sebagai satu tes, jadi dengan jawaban jumlahnya tetap 7 |
| `forge install` forge-std | Berhasil dari klon lokal (tanpa jaringan). Menulis `.gitmodules`, `lib/forge-std`, dan `foundry.lock`. Lead mengujinya lewat jaringan |
| `check.ps1` per tahap | Kerangka: enam LOLOS. Tugas 1: A. Tugas 2: D. Tugas 3: B. Tugas 4 dan 5: tidak ada yang baru. Langkah A: E. B: C. C: F. D: A lewat invariant |
| Pengecilan | C menjadi 3 panggilan, E 1, F 2, setiap kali |
| Laporan fuzz | `args` adalah masukan sebelum `bound`. B: `[0, 1]`. Bug `uint8`: `[256]` |
| `invariant_NobodyEverWithdraws` | Gagal, dikecilkan menjadi 2 panggilan |
| Handler tanpa setoran (lead) | Semua lulus, 0 revert |
| Kegagalan lama di `cache/` | Kontrak benar tetap lulus. Paling banyak muncul peringatan |
| Pesan kesalahan umum di bagian 4 | Keempatnya disalin dari keluaran forge |
| `forge snapshot`, `--diff`, `forge inspect` | Lihat bagian 7 |
| `jar.unlockAt = newUnlockAt` tanpa `uint64(...)` | Ditolak compiler |
| anvil, `forge create`, `cast send`, `cast call`, `cast storage` | Seperti di pelajaran, termasuk alamat kontrak |
| Profil `fork`, `cast call` ke mainnet | Dua tes lulus, sekitar 1,4 detik. Total WHYPE terbaca |
| Precompile dan CoreWriter di fork (lead) | Lihat bagian 9 |
| `forge init` | Berhasil dari klon lokal |

**Belum diuji:**

| Yang belum | Yang diharapkan |
|---|---|
| Enam baris pemasangan, perubahan Path, dan jendela baru | `forge --version` menyebut 1.11.0 di jendela baru |
| Unduhan solc 0.8.39 otomatis | Terunduh saat `forge test` pertama. Di pengujian, compiler diberikan dari file lokal |
| `forge install OpenZeppelin/openzeppelin-contracts@v5.6.1` dengan path panjang mati | Berhasil, atau `Filename too long` yang jalan keluarnya ada di pelajaran |
| Defender dan Smart App Control terhadap file dari foundryup | Tidak memblokir. Tanda tangan Sigstore juga hanya dibaca dari kodenya |

## Keputusan yang sudah diterima

- Foundry dikunci di 1.11.0. Proyek di `C:\web3\hypejar`. `fail_on_revert = true`. Enam versi rusak dipertahankan.
- `.gitignore` ikut di `proyek/`. `.gitattributes` ditambahkan supaya `git add` pertama tidak menampilkan belasan peringatan akhir baris.
- Precompile baca ada di fork `forge test` sejak v1.11.0, tidak ada di fork anvil dan tes lokal. Modul 12 perlu tahu.
