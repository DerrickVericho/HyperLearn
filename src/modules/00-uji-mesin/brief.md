# Brief: uji mesin lab

Modul teknis, bukan bagian kurikulum. Dipakai untuk menguji mesin dan sebagai contoh bentuk modul.

## Tujuan

Setelah lab ini, pelajar bisa memanggil precompile dengan `staticcall` dan menangani kegagalannya.

## Fakta

| Fakta | Sumber | Dicek |
|---|---|---|
| Precompile oracle perp ada di `0x807` dan menerima indeks aset | https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm/interacting-with-hypercore | 2026-12-25 |
| Input tidak valid menghasilkan error dan menghabiskan gas yang diberikan | https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm/interacting-with-hypercore | 2026-12-25 |
| Biaya terukur 1000 + 33 × (input + output) byte, berbeda dari rumus di docs | https://rpc.hyperliquid.xyz/evm | 2026-12-25 |

## Lab

Pelajar melengkapi `harga(uint32)`. Kesalahan yang harus tertangkap: mengabaikan nilai `ok`.
