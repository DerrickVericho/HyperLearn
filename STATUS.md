# Status

**Fase sekarang:** Fase 1.

**Berikutnya:** Fase 2 sampai 5 berurutan. Pengguna meminta semuanya dieksekusi, jadi `siap-dicoba` tidak menahan fase berikutnya.

## Modul

Status: `antre`, `brief`, `dibuat`, `diuji`, `siap-dicoba`, `selesai`, `terhambat`. Syarat pindah ada di `blueprint-proyek.md` bagian 4.

| # | Modul | Fase | Status |
|---|---|---|---|
| 1 | Peta Hyperliquid | 2 | brief |
| 2 | Order book dan perps | 1 | siap-dicoba |
| 3 | Staking dan HIP | 2 | antre |
| 4 | Solidity untuk orang Python | 1 | siap-dicoba |
| 5 | HYPE masuk dan keluar | 2 | brief |
| 6 | Token dan komposisi | 2 | antre |
| 7 | Isi perut EVM | 3 | antre |
| 8 | Pindah ke Foundry | 3 | antre |
| 9 | Keamanan | 3 | antre |
| 10 | DeFi umum | 3 | antre |
| 11 | HyperEVM | 4 | antre |
| 12 | Baca HyperCore | 4 | antre |
| 13 | Tulis ke HyperCore | 4 | antre |
| 14 | API dan bot | 4 | antre |
| 15 | Frontend dApp | 5 | antre |
| 16 | Proyek akhir | 5 | antre |
| 17 | Masuk industri | 5 | antre |

## Keputusan

| Tanggal | Keputusan | Alasan |
|---|---|---|
| 2026-12-25 | Lab di browser, lalu Foundry mulai modul 8 | Pilihan pengguna |
| 2026-12-25 | Biaya precompile di simulator memakai hasil ukur, bukan rumus docs | Hasil di mainnet dan testnet sama, dan setengah dari rumus docs |
| 2026-12-25 | Semua fase dieksekusi tanpa gerbang persetujuan per fase | Permintaan pengguna |
| 2026-12-25 | Tes halaman memakai Edge bawaan Windows | Tidak perlu mengunduh browser |

## Belum beres

- `npm audit` melaporkan 9 kerentanan di paket turunan (alat baris perintah solc dan alat build). Perbaikan otomatisnya menurunkan solc ke 0.8.36. Web hanya jalan lokal, jadi dibiarkan dan dicek lagi tiap fase.
- Simulator baru meniru oracle (`0x807`) dan nomor blok L1 (`0x809`). Precompile lain dan CoreWriter ditambah saat modulnya dibuat.
- Definisi subagent belum pernah dijalankan. Ujian pertamanya di Fase 1.

## Titik lanjut (2026-12-25)

Fase 2 berjalan. `npm run cek` lulus. Tidak ada agent yang sedang bekerja.

- **Modul 5:** brief diterima, mesin dan Penjelajah sudah mendukung semua permintaannya. Draf tiga lab dan kontrak contoh dari penulis sudah ada di `lab/` dan `contoh/`. Belum ada: `petunjuk.md` di tiap lab, `pelajaran.mdx`, dan visual tarik berulang. Kontrol baru Penjelajah (kirim HYPE langsung, majukan waktu, saldo WHYPE) belum dicoba di browser.
- **Modul 1:** brief selesai, belum ditinjau lead. Keputusan: angka stake Hyper Foundation boleh masuk dengan sumber dan tanggal, modul 13 memuat bagian singkat CCTP, dan rekaman blok L1 cukup ringkasan dan 8 contoh.
- **Sesudahnya:** modul 6, modul 3, lalu Fase 3.
