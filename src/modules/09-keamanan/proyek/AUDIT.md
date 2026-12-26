# Laporan audit ClubVault

- Diperiksa: `src/ClubVault.sol`
- Pemeriksa:
- Tanggal:

## Ringkasan

| Nomor | Judul | Tingkat | Status |
|---|---|---|---|
| 1 | | | belum ditambal |

Yang diperiksa dan tidak bermasalah:

-

Yang tidak diperiksa:

-

## 1. (siapa) bisa (melakukan apa) karena (sebabnya)

**Tingkat:** tinggi, sedang, atau rendah. Alasannya:

**Letak:** nama fungsi dan barisnya

**Dampak:** siapa yang rugi, berapa, dan apa syaratnya

**Langkah:**

1.
2.
3.

**Bukti:** `test_Exploit_...` di `test/Exploits.t.sol`

**Saran:** perubahan paling kecil yang menutup sebabnya

---

# Contoh: laporan untuk HypeBank

HypeBank adalah bank dari lab browser. Kodenya dan buktinya ada di `test/Example.t.sol`.

## 1. Siapa pun bisa mengambil semua HYPE di bank karena saldo dicatat sesudah HYPE dikirim

**Tingkat:** tinggi. Dana semua penabung bisa diambil langsung. Modalnya kembali di transaksi yang sama, dan tidak perlu izin apa pun.

**Letak:** `HypeBank.withdrawAll`

**Dampak:** semua penabung kehilangan seluruh tabungannya. Dengan modal 1 HYPE, penyerang membawa pulang 11 HYPE dari bank yang berisi 10 HYPE milik Ani. Catatan Ani tetap 10 HYPE, tetapi tidak ada yang bisa ditarik.

**Langkah:**

1. Ani menyimpan 10 HYPE.
2. Penyerang membuat kontrak yang memanggil `withdrawAll()` lagi dari `receive()`, lalu menyetor 1 HYPE lewat kontrak itu.
3. Kontrak penyerang memanggil `withdrawAll()`. Bank mengirim 1 HYPE sebelum mengubah `balanceOf` menjadi 0.
4. `receive()` berjalan di tengah pengiriman dan memanggil `withdrawAll()` lagi. `balanceOf` masih 1 HYPE, jadi bank mengirim lagi.
5. Langkah 4 berulang sampai bank kosong.

**Bukti:** `test_Example_WithdrawAgainBeforeRecorded`

**Saran:** ubah `balanceOf[msg.sender]` menjadi 0 sebelum mengirim HYPE. Kalau nanti ada fungsi lain yang mengubah `balanceOf`, beri keduanya `nonReentrant`.
