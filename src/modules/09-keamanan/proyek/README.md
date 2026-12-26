# ClubVault

Kontrak latihan. Dibuat untuk diserang di komputermu sendiri, dan tidak boleh di-deploy untuk dipakai orang.

ClubVault adalah brankas bersama untuk token CLUB. Tugasmu: temukan celahnya, buktikan, laporkan, lalu tambal.

## Cara kerja

- Anggota menyetor CLUB dan mendapat share. Nilai share naik setiap kali tim membagikan hasil.
- `redeem` menukar share kembali menjadi CLUB.
- `cashOut` menjual share dan membayar dengan HYPE dari cadangan tim. CLUB di baliknya menjadi milik tim.

## Aturan

Tambalanmu harus menjaga semua aturan ini.

1. Anggota yang menyetor lalu menukar kembali menerima nilai yang sama, dikurangi pembulatan yang sangat kecil.
2. Hasil dari `addYield` menjadi milik anggota yang ada saat itu. Penyetor sesudahnya tidak ikut mendapat.
3. Anggota boleh menunjuk operator dengan `setOperator`. Operator boleh menukar share anggota itu sampai izinnya dicabut.
4. `cashOut` membayar menurut harga pasar yang wajar. Harga yang umurnya lebih dari 1 jam ditolak. Tepat 1 jam masih diterima.
5. Anggota boleh berupa kontrak, misalnya dompet multisig.
6. Share boleh dipindahkan dengan `moveShares`.
7. Jeda menutup `deposit` dan `cashOut` saja. `redeem` selalu terbuka.
8. Hanya tim (`owner`) yang boleh menjeda, membuka jeda, dan membagikan hasil.

Nama dan parameter fungsi tidak boleh berubah, karena website tim memakainya.

## Cakupan

| File | Diperiksa? |
|---|---|
| `src/ClubVault.sol` | Ya |
| `src/Market.sol`, `src/Interfaces.sol` | Tidak. Anggap bekerja seperti yang tertulis. Siapa pun boleh berdagang di `Shop` |

Yang boleh dianggap benar: tim jujur, tim memasang harga di `PriceFeed` setiap beberapa menit, dan CLUB adalah token OpenZeppelin biasa.

## Perintah

```powershell
forge test                  # tes milik tim, dan eksploitmu
forge test --match-path test/Exploits.t.sol -vvv
.\check.ps1                 # memeriksa eksploit, lalu tambalan
```

Folder `check/` dan `test/versi/` berisi bocoran. Buka sesudah laporanmu selesai.
