# Brief modul 15: Frontend dApp

Pelajar sudah menulis kontrak, memakai Foundry, dan membuat bot TypeScript, tetapi belum pernah memakai React. Modul ini membuat tampilan untuk sebuah vault: menyambungkan dompet, membaca saldo, memberi izin, menyetor, dan melaporkan nasib transaksi dengan jujur.

Singkatan sumber: `HL/` berarti `https://hyperliquid.gitbook.io/hyperliquid-docs/`. Kode lengkapnya ada di `lab/`, `proyek/vault-ui/`, dan `jawaban/vault-ui.diff`.

## Tujuan

Setelah modul ini pelajar bisa:

1. Menjelaskan apa yang dikerjakan halaman, dompet, RPC, dan kontrak, serta mengapa halaman tidak pernah memegang kunci.
2. Menulis komponen React dengan props, state, dan efek yang dibersihkan.
3. Mengubah teks pengguna menjadi `bigint` tanpa kehilangan satu unit pun.
4. Menulis mesin status transaksi yang membedakan ditolak, terkirim, revert, diganti, lama, dan gagal di HyperCore.
5. Menentukan langkah berikutnya untuk setoran: izin, harga, batas minimum, lalu setor.
6. Menyusun pesan `permit` dan menjelaskan risikonya.
7. Memeriksa antarmuka dari sisi keamanan: besar izin, alamat, chain, dan isi yang ditandatangani.
8. Menjelaskan apa yang dikerjakan wagmi dan apa yang tetap menjadi tugasnya sendiri.

**Hasil nyatanya:** dua lab TypeScript yang lulus, dan halaman lokal `C:\web3\vault-ui` yang menyetor 1.000 pUSD latihan ke vault di anvil.

| Di luar modul ini | Tempatnya |
|---|---|
| Rumus share, penyetor pertama, izin tanpa batas dari sisi kontrak | Modul 6 |
| Slippage saat menyetor ke vault | Modul 10 bagian 6 |
| Blok kecil dan besar dari sisi pengirim, batas RPC resmi | Modul 11 |
| CoreWriter, jeda, dan cara memeriksa hasil aksi | Modul 13 |
| Dasar TypeScript, EIP-712 | Modul 14 bagian 3 dan 5 |
| Tampilan untuk `HypeVault` milik pelajar | Modul 16, ditulis pelajar sendiri |

## Keputusan rancangan

- **Logika di lab, React di proyek.** Dua lab berisi fungsi murni tanpa React. Pelajar menyalin kode labnya sendiri ke proyek, jadi halaman yang berjalan memakai mesin status buatannya.
- **React dan viem langsung.** wagmi hanya dijelaskan, tanpa contoh kode, karena wagmi tidak terpasang dan contohnya belum pernah dijalankan.
- **Vault latihan, bukan `HypeVault`.** `PracticeUSD` dan `PracticeVault` kecil, tanpa CoreWriter dan tanpa NAV dari HyperCore. "Imbal hasil" adalah token yang dicetak ke alamat vault.
- **Dompet latihan menggantikan ekstensi.** Bentuknya sama dengan dompet asli (EIP-1193), dengan jendela konfirmasi yang bisa ditolak. Ia tidak menyimpan kunci: anvil yang menandatangani.
- **Dompet latihan sengaja mulai di chain 1.** Pelajar langsung bertemu keadaan "jaringan salah", bukan hanya membacanya.
- **Batas gas dompet latihan tetap 1.000.000.** Tanpa itu, transaksi yang akan revert berhenti di perkiraan gas dan pelajar tidak pernah melihat receipt `reverted`.
- **Semua tahap wajib selesai tanpa dana dan tanpa ekstensi.** Dompet asli adalah pilihan di akhir.
- **Tidak pernah meminta private key atau seed phrase.** Jangan menyuruh pelajar mengimpor kunci anvil ke dompet. Kunci itu publik, jadi siapa pun bisa mengambil dana yang masuk ke akun yang sama di jaringan asli.
- **Jangan menampilkan jawaban lab di pelajaran.** Potongan dari `solusi.ts` tidak boleh muncul di `pelajaran.mdx`.

## Fakta

Tabel ini diperiksa `scripts/cek-fakta.mjs`. "Diuji" berarti dicoba langsung. Uji ke jaringan asli hanya membaca.

### Dompet dan browser

| Fakta | Sumber | Dicek |
|---|---|---|
| Dompet memberi halaman satu objek dengan `request({ method, params })`, `on`, dan `removeListener` | https://eips.ethereum.org/EIPS/eip-1193 | 2026-12-27 |
| Kode galat: 4001 pengguna menolak, 4100 akun atau metode belum diizinkan, 4200 metode tidak didukung, 4900 terputus dari semua chain, 4901 tidak terhubung ke chain yang diminta | https://eips.ethereum.org/EIPS/eip-1193 | 2026-12-27 |
| Event `accountsChanged` membawa daftar alamat, `chainChanged` membawa ID chain sebagai string heksadesimal | https://eips.ethereum.org/EIPS/eip-1193 | 2026-12-27 |
| Akses akun diminta lewat `eth_requestAccounts` | https://eips.ethereum.org/EIPS/eip-1102 | 2026-12-27 |
| `wallet_switchEthereumChain` menerima `{ chainId }` heksadesimal, mengembalikan `null` kalau berhasil. Dompet boleh menolak. Status EIP: Stagnant, tetapi dipakai luas | https://eips.ethereum.org/EIPS/eip-3326 | 2026-12-27 |
| `wallet_addEthereumChain`: hanya `chainId` yang wajib menurut parameternya, tetapi dompet harus menolak kalau `rpcUrls` kosong, kalau URL memakai `http:`, atau kalau `eth_chainId` dari RPC tidak cocok. Chain yang ditambahkan tidak boleh dianggap otomatis terpilih. Status EIP: Stagnant | https://eips.ethereum.org/EIPS/eip-3085 | 2026-12-27 |
| Beberapa dompet yang terpasang berebut `window.ethereum`, dan yang dimuat terakhir biasanya menang. EIP-6963 menggantinya dengan event browser supaya pengguna memilih | https://eips.ethereum.org/EIPS/eip-6963 | 2026-12-27 |
| EIP-6963: tiap dompet mengirim `uuid`, `name`, `icon`, dan `rdns`. Semuanya bisa dipalsukan, dan `icon` harus ditampilkan lewat `<img>` supaya skrip di dalam SVG tidak berjalan | https://eips.ethereum.org/EIPS/eip-6963 | 2026-12-27 |
| EIP-712 mewajibkan `EIP712Domain` di `types` untuk `eth_signTypedData_v4`. `walletClient.signTypedData` menambahkannya. anvil menerima pesan dengan maupun tanpa itu | https://eips.ethereum.org/EIPS/eip-712, dan diuji: anvil 1.11.0 dan viem 2.58.15 | 2026-12-27 |

### Permit

| Fakta | Sumber | Dicek |
|---|---|---|
| `permit(owner, spender, value, deadline, v, r, s)` menyetel allowance menjadi `value` dan menaikkan `nonces[owner]` satu. Revert kalau waktu blok lebih dari `deadline`, nonce salah, atau tanda tangan bukan dari `owner` | https://eips.ethereum.org/EIPS/eip-2612 | 2026-12-27 |
| Siapa pun boleh mengirim `permit` yang sudah ditandatangani, termasuk mendahului pengirim yang dimaksud. Hasil allowance-nya sama | https://eips.ethereum.org/EIPS/eip-2612, Security Considerations | 2026-12-27 |
| DAI memakai `permit` versi lama dengan `allowed` (bool) dan `expiry`, jadi tanda tangannya berbeda | https://eips.ethereum.org/EIPS/eip-2612, Backwards Compatibility | 2026-12-27 |
| `DOMAIN_SEPARATOR` harus unik untuk kontrak dan chain, supaya tanda tangan tidak bisa dipakai di tempat lain. `owner` tidak boleh alamat nol | https://eips.ethereum.org/EIPS/eip-2612 | 2026-12-27 |
| Deadline membatasi lama tanda tangan bisa disimpan pengirim. Persoalan urutan pada `approve` juga berlaku untuk `permit` | https://eips.ethereum.org/EIPS/eip-2612, Security Considerations | 2026-12-27 |
| `eip712Domain()` memberi nama, versi, chain, dan alamat yang dipakai domain. Token latihan menjawab `Practice USD`, `1`, 31337, dan alamat token | https://eips.ethereum.org/EIPS/eip-5267; Diuji: anvil 1.11.0 | 2026-12-27 |
| Allowance sebesar `type(uint256).max` tidak pernah dikurangi | Diuji: node_modules/@openzeppelin/contracts 5.6.1, `ERC20._spendAllowance` | 2026-12-27 |
| Selector galat: `ERC2612InvalidSigner` `0x4b800e46`, `ERC2612ExpiredSignature` `0x62791302`, `ERC20InsufficientAllowance` `0xfb8f41b2`, `TooFewShares` `0xe2ce129e` | Diuji: Foundry 1.11.0 | 2026-12-27 |

### HyperEVM untuk frontend

| Fakta | Sumber | Dicek |
|---|---|---|
| Tambah jaringan mainnet: Chain ID 999, nama `Hyperliquid`, RPC `https://rpc.hyperliquid.xyz/evm`, explorer `https://hyperevmscan.io/`, simbol HYPE. Bisa lewat Chainlist atau manual | HL/onboarding/how-to-use-the-hyperevm | 2026-12-27 |
| `eth_chainId` menjawab `0x3e7` (999) di mainnet dan `0x3e6` (998) di testnet | Diuji: `eth_chainId` di `https://rpc.hyperliquid.xyz/evm` dan `https://rpc.hyperliquid-testnet.xyz/evm` | 2026-12-27 |
| RPC resmi mengizinkan panggilan langsung dari browser: `access-control-allow-origin: *` di mainnet dan testnet | Diuji: `OPTIONS` ke kedua RPC resmi dengan `Origin` localhost port 5173 | 2026-12-27 |
| `eth_getTransactionReceipt` untuk hash yang tidak dikenal menjawab `null`, bukan galat. Jadi `null` berarti "belum ada kabar" | Diuji: hash karangan di kedua RPC resmi | 2026-12-27 |
| RPC resmi tidak punya `eth_sendTransaction` (`-32601 Method not found`). Metode itu dijawab oleh dompet | Diuji di kedua RPC resmi | 2026-12-27 |
| Multicall3 terpasang di `0xcA11bde05977b3631167028862bE2a173976CA11` di kedua jaringan | Diuji: `eth_getCode` tidak kosong di kedua RPC resmi | 2026-12-27 |
| "There are currently no official frontend components of the EVM" dan RPC resmi tidak punya websocket | HL/for-developers/hyperevm | 2026-12-27 |
| Urutan pemrosesan: blok L1, blok EVM, transfer EVM ke Core, aksi CoreWriter | HL/for-developers/hyperevm/interaction-timings | 2026-12-27 |
| Aksi dari CoreWriter ditunda "for up to a few seconds", dan docs meminta kontrak menganggap setiap aksi bisa gagal | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-27 |
| Mengirim aset selain HYPE ke `0x2222222222222222222222222222222222222222` menghilangkan aset itu | HL/onboarding/how-to-use-the-hyperevm | 2026-12-27 |
| Blok kecil: 1 detik dan 3 juta gas. Blok besar: 1 menit dan 30 juta gas. Pilihannya per pengguna Core lewat `usingBigBlocks`, dan harus dimatikan lagi untuk kembali ke blok kecil | HL/for-developers/hyperevm/dual-block-architecture | 2026-12-27 |
| Mempool menerima 8 nonce berikutnya untuk tiap alamat, dan membuang transaksi yang berumur lebih dari 1 hari | HL/for-developers/hyperevm/dual-block-architecture | 2026-12-27 |
| Transaksi di blok 54951682 (2026-12-26 18:01:58 UTC) berstatus 1, memakai 50.999 gas, dan menerbitkan satu aksi CoreWriter | Diuji: RPC mainnet, blok 54951682 | 2026-12-27 |
| Aksi dari transaksi itu ditolak HyperCore 483 ms kemudian: `Insufficient balance for withdrawal.` | Diuji: explorer API, blok L1 1272186495 | 2026-12-27 |
| `eth_gasPrice` 0,1 gwei dan `eth_maxPriorityFeePerGas` 0 di kedua jaringan. `eth_getTransactionByHash` untuk hash tak dikenal menjawab `null` | Diuji: kedua RPC resmi | 2026-12-27 |

### viem, React, Vite, wagmi

| Fakta | Sumber | Dicek |
|---|---|---|
| viem 2.58.15 punya `hyperEvm` (999) dan `hyperliquidEvmTestnet` (998) di `viem/chains`. Yang testnet tidak punya alamat explorer | Diuji: node_modules/viem 2.58.15 | 2026-12-27 |
| `waitForTransactionReceipt`: `confirmations` bawaan 1, `timeout` bawaan 180.000 ms, `onReplaced` memberi `reason`: `repriced`, `cancelled`, atau `replaced` | https://viem.sh/docs/actions/public/waitForTransactionReceipt | 2026-12-27 |
| viem mengubah kode 4001 menjadi `UserRejectedRequestError` dan 4902 menjadi `SwitchChainError` | https://github.com/wevm/viem/blob/main/src/utils/buildRequest.ts | 2026-12-27 |
| Mengambil data di `useEffect` butuh pembersihan dengan penanda `ignore`, supaya jawaban lama tidak menimpa yang baru | https://react.dev/learn/synchronizing-with-effects | 2026-12-27 |
| Strict Mode saat development menjalankan setup dan cleanup efek satu kali tambahan | https://react.dev/reference/react/useEffect | 2026-12-27 |
| Vite hanya membuang tipe, tidak memeriksanya. Pemeriksaan tipe dijalankan terpisah dengan `tsc --noEmit` | https://vite.dev/guide/features | 2026-12-27 |
| Variabel berawalan `VITE_` masuk ke bundel dan bisa dibaca semua pengunjung | https://vite.dev/guide/env-and-mode | 2026-12-27 |
| wagmi: hook React di atas viem, koneksi ke banyak dompet, cache TanStack Query, penyegaran saat akun, chain, atau blok berubah | https://wagmi.sh/react/comparisons | 2026-12-27 |
| wagmi butuh `WagmiProvider`, `QueryClientProvider`, dan `createConfig`. `useWriteContract` memberi `isPending` untuk dompet, `useWaitForTransactionReceipt` memberi status di chain | https://wagmi.sh/react/guides/write-to-contract | 2026-12-27 |
| `parseUnits(teks, 6)` membulatkan digit yang berlebih: `1.0000005` menjadi 1000001, `1.0000004` menjadi 1000000, dan `0.9999999` menjadi 1000000. Ia juga menerima `-1`, `.5`, dan `1.`. Koma, teks kosong, `1e3`, dan `0x10` ditolak | Diuji: viem 2.58.15 | 2026-12-27 |
| `8.2 * 1e6` menghasilkan 8199999.999999999, jadi `Math.floor` memberi 8199999. Dari 99.999 jumlah berdesimal dua antara 0,01 dan 999,99, ada 1.196 yang salah satu unit dengan cara itu. `1.1 * 1e18` menjadi 1100000000000000128 | Diuji: Node 24.18.0 | 2026-12-27 |
| Penolakan pengguna datang terbungkus. `writeContract`: `ContractFunctionExecutionError`, `cause` `TransactionExecutionError`, `cause` `UserRejectedRequestError` dengan `code` 4001. `signTypedData`: `UserRejectedRequestError` langsung di lapisan luar | Diuji: viem 2.58.15 dengan penyedia yang melempar 4001 | 2026-12-27 |
| Dompet di chain lain: `writeContract` dengan `chain` gagal sebagai `ChainMismatchError` di `cause`, sebelum dompet diminta mengirim | Diuji: viem 2.58.15, `eth_chainId` dibuat 0x1 | 2026-12-27 |
| Transaksi yang revert di blok: `waitForTransactionReceipt` selesai normal dengan `status: 'reverted'`, tidak melempar | Diuji: anvil 1.11.0 dan viem 2.58.15 | 2026-12-27 |
| Transaksi yang dibatalkan lewat nonce yang sama: `onReplaced` memberi `cancelled`, lalu janjinya selesai dengan receipt pengganti, `status: 'success'`. `replaced` sama. `repriced` juga berganti hash, tetapi isinya sama | Diuji: anvil 1.11.0 dan viem 2.58.15 | 2026-12-27 |
| Sesudah `WaitForTransactionReceiptTimeoutError`, transaksi yang sama masih bisa masuk blok dan berhasil | Diuji: anvil 1.11.0, `timeout: 1000` | 2026-12-27 |
| anvil menjawab `eth_accounts`, `eth_sendTransaction`, dan `eth_signTypedData_v4` untuk akun ujinya, jadi dompet latihan tidak perlu menyimpan kunci | Diuji: anvil 1.11.0 | 2026-12-27 |
| `addChain({ chain: hyperEvm })` memakai nama `HyperEVM`, berbeda dari docs (`Hyperliquid`). `switchChain({ id: 998 })` mengirim `0x3e6` | Diuji: anvil 1.11.0 dan viem 2.58.15 | 2026-12-27 |
| Definisi chain HyperEVM di viem memuat Multicall3 dan tidak memuat `blockTime` | Diuji: node_modules/viem 2.58.15 | 2026-12-27 |
| Alamat tanpa kode: `readContract` dan `simulateContract` gagal dengan "returned no data". `approve` yang dikirim langsung berstatus `success`, 0 event, 21.572 gas | Diuji: anvil 1.11.0 dan viem 2.58.15 | 2026-12-27 |
| wagmi 3 mengganti nama `useAccount` menjadi `useConnection` | https://github.com/wevm/wagmi/blob/main/site/react/guides/migrate-from-v2-to-v3.md | 2026-12-27 |
| Di wagmi 3, paket untuk tiap connector dompet dipasang sendiri | https://github.com/wevm/wagmi/blob/main/site/shared/migrate-from-v2-to-v3.md | 2026-12-27 |
| Contoh resmi `useWaitForTransactionReceipt` menampilkan menunggu, terkonfirmasi, dan galat saja | https://github.com/wevm/wagmi/blob/main/site/react/guides/write-to-contract.md | 2026-12-27 |

## Angka rujukan

### Alamat di anvil

Selalu sama, karena alamat kontrak ditentukan oleh alamat pemasang dan nonce.

| Peran | Alamat |
|---|---|
| Token pUSD (6 desimal) | `0x5FbDB2315678afecb367f032d93F642f64180aa3` |
| Vault pvUSD (6 desimal) | `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512` |
| Akun 0: pemasang, penyetor lama 40.000 pUSD | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` |
| Akun 1: pengguna, 5.000 pUSD | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` |
| Akun 2: akun kedua dompet latihan, 0 pUSD | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` |

### Share untuk setoran 1.000 pUSD

`share = aset * (S + 1) / (A + 1)`, dalam unit 6 desimal, dibulatkan ke bawah. Minimum memakai toleransi 50 bps.

| Isi vault sebelum setoran | Share | Minimum |
|---|---|---|
| 40.000 share, 40.000 pUSD | 1.000 (1.000.000.000 unit) | 995 (995.000.000) |
| 40.000 share, 50.000 pUSD | 800 (800.000.000) | 796 (796.000.000) |
| 41.000 share, 51.000 pUSD | 803,921568 (803.921.568) | 799,90196 (799.901.960) |

1.000 share di vault berisi 41.000 share dan 51.000 pUSD bernilai 1.243,902439 pUSD.

### Gas di anvil

| Transaksi | Gas |
|---|---|
| `approve` pertama, tepat 1.000 pUSD | 46.353 |
| `approve(vault, 0)`, mencabut izin | 24.417 |
| `depositWithMin`, share pertama untuk penerima ini | 72.522 |
| Izin lalu setor, dua transaksi | 118.875 |
| `depositWithPermit`, satu transaksi | 106.102 |
| `approve` ke alamat tanpa kode | 21.572 |

### Calldata izin

Tepat 1.000 pUSD:

```text
0x095ea7b3
000000000000000000000000e7f1725e7734ce288f8367e1bb143e90bb3f0512
000000000000000000000000000000000000000000000000000000003b9aca00
```

Tanpa batas:

```text
0x095ea7b3
000000000000000000000000e7f1725e7734ce288f8367e1bb143e90bb3f0512
ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff
```

Angka yang kedua, dibaca dengan 6 desimal, adalah 115792089237316195423570985008687907853269984665640564039457584007913129,639935 pUSD.

### Permit acuan

Untuk `chainId` 31337, nonce 0, jumlah 1.000.000.000, dan deadline 1798158000, hash EIP-712 dari kontrak token adalah `0xf65509dfc3b4fc379562fcb5aab525c378934f5f2ebda978618ab77008f7f122`. Pemiliknya akun 1, `spender`-nya vault.

## Pelajaran

Target 5.000 sampai 6.000 kata. Jangan mengulang isi modul yang ditautkan.

| # | Bagian | Gagasan utama | Kata |
|---|---|---|---|
| 1 | Siapa mengerjakan apa | Halaman menyusun permintaan, dompet menandatangani, RPC meneruskan, kontrak memutuskan | 450 |
| 2 | React untuk orang Python | Komponen adalah fungsi yang dijalankan ulang. Yang diingat hanya state | 550 |
| 3 | Efek, pembersihan, dan jawaban yang terlambat | Yang hidup di luar komponen harus dibersihkan, dan jawaban lama tidak boleh menang | 600 |
| 4 | Jumlah: dari teks ke `bigint` | Jangan lewat `number`, dan tolak bentuk yang meragukan | 450 |
| 5 | Nasib sebuah transaksi | Hash berarti terkirim. Hanya receipt yang menjawab berhasil atau tidak | 600 |
| 6 | HyperEVM di layar | Chain, blok besar, dan aksi HyperCore menambah keadaan yang harus ditampilkan. Visual, lalu Lab 1 | 650 |
| 7 | Izin, harga, dan batas minimum | Hitung satu langkah berikutnya dari data sekarang | 400 |
| 8 | Permit | Satu tanda tangan menggantikan transaksi izin, dan membawa risikonya sendiri. Lalu Lab 2 | 500 |
| 9 | Antarmuka yang aman | Pengguna hanya bisa menyetujui apa yang bisa ia baca | 500 |
| 10 | Proyek: `vault-ui` | Jalankan, rusak, lalu tambahkan bagianmu | 800 |
| 11 | wagmi dan dompet asli | Pustaka mengurus sambungan, bukan makna status | 300 |
| 12 | Tiga hal yang perlu diingat, lalu wawancara | | 150 |

### Bagian 1: siapa mengerjakan apa

Buka dengan satu setoran, lalu ikuti jalannya:

| Pihak | Mengerjakan | Tidak pernah |
|---|---|---|
| Halaman | Membaca rantai lewat RPC, menyusun calldata, menampilkan status | Memegang kunci |
| Dompet | Menyimpan kunci, menampilkan permintaan, menandatangani, mengirim | Menjamin kontraknya jujur |
| RPC | Menjawab bacaan, meneruskan transaksi | Menandatangani. RPC resmi menjawab `-32601` untuk `eth_sendTransaction` |
| Kontrak | Memeriksa semua syarat | Percaya pada halaman. Siapa pun bisa memanggilnya tanpa halamanmu |

Untuk orang FastAPI: halaman adalah klien yang kodenya terbuka. Semua pemeriksaan di halaman hanya kenyamanan, yang mengikat adalah `require` di kontrak. Variabel `VITE_` pun ikut terkirim ke pengunjung.

Dompet memberi halaman satu objek (EIP-1193):

```ts
export type Dompet = {
  request(p: { method: string; params?: any }): Promise<any>;
  on(nama: string, f: (isi: any) => void): void;
  removeListener(nama: string, f: (isi: any) => void): void;
};
```

Tiga pemakaiannya, dipotong dari `App.tsx`:

```ts
const [alamat] = await d.request({ method: 'eth_requestAccounts' });
const chain = await d.request({ method: 'eth_chainId' });
dompet.on('chainChanged', setChainDompet);
```

Kode galat yang dipakai modul ini: 4001 ditolak pengguna, 4100 belum diizinkan, 4200 metode tidak dikenal, 4901 chain lain, 4902 chain belum ada di dompet. Alamat dompet bukan bukti login. Halaman yang butuh login harus meminta tanda tangan, dan itu di luar modul ini.

### Bagian 2: React untuk orang Python

```tsx
import { useState } from 'react';

export function Tombol({ nama }: { nama: string }) {
  let biasa = 0;                          // dibuat ulang tiap kali fungsi ini dijalankan
  const [ingat, setIngat] = useState(0);  // disimpan React di antara dua kali jalan

  function tekan() {
    biasa += 1;
    setIngat((n) => n + 1);
  }
  return <button onClick={tekan}>{nama}: biasa {biasa}, ingat {ingat}</button>;
}
```

Sebelum hasilnya ditampilkan, tanya dengan `<Kuis>`: sesudah dua kali klik, tulisannya apa? Jawabannya `Klik: biasa 0, ingat 2`.

| Istilah | Padanan |
|---|---|
| Komponen | Fungsi yang mengembalikan tampilan. Namanya diawali huruf besar |
| Props | Argumen fungsi, dikirim sebagai atribut: `<Tombol nama="Klik" />` |
| State | Nilai yang disimpan React untuk komponen itu, di antara dua kali jalan |
| `setIngat((n) => n + 1)` | Meminta React menjalankan fungsi ini lagi dengan nilai baru. Nilai lama tidak diubah di tempat |
| JSX | Sintaks mirip HTML di dalam TypeScript. `{...}` berisi ekspresi, teks di dalamnya otomatis aman dari HTML asing |

Tekankan: `biasa` memang naik saat diklik, tetapi fungsi dijalankan ulang dan mulai dari 0 lagi. Tampilan adalah hasil dari state, jadi jangan menyimpan hal yang bisa dihitung. Contohnya di proyek, tulisan tombol dihitung dari `langkahBerikut(...)`, bukan disimpan.

Potongan ini tidak bisa dijalankan di web pelajaran. Tampilkan sebagai kode biasa.

### Bagian 3: efek dan jawaban yang terlambat

```tsx
import { useEffect, useState } from 'react';
import { createPublicClient, http } from 'viem';
import { foundry } from 'viem/chains';

const publik = createPublicClient({ chain: foundry, transport: http('http://127.0.0.1:8545') });

export function NomorBlok() {
  const [blok, setBlok] = useState<bigint>();

  useEffect(() => {
    const jam = setInterval(async () => setBlok(await publik.getBlockNumber({ cacheTime: 0 })), 1_000);
    return () => clearInterval(jam);
  }, []);

  return <p>{blok === undefined ? 'Memuat...' : `Blok ${blok}`}</p>;
}
```

Efek berjalan sesudah tampilan muncul. Fungsi yang dikembalikan adalah pembersihannya, seperti `finally` atau `__exit__`. Daftar di akhir menyebut nilai yang membuat efek dijalankan ulang, `[]` berarti sekali saja. Saat development, Strict Mode menjalankan setup dan cleanup satu kali tambahan, supaya pembersihan yang lupa cepat terlihat.

Lalu jawaban yang terlambat. Pengguna berganti dari akun A ke B. Permintaan saldo A lambat, B cepat:

| Waktu | Kejadian | Tanpa penanda | Dengan `batal` |
|---|---|---|---|
| 0 ms | Minta saldo A | | |
| 100 ms | Ganti ke B, minta saldo B | | A ditandai batal |
| 300 ms | Jawaban B datang | Saldo B | Saldo B |
| 900 ms | Jawaban A datang | **Saldo A di akun B** | Diabaikan |

Kodenya dari `Vault.tsx`:

```tsx
useEffect(() => {
  let batal = false;
  bacaData(akun).then(
    (d) => { if (!batal) { setData({ ...d, versi }); setGalatBaca(''); } },
    (g) => { if (!batal) setGalatBaca((g as Error).message); },
  );
  return () => { batal = true; };
}, [akun, versi]);
```

`versi` naik sesudah tiap transaksi, sehingga saldo dibaca ulang. Selama data belum memakai `versi` terbaru, tombol dimatikan, karena allowance yang lama bisa memunculkan langkah yang salah.

Tutup dengan reducer. `berikutnya(keadaan, kejadian)` di Lab 1 adalah fungsi murni, dan `useReducer(berikutnya, { tahap: 'siap' })` menjalankannya untuk setiap kejadian. Orang Python mengenalnya sebagai `functools.reduce(berikutnya, kejadian, awal)`. Custom hook hanyalah fungsi berawalan `use` yang memakai hook lain, contohnya `useKirim`.

### Bagian 4: jumlah

Isi: token menyimpan bilangan bulat, `decimals()` hanya petunjuk tampilan. pUSD memakai 6, HYPE dan kebanyakan token memakai 18.

| Cara | Masukan | Hasil |
|---|---|---|
| `Math.floor(Number(t) * 1e6)` | `8.2` | 8199999, kurang satu unit |
| `Number(t) * 1e18` | `1.1` | 1100000000000000128 |
| `parseUnits(t, 6)` | `1.0000005` | 1000001, dibulatkan ke atas |
| `parseUnits(t, 6)` | `1.0000004` | 1000000 |
| `parseUnits(t, 6)` | `-1` | -1000000, diterima |
| `parseUnits(t, 6)` | `1,5` | Galat |

`parseUnits` tepat untuk angka yang ditulis programmer. Untuk teks pengguna, aplikasi masih harus menolak minus dan desimal berlebih. Itu tugas `bacaJumlah` di Lab 2.

Jebakan Indonesia: `1.000` dibaca sebagai 1, bukan seribu. Menebak maksud pengguna berbahaya, jadi proyek menampilkan kembali hasil bacaannya di tombol: `2. Lihat hasil untuk 1 pUSD`. Koma ditolak dengan pesan yang memberi contoh.

Untuk menampilkan, pakai `formatUnits(n, desimal)`. Hasilnya string dan tidak lewat `number`.

### Bagian 5: nasib sebuah transaksi

| Kejadian | Yang dilihat kode | Yang boleh ditulis layar |
|---|---|---|
| Pengguna menekan Tolak | Galat, dengan `code: 4001` di dalam `cause` | "Kamu menolak". Bukan kegagalan |
| Dompet memberi hash | `0x...` | "Terkirim", bukan "berhasil" |
| Belum ada receipt | `null` | "Menunggu" |
| Batas tunggu habis | `WaitForTransactionReceiptTimeoutError` | "Lebih lama dari biasanya, jangan kirim ulang" |
| Receipt `success` | `status: 'success'` | "Berhasil", kalau transaksinya memang milik kita |
| Receipt `reverted` | `status: 'reverted'`, tanpa galat | "Gagal, gas terpakai" |
| Dibatalkan dari dompet | `onReplaced` memberi `cancelled`, receipt pengganti `success` | "Dibatalkan" |
| Biaya dinaikkan | `repriced`, hash baru | "Berhasil", dengan hash baru |

Dua jebakan yang perlu ditunjukkan. Pertama, penolakan terbungkus: `ContractFunctionExecutionError` membungkus `TransactionExecutionError`, yang membungkus galat berkode 4001. Kedua, transaksi yang dibatalkan memberi receipt `success`, karena transaksi penggantinya memang berhasil: mengirim 0 ke diri sendiri.

Menunggu dengan viem, dipotong dari `useKirim.ts`:

```ts
const r = await publik.waitForTransactionReceipt({ hash, timeout: 60_000, onReplaced: (p) => { diganti = p.reason; } });
kabari({ jenis: 'receipt', id, hash: r.transactionHash, status: r.status, diganti });
```

Simulasi sebelum mengirim (`simulateContract`) menangkap revert tanpa biaya. Simulasi bukan jaminan, karena keadaan bisa berubah sebelum transaksi masuk blok. Percobaan 5 di proyek memperlihatkannya.

### Bagian 6: HyperEVM di layar

**Chain.** Mainnet 999 (`0x3e7`), testnet 998 (`0x3e6`). Dompet memberi ID sebagai heksadesimal. `parseInt('0x3e7', 10)` menghasilkan 0, sedangkan `Number('0x3e7')` menghasilkan 999. viem sudah punya `hyperEvm` dan `hyperliquidEvmTestnet` di `viem/chains`.

Pindah jaringan memakai `wallet_switchEthereumChain`. Kalau dompet menjawab 4902, tawarkan `wallet_addEthereumChain`. viem mengirim persis ini dari `addChain({ chain: hyperEvm })`:

```json
{"method":"wallet_addEthereumChain","params":[{"chainId":"0x3e7","chainName":"HyperEVM","nativeCurrency":{"name":"HYPE","symbol":"HYPE","decimals":18},"rpcUrls":["https://rpc.hyperliquid.xyz/evm"],"blockExplorerUrls":["https://hyperevmscan.io"]}]}
```

Docs menamai jaringannya `Hyperliquid`, viem menamainya `HyperEVM`. Yang menentukan adalah ID-nya. Pengguna bisa menolak pindah, jadi tombol kirim tetap harus memeriksa chain saat ditekan.

**Dua ukuran blok.** Blok kecil tiap detik, blok besar tiap menit. Transaksi dari akun yang memakai `usingBigBlocks` bisa menunggu sampai satu menit. Itu normal, jadi "belum ada receipt" selama 40 detik bukan kegagalan. Definisi chain di viem tidak menyebut waktu blok, jadi atur `pollingInterval: 1_000` sendiri. RPC resmi tidak punya websocket.

**Berhasil di EVM, gagal di Core.** Tautkan modul 13. Contoh nyatanya: transaksi di blok 54951682 berstatus 1, lalu 483 ms kemudian HyperCore menjawab `Insufficient balance for withdrawal.` Receipt tidak bisa memuat kabar itu. Layar butuh keadaan `menungguCore`, dan hasilnya dibaca dari state HyperCore, bukan dari receipt. Kalau lama tidak ada kabar, tulis "belum ada kabar", bukan "gagal".

Urutannya: tabel di atas, visual `SiapaTahuApa`, lalu Lab 1.

### Bagian 7: izin, harga, dan batas minimum

Tautkan modul 6 dan modul 10 bagian 6, jangan ulangi rumusnya. Yang baru adalah urutannya. Setiap kali data berubah, hitung satu langkah saja:

1. Jumlahnya sah dan lebih dari nol?
2. Saldonya cukup?
3. Izinnya cukup? Kalau tidak, minta izin sebesar jumlah setoran.
4. Ada penawaran yang masih segar untuk jumlah ini? Kalau tidak, tanya `previewDeposit`.
5. Setor, dengan minimum dari penawaran itu.

Izin diperiksa sebelum harga karena transaksi izin memakan waktu. Penawaran yang diambil lebih dulu keburu basi. Penawaran juga menyimpan jumlah yang ditanyakan, supaya harga untuk 100 tidak dipakai untuk 1.000.

Simpan dulu isi daftar ini sebagai pertanyaan "urutan mana yang benar?", baru tampilkan. Jangan menampilkan kodenya, karena itu jawaban Lab 2.

### Bagian 8: permit

Cara biasa butuh dua transaksi: `approve`, lalu setor. Dengan ERC-2612, pengguna menandatangani pesan, dan kontrak lain menyerahkannya ke token lewat `permit(...)`. Pengguna tetap menyetujui dua kali, tetapi hanya satu transaksi yang dibayar.

| Field | Isi | Kalau salah |
|---|---|---|
| `domain.name`, `domain.version` | Dari `eip712Domain()` token | Hash berbeda, tanda tangan dianggap milik alamat lain |
| `domain.chainId` | Chain tempat token berada | Sama |
| `domain.verifyingContract` | Alamat **token**, bukan vault | Sama |
| `owner` | Pemilik token | Ditolak |
| `spender` | Vault | Izin jatuh ke alamat lain |
| `value` | Jumlah yang disetor | Izin berlebih |
| `nonce` | `nonces(owner)` dari token | Ditolak |
| `deadline` | Detik, bukan milidetik | Milidetik berarti berlaku puluhan ribu tahun |

Tiga hal yang perlu dijelaskan:

- **Siapa pun boleh mengirim permit yang sudah ditandatangani.** Kalau orang lain mendahului, `permit` di dalam setoran revert karena nonce sudah naik. Karena itu `PracticeVault` membungkusnya dengan `try ... catch {}`. Kalau izinnya memang tidak ada, `deposit` yang menolak.
- **Tanda tangan permit gratis dan tidak meninggalkan jejak.** Tidak ada transaksi sampai seseorang mengirimnya. Karena itu permit disukai penipu.
- **Tidak semua token punya permit.** DAI memakai bentuk yang berbeda. Sediakan jalan `approve`.

Potongan kontraknya:

```solidity
try ERC20Permit(asset()).permit(msg.sender, address(this), assets, deadline, v, r, s) {} catch {}
return depositWithMin(assets, receiver, minShares);
```

Sesudah itu Lab 2.

### Bagian 9: antarmuka yang aman

Empat pemeriksaan, masing-masing dengan bukti:

1. **Besar izin.** Tampilkan dua calldata izin dari "Angka rujukan". Izin tanpa batas tidak pernah berkurang di OpenZeppelin, jadi vault yang diretas tahun depan masih bisa menguras saldo. Minta sebesar kebutuhan, dan sediakan tombol cabut.
2. **Alamat dan chain.** `approve` ke alamat tanpa kode memberi receipt `success`, tanpa event, 21.572 gas. Tidak ada yang terjadi. `simulateContract` menangkapnya dengan pesan "returned no data". Alamat kontrak disimpan per chain di kode, bukan diterima dari URL atau isian pengguna.
3. **Isi yang ditandatangani.** Pengguna harus bisa membaca fungsi, jumlah, dan penerima. Dompet latihan menerjemahkan calldata, dan menulis `FUNGSI TIDAK DIKENAL` kalau tidak bisa. Pesan `permit` menyebut `spender` dan `value`, jadi baca keduanya sebelum setuju.
4. **Teks dari luar.** Nama token dan pesan galat bisa berisi HTML. React mengamankannya selama kamu tidak memakai `dangerouslySetInnerHTML`. Nama dan ikon dompet dari EIP-6963 juga bisa dipalsukan.

Tegaskan: halaman resmi tidak pernah meminta seed phrase. Halaman yang memintanya adalah penipuan, tanpa kecuali.

### Bagian 10

Isinya ada di `## Proyek`.

### Bagian 11: wagmi dan dompet asli

wagmi disebut di banyak lowongan. Jelaskan dengan tabel, dan tulis bahwa kodenya tidak dicoba di modul ini.

| Yang kamu tulis di `vault-ui` | Di wagmi |
|---|---|
| `Dompet`, `sambung`, `chainChanged`, `accountsChanged` | `WagmiProvider`, `createConfig` dengan connector, `useConnection` (sebelum versi 3 bernama `useAccount`) |
| `useEffect` dengan `batal`, `versi` | TanStack Query: cache, dan penyegaran saat akun, chain, atau blok berubah |
| `writeContract` dan `useKirim` | `useWriteContract` (`isPending` berarti menunggu dompet), lalu `useWaitForTransactionReceipt` |
| `berikutnya`: diganti, lama, HyperCore | Tetap tugasmu. Contoh resminya hanya menampilkan menunggu, terkonfirmasi, dan galat |

Kapan memakainya: aplikasi dengan banyak dompet, banyak halaman, atau tim yang sudah memakainya. Untuk satu halaman dengan satu kontrak, viem cukup.

Dompet asli adalah pilihan. Langkahnya ada di `## Proyek`.

### Tiga hal yang perlu diingat

1. Hash berarti terkirim. Berhasil dibaca dari receipt, dan untuk CoreWriter dari HyperCore.
2. "Belum ada kabar" bukan "gagal". Menyuruh pengguna mengirim ulang bisa menggandakan setoran.
3. Minta izin secukupnya, tampilkan apa yang ditandatangani, dan jangan pernah meminta kunci.

### Istilah saat pertama muncul

| Istilah | Penjelasan singkat |
|---|---|
| RPC | Server yang menjawab pertanyaan tentang chain dan meneruskan transaksi |
| Penyedia (provider) | Objek yang diberikan dompet ke halaman |
| Calldata | Byte yang dikirim ke kontrak: selector fungsi, lalu argumen |
| Receipt | Bukti sebuah transaksi masuk blok, dengan status dan event |
| Render | React menjalankan komponen untuk mendapat tampilan baru |
| Hook | Fungsi berawalan `use` yang memberi komponen ingatan atau efek |
| Reducer | Fungsi murni: keadaan lama dan kejadian menjadi keadaan baru |
| Mesin status | Daftar keadaan yang mungkin dan perpindahan yang diizinkan |
| Allowance | Jumlah token yang boleh diambil sebuah alamat |
| Penawaran | Hasil `previewDeposit` pada satu waktu untuk satu jumlah |
| Vite | Server development yang membuang tipe dan menyegarkan halaman. Tipe diperiksa `tsc` |

## Contoh hitungan per bagian

- **Bagian 2:** dua klik memberi `biasa 0, ingat 2`.
- **Bagian 4:** dari 99.999 jumlah berdesimal dua antara 0,01 dan 999,99, `Math.floor(Number(t) * 1e6)` salah satu unit pada 1.196 di antaranya.
- **Bagian 6:** klik di detik :08, hash di :12,2. Kalau akun memakai blok besar, blok berikutnya di :00, jadi receipt datang sekitar 48 detik sesudah hash.
- **Bagian 7:** penawaran 1.000 share dengan toleransi 50 bps memberi minimum `1.000.000.000 * 9.950 / 10.000 = 995.000.000`. Kalau 10.000 pUSD masuk ke vault sebelum setoran, hasilnya hanya 800 share, di bawah 995, jadi kontrak menolak dengan `TooFewShares(800000000, 995000000)`.
- **Bagian 7, penawaran 1 unit share:** `1 * 9.950 / 10.000 = 0`. Minimum 0 tidak melindungi apa pun, jadi hentikan dengan "jumlahnya terlalu kecil".
- **Bagian 8:** `Date.now()` 1.798.156.800.999 ms menjadi 1.798.156.800 detik. Ditambah 1.200 detik, deadline-nya 1.798.158.000.
- **Bagian 8:** izin lalu setor memakai 46.353 + 72.522 = 118.875 gas dalam dua transaksi. Dengan permit 106.102 gas dalam satu transaksi. Hematnya 12.773 gas, yang lebih terasa adalah satu kali menunggu blok.

## Kuis

| # | Bagian | Pertanyaan | Benar | Salah dan alasannya |
|---|---|---|---|---|
| 1 | 1 | Halamanmu memeriksa bahwa jumlah setoran tidak melebihi saldo. Perlukah kontrak memeriksanya juga? | Perlu. Siapa pun bisa memanggil kontrak tanpa halamanmu | "Tidak, sudah diperiksa": pemeriksaan di browser bisa dilewati. "Hanya kalau dompetnya tidak dikenal": kontrak tidak tahu dompet apa yang dipakai |
| 2 | 2 | (Tebak dulu) Sesudah dua klik, `Tombol` menulis apa? | `biasa 0, ingat 2` | "biasa 2, ingat 2": `biasa` dibuat ulang setiap kali fungsi berjalan. "biasa 0, ingat 1": setiap klik menambah satu lewat fungsi `(n) => n + 1` |
| 3 | 3 | Akun berganti dari A ke B, lalu jawaban saldo A datang terakhir. Tanpa penanda `batal`, apa yang tampil? | Saldo A di bawah alamat B | "Saldo B": jawaban terakhir yang menulis state. "Galat": tidak ada yang melempar, itulah bahayanya |
| 4 | 4 | Pengguna mengetik `1.000` dan bermaksud seribu. Apa yang sebaiknya dilakukan halaman? | Membacanya sebagai 1, lalu menampilkan "1 pUSD" di tombol sebelum mengirim | "Mengubahnya menjadi 1000": pengguna lain memang bermaksud satu. "Mengirim langsung": pengguna baru tahu sesudah transaksi selesai |
| 5 | 5 | Dompet mengembalikan hash. Apa artinya? | Transaksi sudah diserahkan ke jaringan | "Transaksi berhasil": ia masih bisa revert. "Transaksi sudah masuk blok": receipt yang membuktikannya |
| 6 | 5 | Pengguna membatalkan setoran dari dompet. `waitForTransactionReceipt` memberi `status: 'success'`. Mengapa? | Itu receipt transaksi pengganti, bukan setorannya | "Pembatalannya terlambat": kalau begitu tidak ada `onReplaced`. "viem salah": penggantinya memang berhasil |
| 7 | 6 | Sudah 40 detik tanpa receipt di HyperEVM. Apa yang ditulis layar? | "Masih menunggu, jangan kirim ulang" | "Gagal, coba lagi": transaksi blok besar bisa menunggu sampai satu menit, dan kiriman kedua bisa menggandakannya. "Berhasil": belum ada bukti |
| 8 | 6 | Transaksi yang memanggil CoreWriter mendapat receipt `success`. Kapan layar boleh menulis "Berhasil"? | Sesudah hasilnya terbaca di HyperCore | "Sekarang": receipt hanya bercerita tentang EVM. "Sesudah satu blok lagi": blok EVM berikutnya tidak membuktikan aksinya diterima |
| 9 | 7 | Mengapa izin diperiksa sebelum meminta harga? | Transaksi izin memakan waktu, dan penawaran yang diambil lebih dulu bisa basi | "Karena `previewDeposit` butuh izin": fungsi itu hanya membaca. "Tidak ada bedanya": urutan yang salah membuat pengguna meminta harga dua kali |
| 10 | 8 | Seseorang melihat permit-mu dan mengirimnya lebih dulu. Apa akibatnya untuk setoran lewat `depositWithPermit`? | Tetap berhasil, karena izinnya sudah ada dan kegagalan `permit` diabaikan | "Token dicuri": izin itu tetap untuk vault, bukan untuk pengirimnya. "Setoran revert": itu terjadi kalau `permit` tidak dibungkus `try` |
| 11 | 8 | `verifyingContract` di pesan permit diisi alamat apa? | Token | "Vault": vault adalah `spender`. "Pemilik": pemilik ada di `owner` |
| 12 | 9 | `approve` ke alamat yang salah berstatus `success`, tanpa event. Apa yang terjadi? | Alamat itu tidak punya kode, jadi tidak ada yang dijalankan | "Izinnya tercatat": tidak ada event `Approval`. "Tokennya hilang": tidak ada token yang berpindah |

Panjang jawaban benar sengaja berbeda-beda. Acak urutan pilihannya.

## Lab

Dua lab TypeScript, tanpa React dan tanpa jaringan. Keduanya hanya memakai `Hex`, `Address`, dan `hashTypedData` dari viem, yang sudah ada di `src/mesin/viem-mini.txt`.

Semua file lab sudah dijalankan.

### Lab 1: `1-status` (bagian 6)

**Diberikan:** tipe `Alasan`, `Keadaan`, dan `Kejadian`, serta tiga fungsi kosong.

**Yang ditulis pelajar:**

- `ditolakPengguna(galat)`: benar kalau `code` 4001 ada di galat itu atau di salah satu `cause`-nya.
- `bolehKirim(k)`: benar di `siap`, `salahJaringan`, `berhasil`, dan `gagal`.
- `berikutnya(k, e)`: keadaan berikutnya. Kejadian yang tidak cocok mengembalikan keadaan lama.

Perpindahan yang diizinkan:

| Dari | Kejadian | Ke |
|---|---|---|
| Semua yang `bolehKirim` | `kirim`, chain cocok | `tandaTangan` dengan `id` baru |
| Semua yang `bolehKirim` | `kirim`, chain berbeda | `salahJaringan` |
| `tandaTangan` | `galatDompet`, ditolak pengguna | `siap` |
| `tandaTangan` | `galatDompet`, sebab lain | `gagal`, alasan `dompet` |
| `tandaTangan` | `hash` | `terkirim`, `lama: false` |
| `terkirim` | `waktuHabis` | `terkirim`, `lama: true` |
| `terkirim` | `receipt`, `diganti: 'cancelled'` | `gagal`, alasan `dibatalkan` |
| `terkirim` | `receipt`, `diganti: 'replaced'` | `gagal`, alasan `digantikan` |
| `terkirim` | `receipt`, `reverted` | `gagal`, alasan `revert` |
| `terkirim` | `receipt`, `success`, memakai Core | `menungguCore` |
| `terkirim` | `receipt`, `success`, tanpa Core | `berhasil` |
| `menungguCore` | `core`, `ok` benar atau salah | `berhasil`, atau `gagal` dengan alasan `core` |

Hash yang ditampilkan sesudah receipt adalah hash dari receipt, karena `repriced` mengganti hash. Kejadian dengan `id` yang berbeda dari percobaan sekarang diabaikan.

Tabel ini boleh tampil di pelajaran sebagai spesifikasi lab.

**Tes berurutan:**

| Tes | Yang diperiksa |
|---|---|
| `test_jalan_mulus` | `siap`, `tandaTangan`, `terkirim`, `berhasil` |
| `test_jaringan_dibaca_sebagai_heks` | `0x3e6` cocok dengan 998, `0x3e7` dengan 999, `0x1` tidak. Bisa mencoba lagi dari `salahJaringan` |
| `test_mengenali_penolakan` | 4001 di lapisan luar dan dua lapis di dalam. Teks "rejected" tanpa 4001 bukan penolakan. `null` dan string tidak membuat galat |
| `test_ditolak_bukan_gagal` | Tolak kembali ke `siap`, galat lain menjadi `gagal` |
| `test_klik_dua_kali` | Tombol mati di empat keadaan berjalan, dan reducer ikut menolak kejadian `kirim` kedua |
| `test_receipt_reverted_bukan_berhasil` | `reverted` menjadi `gagal` |
| `test_transaksi_diganti` | `cancelled`, `replaced`, `repriced`, dan `repriced` yang revert |
| `test_waktu_habis_bukan_gagal` | Tetap `terkirim`, lalu receipt yang datang belakangan diterima |
| `test_menunggu_hypercore` | Berhasil hanya sesudah kabar `core`, juga sesudah `waktuHabis`. EVM revert dan pembatalan tidak menunggu Core |
| `test_kabar_dari_percobaan_lama` | `id` lama diabaikan di semua tahap |
| `test_urutan_kejadian` | Kejadian yang datang di tahap yang salah diabaikan |

`awal.ts` gagal di 10 dari 12 tes. `test_kabar_dari_percobaan_lama` dan `test_keadaan_lama_tidak_diubah` hijau sejak awal karena fungsi kosong tidak melakukan apa pun. Katakan ini di pelajaran.

| Salah (`salah-...`) | Tertangkap tes |
|---|---|
| `hash-berarti-berhasil` | `jalan_mulus`, `menunggu_hypercore` |
| `jaringan-basis-sepuluh`, memakai `parseInt(x, 10)` | `jalan_mulus`, `jaringan_dibaca_sebagai_heks`, dan empat lainnya |
| `jaringan-tidak-diperiksa` | `jaringan_dibaca_sebagai_heks` |
| `hanya-dari-siap` | `jaringan_dibaca_sebagai_heks`, `klik_dua_kali` |
| `penolakan-dari-teks` | `mengenali_penolakan` |
| `penolakan-lapisan-luar` | `mengenali_penolakan`, `ditolak_bukan_gagal` |
| `ditolak-jadi-gagal`, `galat-dompet-diabaikan` | `ditolak_bukan_gagal` |
| `kirim-saat-tanda-tangan`, `kirim-saat-menunggu-core`, `jaringan-sebelum-tombol` | `klik_dua_kali` |
| `hanya-tombol-dimatikan`, reducer tidak memeriksa `bolehKirim` | `klik_dua_kali` |
| `receipt-selalu-berhasil` | `receipt_reverted_bukan_berhasil`, `transaksi_diganti`, `menunggu_hypercore` |
| `pengganti-dianggap-berhasil` | `transaksi_diganti`, `menunggu_hypercore` |
| `hash-lama-ditampilkan` | `transaksi_diganti` |
| `semua-pengganti-gagal` | `transaksi_diganti`, `menunggu_hypercore` |
| `waktu-habis-gagal`, `waktu-habis-siap-lagi` | `waktu_habis_bukan_gagal`, `menunggu_hypercore` |
| `core-langsung-berhasil`, `core-selalu-berhasil` | `menunggu_hypercore` |
| `id-tidak-diperiksa` | `kabar_dari_percobaan_lama` |
| `tahap-tidak-diperiksa` | `urutan_kejadian` |
| `lama-lupa-core`, `core-sebelum-pengganti` | `menunggu_hypercore` |

**Varian benar:** `benar-switch`, bentuk `switch` per tahap.

**Sintaks yang belum diajarkan modul 14**, jelaskan sebelum lab: `'id' in k` untuk mempersempit union, `{ ...k, lama: true }` sebagai salinan dengan satu field diganti, dan `galat as { code?: unknown; cause?: unknown }`.

**Isi `petunjuk.md`:**

1. Tulis `bolehKirim` dulu. Fungsi itu dipakai lagi di `berikutnya`.
2. `Number('0x3e6')` sudah membaca heksadesimal.
3. Galat bisa berlapis. Pakai `while (g)`, periksa `code`, lalu pindah ke `cause`.
4. Tangani `kirim` paling awal, karena hanya kejadian itu yang membawa `id` baru.
5. Sesudahnya buang semua kejadian yang `id`-nya tidak cocok: `if (!('id' in k) || k.id !== e.id) return k;`
6. Di `receipt`, periksa `diganti` sebelum `status`. Receipt pengganti bisa `success`.

**Penyederhanaan:** tidak ada keadaan "transaksi hilang dari mempool", dan muat ulang halaman menghapus semuanya. Satu layar hanya mengikuti satu transaksi.

### Lab 2: `2-setoran` (bagian 8)

**Diberikan:** tipe `Penawaran`, `Masukan`, `Langkah`, `DataPermit`, dan `UMUR_PENAWARAN_MS = 10_000`.

**Yang ditulis pelajar:**

- `bacaJumlah(teks, desimal)`: teks menjadi unit terkecil. Hanya menerima `12` atau `12.5`, dan melempar galat untuk yang lain.
- `minimumShare(share, toleransiBps)`: dibulatkan ke bawah.
- `langkahBerikut(m)`: satu langkah, dengan urutan jumlah, saldo, izin, harga, minimum, setor.
- `pesanPermit(p)`: data EIP-712 yang berlaku 20 menit.

Aturan yang diuji: penawaran berumur 10.000 ms atau lebih dianggap basi, izin diminta sebesar jumlah setoran, dan minimum 0 menjadi `perbaiki` dengan sebab `terlaluKecil`. Bentuk `.5`, `5.`, dan `1.0000000` sengaja tidak ditentukan dan tidak diuji.

**Tes berurutan:**

| Tes | Yang diperiksa |
|---|---|
| `test_jumlah_tepat` | `8.2` menjadi 8.200.000, `0.000001` menjadi 1, dan angka 18 desimal yang tidak muat di `number` |
| `test_jumlah_ditolak` | Kosong, minus, koma, `1.000,50`, `1e3`, `0x10`, spasi, `Infinity`, tujuh desimal |
| `test_minimum_share` | 995.000.000, pembulatan ke bawah (999 menjadi 994), toleransi 0, dan 18 desimal |
| `test_masukan_diperiksa_dulu` | Kosong dan nol, saldo kurang satu unit, saldo persis cukup |
| `test_izin_seperlunya` | Izin 0, kurang satu unit, persis, dan lebih |
| `test_izin_sebelum_harga` | Tanpa izin dan tanpa penawaran, izin lebih dulu |
| `test_penawaran_basi` | Umur 9.999 ms masih segar, 10.000 ms basi |
| `test_penawaran_untuk_jumlah_lain` | Harga untuk 100 tidak dipakai untuk 1.000 |
| `test_minimum_dari_penawaran` | 800 share memberi 796. Penawaran 0 dan 1 unit dihentikan. Toleransi dan desimal diambil dari masukan |
| `test_permit_isi` | Tiap field satu per satu, dengan nama field di pesan galatnya |
| `test_permit_sama_dengan_kontrak` | Hash sama dengan hitungan kontrak token. Versi, chain, nonce, dan jumlah diambil dari masukan |

`awal.ts` gagal di semua 11 tes.

| Salah (`salah-...`) | Tertangkap tes |
|---|---|
| `lewat-number`, `lewat-number-dibulatkan` | `jumlah_tepat` |
| `delapan-belas-desimal` | `jumlah_tepat` dan enam lainnya |
| `koma-jadi-titik` | `jumlah_tepat`, `jumlah_ditolak` |
| `koma-dihapus`, `desimal-dipotong`, `minus-lolos`, `regex-tanpa-ujung` | `jumlah_ditolak` |
| `bagi-dulu` | `minimum_share` |
| `toleransi-persen` | `minimum_share` dan empat lainnya |
| `nol-lolos`, `saldo-tidak-diperiksa` | `masukan_diperiksa_dulu` |
| `saldo-kurang-dari-sama` | `masukan_diperiksa_dulu`, `minimum_dari_penawaran` |
| `izin-hanya-kalau-nol`, `izin-kekurangannya`, `izin-selalu` | `izin_seperlunya` |
| `izin-tak-terbatas` | `izin_seperlunya`, `izin_sebelum_harga` |
| `harga-sebelum-izin` | `izin_sebelum_harga` |
| `umur-dalam-detik`, `umur-tidak-diperiksa` | `penawaran_basi` |
| `penawaran-jumlah-lain`, `penawaran-lebih-besar` | `penawaran_untuk_jumlah_lain` |
| `minimum-dari-aset`, `minimum-nol-lolos`, `toleransi-tetap`, `desimal-tetap` | `minimum_dari_penawaran` |
| `permit-domain-vault`, `permit-spender-token`, `permit-deadline-ms`, `permit-deadline-selamanya`, `permit-urutan-field` | `permit_isi`, `permit_sama_dengan_kontrak` |
| `permit-nonce-nol`, `permit-versi-tetap` | `permit_sama_dengan_kontrak` |

**Varian benar:** `benar-tanpa-regex`, memakai `split('.')`.

**Sintaks yang perlu dijelaskan sebelum lab:** regex `/^\d+$/` sama dengan `re.fullmatch(r"\d+", s)`, `'5'.padEnd(6, '0')` sama dengan `'5'.ljust(6, '0')`, dan `BigInt('500')` sama dengan `int('500')`.

**Isi `petunjuk.md`:**

1. Pisahkan bagian bulat dan pecahan sebagai teks. Tidak perlu `Number` sama sekali.
2. Tambahkan nol di kanan pecahan sampai panjangnya sama dengan `desimal`, lalu gabungkan.
3. Regex butuh `^` di awal dan `$` di akhir. Tanpa keduanya, `-1` dan `1,5` lolos.
4. Kalikan dulu, baru bagi: `share * (10_000n - bps) / 10_000n`.
5. Di `langkahBerikut`, setiap syarat yang gagal langsung `return`. Urutannya sama dengan urutan di pelajaran.
6. `verifyingContract` adalah token. `spender` adalah vault.
7. `Date.now()` memberi milidetik, sedangkan kontrak memakai detik.

**Penyederhanaan:** toleransi tetap 50 bps dan umur penawaran 10 detik adalah pilihan modul ini, bukan aturan.

## Proyek

Tempatnya di repo `src/modules/15-frontend-dapp/proyek/vault-ui/`. Pelajar menyalinnya ke `C:\web3\vault-ui`, seperti di modul 8. Foundry sudah terpasang sejak modul 8.

### Menyiapkan

Di PowerShell, sekali saja. Kalau `Copy-Item` diulang, foldernya bersarang.

```powershell
New-Item -ItemType Directory -Force C:\web3 | Out-Null
Copy-Item -Recurse "C:\1. MLDL Project\HyperLearn\src\modules\15-frontend-dapp\proyek\vault-ui" C:\web3\vault-ui
Set-Location C:\web3\vault-ui
npm install
```

Lalu pelajar membuat dua file dari kode labnya: `src\status.ts` dari Lab 1 dan `src\setoran.ts` dari Lab 2. Kalau lupa, `npm run periksa` menjawab `Cannot find module './status'`.

Tiga terminal, semuanya di `C:\web3\vault-ui`:

| Terminal | Perintah | Yang terlihat |
|---|---|---|
| 1 | `npm run rantai` | anvil di `127.0.0.1:8545`, satu blok per detik, batas gas 3 juta seperti blok kecil |
| 2 | `npm run siapkan` | `Siap.`, alamat token dan vault, lalu `Pengguna 0x7099... punya 5.000 pUSD` |
| 3 | `npm run dev` | Alamat lokal dari Vite. Buka di browser |

anvil menyimpan rantainya di memori. Kalau dimatikan, jalankan `npm run siapkan` lagi. Kalau `siapkan` dijalankan dua kali pada anvil yang sama, ia berhenti dengan `anvil sudah terpakai. Matikan, nyalakan lagi, lalu ulangi.`

`npm run periksa` menjalankan `tsc` dan build. Dua peringatan boleh diabaikan: `node:worker_threads has been externalized`, dan berkas lebih dari 500 kB (539,90 kB, 169,93 kB sesudah gzip).

### Peta file

| File | Isi | Dibahas di |
|---|---|---|
| `kontrak/Latihan.sol` | Token dan vault latihan | 7, 8 |
| `siapkan.mjs` | Memasang kontrak, menyetor 40.000 pUSD, memberi pengguna 5.000 pUSD | 10 |
| `src/rantai.ts` | Chain, alamat, ABI, klien baca | 1 |
| `src/dompet-latihan.ts` | Dompet EIP-1193 dengan jendela konfirmasi | 1, 9 |
| `src/App.tsx` | Sambung dan pindah jaringan | 1, 6 |
| `src/Vault.tsx` | Membaca saldo, menulis status | 3, 5 |
| `src/useKirim.ts` | Mengirim dan mengikuti nasib transaksi | 5 |
| `src/Setor.tsx` | Isian dan satu tombol yang berganti langkah | 4, 7 |

### Percobaan

Semua hasilnya sudah dilihat di browser.

| # | Lakukan | Yang terlihat |
|---|---|---|
| 1 | Sambungkan dompet latihan, setujui | `Dompet ada di chain 1.` dan tombol pindah |
| 2 | Tekan `1. Izinkan 1000 pUSD` sebelum pindah jaringan | `Dompet ada di jaringan lain. Pindahkan dulu.` Dompet tidak terbuka |
| 3 | Pindah jaringan, tekan Izinkan, lalu Tolak | `Izin 1000 pUSD: kamu menolak di dompet` |
| 4 | Izinkan, lihat hasil, setor, setujui semuanya | Perkiraan 1.000 share, paling sedikit 995. Saldo turun dari 5.000 ke 4.000, dan 1.000 share senilai 1.000 pUSD |
| 5 | Izinkan 1.000 lagi, lihat hasil, tekan Setor. Selagi jendela dompet terbuka, jalankan `npm run hasil`, lalu setujui | `Gagal.` Transaksi revert di blok. Saldo tetap 4.000, dan 1.000 share sekarang senilai 1.243,902439 pUSD |
| 6 | Lihat hasil sekali lagi | 803,921568 share, paling sedikit 799,90196 |
| 7 | Lihat hasil, jalankan `npm run hasil`, lalu tekan Setor sebelum 10 detik | `Kontrak menolak: TooFewShares`. Simulasi menangkapnya, tidak ada yang dikirim |
| 8 | Ketik `1.000`, lalu `1,5`, lalu `9999` | Dibaca 1 pUSD, ditolak dengan contoh, saldo tidak cukup |
| 9 | Hentikan blok, kirim izin, tunggu satu menit, jalankan lagi bloknya | Sesudah sekitar 60 detik muncul `Lebih lama dari biasanya`, lalu `Berhasil` |

Untuk percobaan 9, dari terminal lain:

```powershell
cast rpc --rpc-url http://127.0.0.1:8545 evm_setIntervalMining 0
cast rpc --rpc-url http://127.0.0.1:8545 evm_setIntervalMining 1
```

Baris pertama menghentikan blok, baris kedua mengembalikannya ke satu blok per detik. Penawaran basi sesudah 10 detik, jadi di percobaan 5 dan 7 siapkan `npm run hasil` di terminal lain lebih dulu. Keduanya memakai jumlah yang sama, tetapi berakhir berbeda: di percobaan 5 keadaan berubah sesudah simulasi. Itulah alasan minimum diperiksa di kontrak.

### Bagian yang ditulis pelajar

Beri tahu kriterianya, bukan kodenya.

| # | Tugas | Selesai kalau |
|---|---|---|
| 1 | Dengarkan `accountsChanged` di `App`. Daftar kosong berarti terputus. Bersihkan pendengarnya. Beri `Vault` sebuah `key` dari akun | `dompetLatihan.gantiAkun()` di konsol browser mengganti alamat ke `0x3C44...`, saldonya 0, dan status transaksi akun lama hilang. `dompetLatihan.putus()` mengembalikan pilihan dompet |
| 2 | Ambil penawaran otomatis, 300 ms sesudah pengguna berhenti mengetik | Langkah 2 tidak perlu ditekan. Mengetik cepat tidak pernah menampilkan harga untuk jumlah lama |
| 3 | Tampilkan izin yang tersisa, dan tombol "Cabut izin" | Sesudah dicabut, langkah 1 muncul lagi |
| 4 | Tambahkan `redeemWithMin(shares, receiver, minAssets)` dan `error TooFewAssets(uint256 assets, uint256 minAssets)` ke kontrak, ABI, dan halaman | Setor 1.000, tarik semua, saldo kembali 5.000 dan share 0. Alamat vault tidak berubah |
| 5 | Jalur permit: baca `eip712Domain()` dan `nonces`, susun dengan `pesanPermit`, tanda tangani, `parseSignature`, lalu `depositWithPermit` dengan `v = yParity + 27` | Satu tanda tangan, satu transaksi, dan izin yang tersisa 0 |

Petunjuk untuk tugas 5: pakai `klien.signTypedData(isi)`, bukan memanggil `eth_signTypedData_v4` sendiri. EIP-712 mewajibkan `EIP712Domain` di dalam `types` untuk metode mentahnya, walau anvil tidak memeriksanya. Beri baris ABI `eip712Domain()` dan `nonces`.

Perluasan bebas: simpan hash di `localStorage`, supaya transaksi yang berjalan tidak hilang saat halaman dimuat ulang.

Jawaban kelima tugas ada di `jawaban/vault-ui.diff`. Jangan menautkannya dari pelajaran. Untuk mencobanya, dari Git Bash di salinan proyek: `patch -p1 < vault-ui.diff`. Jangan memakai `git apply`, karena di dalam repo lain ia bisa selesai tanpa mengubah apa pun.

### Dompet asli, pilihan

Tulis di pelajaran bahwa langkah ini belum dicoba dengan ekstensi sungguhan.

1. Tambahkan anvil secara manual di dompet sendiri: RPC `http://127.0.0.1:8545`, chain ID 31337. Lewat `wallet_addEthereumChain` dompet seharusnya menolak, karena EIP-3085 melarang URL `http:`.
2. Isi alamatmu dengan 1 HYPE dan 5.000 pUSD latihan. Jalankan di Git Bash, ganti `<alamat>`:

```bash
R=http://127.0.0.1:8545
cast rpc --rpc-url $R anvil_setBalance <alamat> $(cast to-hex 1000000000000000000)
cast send --rpc-url $R --unlocked --from 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 0x5FbDB2315678afecb367f032d93F642f64180aa3 "mint(address,uint256)" <alamat> 5000000000
```

3. Tekan "Sambungkan dompet browser", yang muncul kalau `window.ethereum` ada.

Jangan mengimpor kunci anvil ke dompet itu, dan jangan memasang kontrak latihan di jaringan asli: siapa pun bisa mencetak tokennya.

### Batas proyek ini

- Muat ulang halaman menghilangkan transaksi yang sedang berjalan dari layar.
- Transaksi yang dibuang dari mempool ditunggu tanpa akhir.
- `pakaiCore` selalu `false`, karena vault latihan tidak memakai CoreWriter. Keadaan `menungguCore` hanya dilatih di Lab 1 dan visual.

## Visual

Satu komponen di `visual/`, diimpor tanpa props. Hitungan ada di fungsi murni terpisah, dan tabel di bawah menjadi tesnya. Tidak memanggil jaringan.

### `SiapaTahuApa` (bagian 6)

**Pertanyaan:** pada detik tertentu, siapa sudah tahu apa, dan apakah layar mengatakan yang benar?

**Tampilan:** garis waktu mendatar dengan empat lajur: Dompet, Blok EVM, HyperCore, dan Layar. Sumbunya 30 detik, dan 60 detik untuk skenario blok besar. Penggeser waktu menunjukkan apa yang diketahui tiap lajur pada detik itu. Di lajur Layar tertulis kata yang tampil: "Terkirim", "Berhasil", atau "Gagal". Rentang waktu saat layar menyesatkan diberi arsir dan tulisan. Di bawahnya satu kalimat ringkasan, misalnya "Layar ini menyesatkan selama 47,8 detik".

**Pilihan layar:**

- A: hash berarti berhasil.
- B: receipt berarti berhasil, tanpa membaca status.
- C: receipt dibaca statusnya dan transaksi penggantinya.
- D: seperti C, dan menunggu hasil HyperCore.

**Sakelar:** "menyerah sesudah 30 detik", dihitung dari hash. Hanya berlaku untuk B, C, dan D.

**Hitungan:** semua waktu dalam detik sejak klik.

| Skenario | Hash | Blok | Receipt | Core |
|---|---|---|---|---|
| Berhasil | 4,2 | 5 | 5,5 | tidak ada |
| Revert | 4,2 | 5 | 5,5 | tidak ada |
| Dibatalkan, nonce sama | 4,2 | 21 | 21,5 | tidak ada |
| Blok besar | 4,2 | 52 | 52,5 | tidak ada |
| Aksi HyperCore gagal | 4,2 | 5 | 5,5 | 8,0 |

Untuk blok besar, klik terjadi di detik :08 pada jam, jadi blok di :00 berikutnya adalah detik ke-52.

Isi tabel berikut adalah kata akhir, detik munculnya, dan lama menyesatkan:

| Skenario | A | B | C | D |
|---|---|---|---|---|
| Berhasil | Berhasil 4,2; 0,8 detik | Berhasil 5,5; 0 | Berhasil 5,5; 0 | Berhasil 5,5; 0 |
| Revert | Berhasil 4,2; sampai akhir | Berhasil 5,5; sampai akhir | Gagal 5,5; 0 | Gagal 5,5; 0 |
| Dibatalkan | Berhasil 4,2; sampai akhir | Berhasil 21,5; sampai akhir | Gagal 21,5; 0 | Gagal 21,5; 0 |
| Blok besar | Berhasil 4,2; 47,8 detik | Berhasil 52,5; 0 | Berhasil 52,5; 0 | Berhasil 52,5; 0 |
| Aksi HyperCore gagal | Berhasil 4,2; sampai akhir | Berhasil 5,5; sampai akhir | Berhasil 5,5; sampai akhir | Gagal 8,0; 0 |

Aturannya: kebenaran diketahui pada `core`, atau pada `blok` kalau tidak ada Core. Kalau kata akhirnya salah, layar menyesatkan sejak kata itu muncul sampai akhir. Kalau kata akhirnya benar tetapi muncul sebelum kebenaran, lamanya adalah selisihnya.

Dengan sakelar "menyerah" menyala, hanya baris blok besar yang berubah: B, C, dan D menulis "Gagal" di detik 34,2, dan menyesatkan sampai akhir. Beri kalimat: "Pengguna yang mengirim ulang di sini bisa menyetor dua kali."

**Tertutup sampai pelajar menebak:** pilih skenario "Aksi HyperCore gagal" dengan layar C. Tanya kata di layar pada detik ke-10: **"Berhasil"** / "Gagal" / "Menunggu HyperCore". "Gagal" mengira receipt memuat hasil HyperCore. "Menunggu HyperCore" adalah layar D. Skenario dan layar lain terbuka sesudah menjawab.

**Penyederhanaan:** semua waktu karangan. Halaman menanyakan receipt sekali per detik. Jeda HyperCore dibuat 3 detik, docs hanya menyebut sampai beberapa detik. Transaksi yang dibatalkan tertahan karena biayanya terlalu rendah. Penolakan di dompet tidak digambarkan karena sudah dilatih di Lab 1.

Visual ini berbeda dari visual modul 13. Modul 13 membandingkan apa yang bisa dibaca kontrak, sedangkan yang ini apa yang boleh dikatakan layar.

Bisa dipakai dengan keyboard, perubahan diumumkan lewat `aria-live`, dan warna tidak menjadi satu-satunya tanda.

## Wawancara

| Pertanyaan | Poin jawaban |
|---|---|
| Pengguna menekan "Setor". Ceritakan semua keadaan yang ditampilkan halamanmu | Chain diperiksa, menunggu dompet, ditolak bukan gagal, hash berarti terkirim, receipt dibaca statusnya, pengganti dikenali, lama bukan gagal, dan HyperCore punya hasil sendiri |
| Bagaimana kamu mencegah setoran ganda? | Tombol mati selama ada transaksi berjalan, reducer juga menolak kejadian kedua, batas tunggu tidak menawarkan kirim ulang, dan `id` percobaan menyaring kabar lama |
| `approve` tanpa batas atau secukupnya? | Tanpa batas menghemat transaksi, tetapi risikonya bertahan sampai dicabut. Secukupnya sebagai bawaan, permit kalau tokennya mendukung, dan tombol cabut |
| Apa risiko `permit`? | Tanda tangan tanpa transaksi mudah dipancing. Siapa pun boleh mengirimnya. Batasi jumlah dan deadline, tampilkan `spender`, dan jangan biarkan permit yang didahului menggagalkan setoran |
| Mengapa jumlah token tidak boleh lewat `number`? | `number` adalah float 64 bit. `8.2 * 1e6` dibulatkan ke bawah menjadi 8199999. Olah teksnya, lalu simpan sebagai `bigint` |
| Transaksi EVM berhasil, tetapi pengguna bilang pesanannya tidak ada. Apa yang kamu periksa? | Aksi CoreWriter berjalan sesudah blok EVM dan bisa gagal tanpa mengubah receipt. Baca state HyperCore, lalu tampilkan hasilnya terpisah dari status EVM |
| Kapan kamu memakai wagmi, dan kapan cukup viem? | wagmi untuk banyak dompet, cache, dan penyegaran di aplikasi React. viem cukup untuk skrip atau satu halaman. Makna status tetap ditulis sendiri |

## Mesin

Tidak ada fungsi mesin baru yang diperlukan. `src/mesin/viem-mini.txt` ditambah `parseUnits` dan `formatUnits`.

Satu perubahan di luar modul: `tsconfig.json` di akar repo perlu mengecualikan `src/modules/*/proyek`. Tanpa itu `astro check` ikut memeriksa proyek React ini, dan gagal karena `src/status.ts` dan `src/setoran.ts` memang tidak ada di repo. Yang mengubahnya lead.

## Status

**Sudah dijalankan (2026-12-27):**

- Semua varian kedua lab di mesin lab TypeScript. Setiap varian salah tertangkap, setiap varian benar lulus.
- Proyek di anvil 1.11.0 dan Edge: sembilan percobaan di atas, kelima tugas pelajar dengan kode jawaban, serta pembatalan lewat nonce yang sama.
- Kedua potongan React di bagian 2 dan 3, di bawah Strict Mode.
- `tsc --noEmit`, `vite build`, `forge build`, `node siapkan.mjs`, `npm run periksa`, dan `npm run rantai`.
- Isi `wallet_addEthereumChain` dan `wallet_switchEthereumChain` yang dikirim viem.
- Perintah `cast` di brief ini, pada anvil.

**Belum dijalankan:**

- `npm install` dengan `package.json` ini. Versinya sama dengan yang terpasang di repo.
- `npm run siapkan` dan `npm run hasil` lewat npm. Isinya, `forge build` dan `node siapkan.mjs`, sudah dijalankan terpisah.
- Kode wagmi apa pun.
- Dompet ekstensi sungguhan, termasuk menambahkan anvil secara manual.

**Belum pasti:** jawaban tiap dompet terhadap 4902 dan URL `http:`. EIP-3326 dan EIP-3085 berstatus Stagnant, jadi perilaku dompet bisa berbeda dari teksnya.
