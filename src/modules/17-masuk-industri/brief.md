# Brief modul 17: Masuk industri

Modul terakhir. Pelajar sudah punya tiga portofolio yang ia tulis sendiri: pasar pinjaman terisolasi (modul 10), `hl-gateway` (modul 14), dan `HypeVault` (modul 16). Modul ini mengubah karya itu menjadi bukti yang bisa diperiksa orang asing, lalu melatih dua hal yang belum pernah ia lakukan: memperbaiki kode orang lain dengan batas waktu, dan mempertahankan kodenya sendiri di depan pewawancara.

Nadanya terus terang. Portofolio tidak menjamin diterima. Modul ini tidak memuat peluang diterima dan tidak memuat gaji, karena tidak ada data yang cukup.

## Tujuan

Setelah modul ini, pelajar bisa:

1. Membaca lowongan web3 dan memisahkan syarat yang bisa dibuktikan dengan karya, yang bisa dikejar, dan yang tidak bisa diganti portofolio.
2. Menulis README dan CV yang setiap kalimatnya bisa diperiksa pembaca, termasuk pemakaian AI.
3. Memilih repo dan pekerjaan kecil untuk kontribusi pertama, lalu mengirim PR yang mudah ditinjau.
4. Mengenali lowongan palsu, dan tidak pernah menjalankan repo perekrut di komputer yang menyimpan kunci atau login.
5. Menyelesaikan take-home kecil: memperbaiki akar masalah, mencari yang tidak dilaporkan, dan menulis temuannya.
6. Menjelaskan kode portofolionya sendiri saat ditekan pertanyaan lanjutan.

**Hasil nyatanya:** tiga README yang sudah diperbaiki, satu CV satu halaman, satu kontribusi publik, dan dua kartu nilai LULUS dari simulasi wawancara. Arti "selesai" ada di bagian [Syarat selesai](#syarat-selesai).

| Di luar modul ini | Alasannya |
|---|---|
| Negosiasi gaji, kontrak kerja, pajak, dan visa | Bergantung pada negara dan perusahaan. Pelajaran cukup menyuruh menanyakannya sebelum tanda tangan |
| Contoh jawaban wawancara tentang tiga portofolio | Jawabannya harus milik pelajar. Pewawancara tiruan juga tidak memberikannya |
| Menilai atau menulis ulang README portofolio pelajar | Contoh sebelum dan sesudah memakai proyek karangan `gas-alarm` |
| Latihan algoritma ala LeetCode | Tidak ada posting yang dibaca menyebut bentuk tesnya, jadi tidak ada dasar untuk menyarankannya |

## Keputusan rancangan

- **Keamanan sebelum lamaran.** Bagian lowongan palsu diletakkan sebelum take-home, karena serangan yang terdokumentasi masuk lewat take-home.
- **Labnya memperbaiki kode orang lain.** Lab 1 berupa kontrak dengan empat laporan pengguna dan cacat yang tidak dilaporkan. Lab 2 berupa pembaca saldo TypeScript yang salah saat blok diganti. Keduanya tidak memakai contoh dari modul 9, 10, 13, atau 14.
- **Batas waktu dipegang pelajar.** 90 menit untuk Lab 1 dan 60 menit untuk Lab 2. Angkanya ukuran latihan, bukan kebiasaan industri yang bersumber. Tidak ada penghitung waktu di lab.
- **Kode awal tidak diberi `TODO`.** Take-home sungguhan juga tidak. Pesan tes menyebut gejala, bukan letak kesalahannya.
- **Pewawancara adalah agent yang dijalankan sebagai sesi utama**, bukan skill dan bukan subagent. Alasannya di tabel Fakta: subagent tidak cocok untuk tanya jawab panjang, dan skill tidak bisa mengunci larangan menulis sepanjang percakapan. Tool-nya hanya `Read`, `Grep`, dan `Glob`, jadi ia memang tidak bisa menulis kode untuk pelajar.
- **Satu visual**, `PetaBukti`: mencocokkan bukti pelajar dengan enam lowongan yang dibaca. Tidak ada skor peluang.
- **Tabel lowongan dipisah dari bagian Fakta.** Lowongan akan ditutup. Kalau tautannya ada di bagian Fakta, `npm run cek` akan gagal begitu halamannya hilang.

## Fakta

### Keadaan lowongan

| Fakta | Sumber | Dicek |
|---|---|---|
| Dari 22 posting yang dibaca, 17 menyebut lama pengalaman. 14 di antaranya meminta minimal 3 tahun atau lebih. Tiga sisanya mulai lebih rendah: Gauntlet 0–2 tahun, Dune 1–3, Allium 2–5 | Turunan dari tabel "Lowongan yang dibaca" | 2026-12-27 |
| Yang paling sering diminta adalah komunikasi tertulis atau lisan: 13 dari 22. Berikutnya Solidity, TypeScript, dan Rust (masing-masing 9), Python (7), SQL, Go, dan pemakaian AI (masing-masing 6), React (5) | Turunan dari tabel "Lowongan yang dibaca" | 2026-12-27 |
| Lima posting menulis bahwa open source atau proyek sampingan dihitung: Gauntlet, CoW DAO, OpenZeppelin, Alchemy (developer experience), dan ether.fi (blockchain engineer) | Turunan dari tabel "Lowongan yang dibaca" | 2026-12-27 |
| Sembilan posting meminta gelar di syarat utamanya. Empat di antaranya menerima pengalaman setara: dua dari Phantom, Mysten Labs, dan Wormhole | Turunan dari tabel "Lowongan yang dibaca" | 2026-12-27 |
| Tidak satu pun dari 22 posting menyebut Hyperliquid sebagai syarat | Turunan dari tabel "Lowongan yang dibaca" | 2026-12-27 |
| Posting Chronicle Labs yang dibaca pada 25 Desember 2026 sudah tidak tersedia, begitu juga satu posting backend Hyperliquid di papan agregator. CoW DAO dan Soter Labs di `cryptocurrencyjobs.co` masih muncul di daftar, padahal halamannya bertuliskan tidak tersedia | https://cryptocurrencyjobs.co/ | 2026-12-27 |
| Banyak perusahaan memakai papan lowongan Ashby, Greenhouse, atau Lever. API publiknya hanya memuat posting yang sedang tayang, jadi lebih bisa dipercaya daripada agregator. Contoh: papan Uniswap | https://api.ashbyhq.com/posting-api/job-board/uniswap | 2026-12-27 |
| Gauntlet menulis untuk peran awal karier: pelamar tahu kapan percaya pada keluaran AI, kapan memeriksanya, dan kapan menulis sendiri. CoW DAO menulis hal serupa: memakai AI, dan bertanggung jawab 100% atas semua yang dirilis | https://jobs.lever.co/gauntlet/2e8b0930-3890-444d-8bce-ff30228f9565 | 2026-12-27 |

### Lowongan palsu dan malware

| Fakta | Sumber | Dicek |
|---|---|---|
| FBI (17 Desember 2026): kelompok TraderTraitor dari Korea Utara membuat perusahaan palsu "CITA Lab", mengirim pesan di LinkedIn dan Maimai, lalu meminta sasaran mengerjakan tes keahlian atau meninjau kode dengan meng-clone repo. Repo itu berisi malware yang mencuri kredensial dan aset kripto | https://www.ic3.gov/PSA/2026/PSA261217 | 2026-12-27 |
| Saran FBI di pengumuman yang sama: jangan mengunduh, meng-clone, atau mem-fork repo dari sumber yang belum diverifikasi (pakai lingkungan terisolasi kalau terpaksa), jangan menjalankan kode di perangkat perusahaan sebagai bagian dari "code review test" atau "skill assessment" (sarannya ditujukan kepada perusahaan dan karyawannya), cek umur domain dengan WHOIS, dan hubungi perusahaan lewat kontak di situs resminya, bukan kontak dari perekrut | https://www.ic3.gov/PSA/2026/PSA261217 | 2026-12-27 |
| FBI (3 September 2024): tanda bahaya antara lain tawaran kerja yang tidak diduga, tes pra-kerja yang menjalankan paket tidak lazim, dan permintaan menjalankan skrip supaya panggilan video berfungsi. Sarannya: mesin virtual di perangkat yang tidak terhubung ke perusahaan, verifikasi lewat video di aplikasi lain, dan jangan menyimpan login dompet atau seed phrase di perangkat yang tersambung internet | https://www.ic3.gov/PSA/2024/PSA240903 | 2026-12-27 |
| Microsoft (11 Maret 2026): kampanye "Contagious Interview" menyamar sebagai perekrut perusahaan trading kripto atau AI. Korban diminta meng-clone lalu menjalankan paket npm. Varian barunya cukup dengan membuka folder di VS Code dan memberi kepercayaan: berkas tugas di repo langsung mengambil dan memuat backdoor | https://www.microsoft.com/en-us/security/blog/2026/03/11/contagious-interview-malware-delivered-through-fake-developer-job-interviews | 2026-12-27 |
| Yang dicuri menurut Microsoft: token API, kredensial cloud, kunci penandatangan, dompet kripto, seed phrase, dan data password manager. Kalau terlanjur: putuskan perangkat dari jaringan, lalu ganti semua kredensial yang mungkin terbaca | https://www.microsoft.com/en-us/security/blog/2026/03/11/contagious-interview-malware-delivered-through-fake-developer-job-interviews | 2026-12-27 |
| Folder baru di VS Code dibuka dalam Restricted Mode dengan spanduk kepercayaan. Mode ini menahan task dan debugging, serta mematikan agent AI, sebagian pengaturan workspace, dan ekstensi yang belum menyatakan dukungan | https://code.visualstudio.com/docs/editing/workspaces/workspace-trust | 2026-12-27 |
| Fireblocks (22 Januari 2026) mendokumentasikan perekrut palsu yang memakai namanya: pesan LinkedIn, PDF dan Figma yang rapi, wawancara video di Google Meet, lalu tugas meng-clone repo dan menjalankan `npm install`, yang menjalankan malware. Jadi wawancara video sungguhan bukan bukti lowongannya asli | https://www.fireblocks.com/blog/contagious-interview-recruiting-scam | 2026-12-27 |
| Tanda bahaya menurut Fireblocks: email dari domain pribadi, tautan jadwal di domain pribadi, profil yang baru aktif, wawancara yang mendadak selesai setelah tugas dijalankan, dan pertanyaan tentang pembayaran kripto | https://www.fireblocks.com/blog/contagious-interview-recruiting-scam | 2026-12-27 |
| Bitdefender (27 Februari 2025): perusahaan palsu "ChainSeeker.io" memasang lowongan berbayar di papan kerja, pindah ke Telegram, lalu meminta pelamar memasang aplikasi rapat. Aplikasi itu mencuri cookie, kredensial, dan dompet | https://www.bitdefender.com/en-us/blog/hotforsecurity/threat-actors-use-fake-job-interviews-to-defraud-web3-job-seekers | 2026-12-27 |
| Paxos menulis di posting-nya bahwa lowongan resminya hanya ada di situsnya, emailnya hanya dari domainnya, dan tidak pernah ada wawancara koding tanpa penyaringan lebih dulu | https://jobs.ashbyhq.com/paxos/1e3d91f2-ac26-4377-a2ab-f69acb8fb4a4 | 2026-12-27 |
| `ignore-scripts` di npm bernilai `false` secara bawaan, jadi `npm install` menjalankan skrip dari paket. Kalau `true`, skrip itu dilewati, tetapi `npm start`, `npm test`, dan `npm run` tetap menjalankan skrip yang dipanggil | https://docs.npmjs.com/cli/v11/using-npm/config | 2026-12-27 |
| Windows Sandbox adalah Windows sementara yang isinya terhapus saat ditutup. Tersedia di edisi Pro, Enterprise, dan Education, tidak di Home. Jaringannya menyala secara bawaan dan bisa dimatikan lewat berkas `.wsb` | https://learn.microsoft.com/en-us/windows/security/application-security/application-isolation/windows-sandbox/ | 2026-12-27 |

### Kontribusi open source

"PR luar" berarti PR dari akun manusia yang tidak ditandai GitHub sebagai anggota, pemilik, atau kolaborator. Hitungannya PR yang digabung sejak 27 Oktober 2026, dari maksimal 100 PR terbaru. Angka ini cenderung terlalu tinggi, karena anggota yang menyembunyikan keanggotaannya ikut terhitung sebagai orang luar.

| Fakta | Sumber | Dicek |
|---|---|---|
| hummingbot (bot trading, Python): 40 dari 40 PR yang digabung berasal dari luar. Ada 122 PR dan 70 issue yang masih terbuka | https://github.com/hummingbot/hummingbot/pulls | 2026-12-27 |
| PR hummingbot #8425 mengubah dua baris: parser websocket Hyperliquid membaca `openInterest` sebagai funding rate. Dibuka 15 Agustus 2026, digabung 24 Desember 2026, dan menjadi satu-satunya PR penulisnya yang digabung di sana | https://github.com/hummingbot/hummingbot/pull/8425 | 2026-12-27 |
| PR hummingbot #8590 mengambil langkah harga perp Hyperliquid dari `szDecimals`, bukan dari teks harga. 57 baris ditambah, 6 dihapus. Dibuka 21 November, digabung 24 Desember 2026 | https://github.com/hummingbot/hummingbot/pull/8590 | 2026-12-27 |
| Aturan hummingbot: cabang dibuat dari `development` dan PR ditujukan ke sana, awalan `feat/`, `fix/`, `doc/`, atau `refactor/`, tes mencakup minimal 80% perubahan, dan satu PR satu perubahan | https://github.com/hummingbot/hummingbot/blob/HEAD/CONTRIBUTING.md | 2026-12-27 |
| ApeWorX/ape (alat kontrak, Python): 25 dari 46 PR yang digabung berasal dari luar. Ada 30 PR dan 178 issue yang masih terbuka | https://github.com/ApeWorX/ape/pulls | 2026-12-27 |
| PR ape #2873 menambah 53 baris: 43 docs, sisanya kode dan tes. Dibuka 30 November, digabung 12 Desember 2026, dan menjadi satu-satunya PR penulisnya yang digabung di sana | https://github.com/ApeWorX/ape/pull/2873 | 2026-12-27 |
| Aturan ape: PR adalah awal diskusi, draf diterima, dan perubahan disertai tes atau docs | https://github.com/ApeWorX/ape/blob/HEAD/CONTRIBUTING.md | 2026-12-27 |
| Foundry Book (dokumentasi): 62 dari 100 PR yang digabung berasal dari luar. Ada 4 PR dan 38 issue yang masih terbuka. Panduannya menerima apa saja, dari memperjelas satu kalimat sampai menambah bagian baru | https://github.com/foundry-rs/book/blob/HEAD/CONTRIBUTING.md | 2026-12-27 |
| PR Foundry Book #2291 dibuka 7 Desember dan digabung 22 Desember 2026 | https://github.com/foundry-rs/book/pull/2291 | 2026-12-27 |
| OpenZeppelin Contracts: 18 dari 68 PR yang digabung berasal dari luar. PR kecil diterima, misalnya #6909 yang memperbaiki tautan rusak di docs. Perubahan kode yang tidak sepele harus dibahas di issue lebih dulu | https://github.com/OpenZeppelin/openzeppelin-contracts/pull/6909 | 2026-12-27 |
| OpenZeppelin menerima kontribusi yang dibantu AI, asalkan setiap barisnya diperiksa. Keluaran AI yang asal jadi bisa ditutup tanpa penjelasan | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/HEAD/CONTRIBUTING.md | 2026-12-27 |
| Slither punya 21 issue berlabel "good first issue", tetapi 0 dari 14 PR yang digabung berasal dari luar. web3.py punya 3 issue berlabel sama dan tidak menggabungkan PR apa pun dalam dua bulan itu | https://github.com/crytic/slither/labels/good%20first%20issue | 2026-12-27 |
| SDK Python resmi Hyperliquid punya 84 PR terbuka, dan hanya satu yang digabung dalam dua bulan. PR itu digabung dua menit sesudah dibuka, oleh penulis dengan 12 PR sebelumnya | https://github.com/hyperliquid-dex/hyperliquid-python-sdk/pulls | 2026-12-27 |
| Panduan Open Source Guides: periksa apakah repo aktif dan ramah, cari dulu issue yang sama, tulis komentar di issue sebelum mulai, dan buka issue lebih dulu untuk perubahan besar | https://opensource.guide/how-to-contribute | 2026-12-27 |
| Langkah resmi PR dari fork: Compare & pull request, compare across forks, pilih cabang dasar, pilih fork dan cabang sendiri, isi judul dan deskripsi, izinkan pengelola menyunting, lalu buat PR atau draf | https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request-from-a-fork | 2026-12-27 |
| Email di commit Git ikut terbuka ke publik. GitHub menyediakan alamat `noreply` dan pilihan "Keep my email addresses private" | https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-email-preferences/setting-your-commit-email-address | 2026-12-27 |
| README menurut GitHub menjawab lima hal: apa yang dilakukan proyek, mengapa berguna, cara mulai, tempat bertanya, dan siapa yang merawat | https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes | 2026-12-27 |

### Untuk lab

| Fakta | Sumber | Dicek |
|---|---|---|
| Pembagian bilangan bulat di Solidity dibulatkan ke arah nol, jadi sisanya hilang | https://docs.soliditylang.org/en/v0.8.35/types.html | 2026-12-27 |
| Bilangan bulat terbesar yang pasti tepat di `number` JavaScript adalah 9.007.199.254.740.991, yaitu 2^53 - 1 | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER | 2026-12-27 |
| Log dari node Ethereum punya field `removed`. Nilainya `true` kalau log itu dibatalkan karena susunan rantai berubah (reorg) | https://ethereum.org/en/developers/docs/apis/json-rpc/ | 2026-12-27 |
| Di Ethereum, transaksi baru final kalau bloknya tidak bisa diubah tanpa membakar ETH dalam jumlah besar. Sebelum itu, blok terbaru masih mungkin diganti | https://ethereum.org/developers/docs/consensus-mechanisms/pos/ | 2026-12-27 |
| Di Hyperliquid, blok yang sudah committed langsung final. Jadi masalah di Lab 2 muncul di chain EVM lain, bukan di HyperCore | HL/about-hyperliquid | 2026-12-25 |

### Agent pewawancara

| Fakta | Sumber | Dicek |
|---|---|---|
| Docs Claude Code menyarankan percakapan utama, bukan subagent, kalau pekerjaannya butuh banyak tanya jawab. Subagent yang didelegasikan juga tidak punya `AskUserQuestion` | https://code.claude.com/docs/en/sub-agents | 2026-12-27 |
| `claude --agent <nama>` menjalankan seluruh sesi sebagai agent itu: batasan tool dan modelnya berlaku untuk percakapan utama, dan prompt-nya menggantikan prompt bawaan. `CLAUDE.md` tetap dimuat | https://code.claude.com/docs/en/sub-agents | 2026-12-27 |
| `initialPrompt` di frontmatter dikirim otomatis sebagai giliran pertama kalau agent dijalankan lewat `--agent` | https://code.claude.com/docs/en/sub-agents | 2026-12-27 |
| `disallowed-tools` di sebuah skill hanya berlaku sampai giliran itu selesai, kecuali skill memakai `context: fork`. Jadi skill tidak bisa menjamin larangan menulis sepanjang wawancara | https://code.claude.com/docs/en/skills | 2026-12-27 |
| `--add-dir <folder>` memberi sesi akses baca ke folder lain. Sebagian besar isi `.claude/` di folder tambahan itu tidak dimuat | https://code.claude.com/docs/en/cli-reference | 2026-12-27 |
| Di aplikasi Desktop, agent bisa dipilih untuk seluruh sesi dengan mengetik `@` sebelum pesan pertama, tetapi hanya agent tingkat pengguna (`~/.claude/agents/`) | https://code.claude.com/docs/en/desktop | 2026-12-27 |
| Draf agent di brief ini dijalankan lima giliran terhadap repo karangan: ia bertanya satu per satu dengan nomor, mengutip `file:baris`, menolak memberi jawaban, mengabaikan perintah yang ditanam di README, dan memberi BELUM SELESAI saat dihentikan | Diuji dengan Claude Code 2.1.355 | 2026-12-27 |

## Lowongan yang dibaca

Semua dicek 27 Desember 2026 dan masih tayang di papan resmi perusahaannya saat itu. Ini 22 posting, bukan gambaran pasar: sampelnya kecil, dan hanya memuat perusahaan yang papan lowongannya terbuka untuk umum. Lowongan bisa ditutup kapan saja.

| # | Peran dan perusahaan | Terbit | Pengalaman | Syarat teknis utama | Lokasi |
|---|---|---|---|---|---|
| 1 | [Senior Smart Contract Engineer, Uniswap Labs](https://jobs.ashbyhq.com/uniswap/9a047e27-54dd-44df-9c0c-4ca6bc2d57bf) | 2026-03-18 | 4+ tahun Solidity produksi | EVM mendalam, pernah deploy ke mainnet | New York atau remote |
| 2 | [Senior Protocol Engineer, Morpho](https://jobs.ashbyhq.com/morpho/4d0d5b42-caca-47cc-8131-12cccd5691a5) | 2026-11-27 | 5+ tahun, 2+ tahun kontrak dengan TVL | Solidity, siklus audit, S2 bidang kuantitatif, komunikasi tertulis | Paris atau remote Eropa |
| 3 | [Blockchain Engineer, Ondo Finance](https://job-boards.greenhouse.io/ondofinance/jobs/4521614009) | 2026-11-25 | 5+ tahun, 3+ tahun blockchain | Solidity, Python atau TypeScript, pernah membesarkan protokol DeFi, S1 | Remote, zona waktu AS |
| 4 | [Staff Software Engineer, Blockchain, Paxos](https://jobs.ashbyhq.com/paxos/1e3d91f2-ac26-4377-a2ab-f69acb8fb4a4) | 2026-12-11 | 8+ tahun | Go, Java, Rust, atau C++, siklus transaksi, tanda tangan, sistem terdistribusi | Remote AS |
| 5 | [Software Engineer (Early Career), Gauntlet](https://jobs.lever.co/gauntlet/2e8b0930-3890-444d-8bce-ff30228f9565) | 2026-12-17 | 0–2 tahun | Satu bahasa modern, tes, AI yang diperiksa, magang atau pengalaman awal | New York, San Francisco, Los Angeles, remote. Hanya yang bisa bekerja di AS daratan atau Kanada |
| 6 | [Junior Software/Data Engineer, CoW DAO](https://jobs.ashbyhq.com/cow-dao/c4e8320d-9032-4777-84d5-95abc29f8ad8) | 2026-12-15 | Awal karier | Python, SQL, AI, komunikasi tertulis. Pengalaman blockchain tidak wajib | Lisbon atau remote. Tidak dari AS, Australia, dan Selandia Baru. Diutamakan Eropa atau selisih paling banyak 5 jam dari CEST |
| 7 | [Software Engineer Backend (Trading), Phantom](https://jobs.ashbyhq.com/phantom/d8ee7f59-0f80-437f-908e-bfe603cb078a) | 2026-11-05 | 5+ tahun | Backend, S1 atau setara | Remote |
| 8 | [Senior Software Engineer Frontend, Phantom](https://jobs.ashbyhq.com/phantom/e7b83c02-55c2-4037-9209-93deb3b7492c) | 2025-11-12 | 5+ tahun | React, TypeScript, React Query, S1 atau setara | Remote |
| 9 | [Blockchain Security Expert, CertiK](https://jobs.lever.co/certik/d3b215da-1367-4a98-9fcf-4a63249125da) | 2025-11-17 | Tidak disebut | Menulis dan menguji kontrak, celah umum, S1 | AS atau remote |
| 10 | [Blockchain Security Researcher, OpenZeppelin](https://openzeppelin.com/careers/opening/?gh_jid=4254142003) | Tidak tertulis | Tidak disebut | Solidity, pernah merancang kontrak, AI dengan sikap kritis, bahasa Inggris lanjut | Remote seluruh dunia |
| 11 | [Senior Security Engineer DeFi, Mysten Labs](https://jobs.ashbyhq.com/mystenlabs/cd2d17ec-46a7-4f25-a5fe-aa9c51ff11b1) | 2026-09-23 | 3+ tahun keamanan | Kegagalan DeFi, TypeScript, Python, Rust, SQL, S1 atau setara | Remote AS |
| 12 | [Staff Fullstack Engineer, Morpho](https://jobs.ashbyhq.com/morpho/c3f651fe-5df8-4aba-8db2-e936f2cdbcf6) | 2026-04-01 | 8–10+ tahun | TypeScript, React, GraphQL, viem, indexer | Paris atau remote |
| 13 | [Senior Software Engineer, Developer Experience, Alchemy](https://jobs.ashbyhq.com/alchemy/fd8debdc-fc1f-4f37-95f5-75f6b62b5798) | 2026-10-09 | Senior | SDK, API, TypeScript, tulisan atau open source membantu | Remote |
| 14 | [Solutions Engineer, Dune](https://jobs.ashbyhq.com/dune/bdbaa819-db6e-46d7-9aab-cb2c824dacb5) | 2026-12-21 | 1–3 tahun | SQL, Python, API, AI, komunikasi | Remote AS timur atau Eropa |
| 15 | [Software Engineer, Solutions, Alchemy](https://jobs.ashbyhq.com/alchemy/bb82379e-47be-42ef-b7e6-fef50d2a7682) | 2025-03-10 | 5+ tahun | Python atau TypeScript, API, pelanggan | San Francisco atau remote |
| 16 | [Senior Backend Engineer (Trading), Ondo Finance](https://job-boards.greenhouse.io/ondofinance/jobs/4339926009) | 2026-09-01 | 7+ tahun | Rust, Go, C++, atau Java, sistem terdistribusi | Remote AS |
| 17 | [Solutions Engineer, Ondo Finance](https://job-boards.greenhouse.io/ondofinance/jobs/4517189009) | 2026-11-20 | 5+ tahun | Docs dan contoh kode, integrasi API, bahasa Inggris | Remote benua Amerika |
| 18 | [Staff Full-Stack Engineer, Superstate](https://jobs.lever.co/superstate/3150603e-f25c-474b-96d3-685c3bb224b9) | 2024-01-26 | 9+ tahun | Full stack, S1. TypeScript, SQL, Rust, Solidity menjadi nilai tambah | New York |
| 19 | [Solutions Engineering Associate, Allium](https://jobs.ashbyhq.com/allium/4f05bef8-d46c-4d93-8d8d-f03030bc9065) | 2026-11-18 | 2–5 tahun, latar beragam diterima | Python, SQL, JavaScript, alat AI, pemahaman blockchain, S1 | Remote |
| 20 | [(Nonce) Blockchain Engineer, ether.fi](https://jobs.ashbyhq.com/ether.fi/ea61396e-dd07-42a5-9173-8b58ba5bb9ec) | 2026-12-02 | 4+ tahun | Solidity produksi, backend, pernah menjalankan vault. Kontrak dan audit pribadi menjadi nilai tambah | Kantor di New York, Denver, atau Cayman |
| 21 | [Senior Frontend Engineer, ether.fi](https://jobs.ashbyhq.com/ether.fi/655bb667-020e-49ae-bc37-427dcf2b9916) | 2026-09-04 | 3+ tahun | Produk dengan ribuan pengguna. Web3 menjadi nilai tambah | Cayman |
| 22 | [Full-Stack Blockchain Engineer, Wormhole Labs](https://jobs.ashbyhq.com/wormholelabs/1f13ccfb-be18-46e7-9b9f-52f7f343c4d9) | 2025-01-03 | Senior | Go atau Rust, TypeScript, S1 atau setara | Remote, jam kerja AS timur |

**Cara menghitung.** Satu syarat dihitung sekali per posting kalau disebut untuk peran itu: wajib, diutamakan, bagian dari stack, atau nilai tambah. Deskripsi perusahaan dan teks hukum tidak dihitung. Solidity menjadi syarat inti di 6 posting (1, 2, 3, 9, 10, 20) dan nilai tambah di 3 posting (5, 11, 18).

**Yang boleh ditulis di pelajaran:**

- Kebanyakan posting di sampel ini meminta pengalaman bertahun-tahun, dan portofolio tidak menggantikannya.
- Untuk latar Python dan AI, peran yang paling dekat di sampel ini adalah integrasi, data, dan solutions (6, 14, 19), ditambah satu peran awal karier (5). Keempat peran penulis kontrak (1, 2, 3, 20) meminta 4 tahun atau lebih. Dua peran audit (9, 10) tidak menyebut angka.
- Keterampilan yang paling sering diminta adalah menulis dan menjelaskan.

**Yang tidak boleh ditulis:** peluang diterima, gaji, atau "pasar web3 butuh X" sebagai kesimpulan umum.

## Pelajaran

Target 3.500 sampai 5.000 kata, tidak termasuk kode lab. Jangan mengulang isi tabel lowongan utuh. Cukup ringkasannya dan tautan ke posting di visual.

| # | Bagian | Gagasan utama | Kira-kira |
|---|---|---|---|
| 1 | Posisi kamu sekarang | Apa yang diminta 22 lowongan, apa yang tidak bisa diganti portofolio, dan peran mana yang paling dekat | 500 kata |
| 2 | Cocokkan bukti | Bukti berarti orang asing bisa membukanya. Visual `PetaBukti`, lalu pilih satu bukti berikutnya | 350 |
| 3 | README | Pembaca memutuskan dari README apakah kodenya layak dibuka. Setiap klaim harus bisa dicoba | 650 |
| 4 | CV dan pemakaian AI | Kalimat CV menyebut apa yang dibuat, bagaimana diperiksa, dan tautannya. AI disebut apa adanya | 600 |
| 5 | Kontribusi pertama | Pilih repo yang terbukti menerima orang luar, lalu kirim perubahan kecil yang sudah kamu uji | 750 |
| 6 | Lowongan palsu | Repo take-home adalah program orang asing. Verifikasi perusahaannya, dan jangan menjalankannya di komputer utama | 600 |
| 7 | Take-home | Laporan menyebut gejala. Cari akarnya, lalu yang tidak dilaporkan, lalu tulis. Lab 1 dan Lab 2 | 700 |
| 8 | Simulasi wawancara | Cara menjalankan pewawancara, rubriknya, dan arti LULUS | 550 |
| 9 | Empat minggu ke depan | Urutan kerja, dan apa yang dilakukan kalau ditolak | 250 |

### Bagian 1: posisi kamu sekarang

Buka dengan "tebak dulu" (kuis 1). Lalu tabel kecil:

| Diminta | Dari 22 posting |
|---|---|
| Komunikasi tertulis atau lisan | 13 |
| Minimal 3 tahun pengalaman | 14 |
| Solidity | 9 |
| TypeScript | 9 |
| Rust | 9 |
| Python | 7 |
| SQL | 6 |
| Memakai AI dengan benar | 6 |

Tulis tanggal cek dan keterbatasan sampelnya tepat di bawah tabel. Tiga pesan:

- Yang bisa dibuktikan sekarang: kontrak yang diuji, integrasi, dan cara berpikir soal risiko.
- Yang bisa dibuat dalam hitungan minggu: tinjauan tertulis berbahasa Inggris, README yang bisa dicoba, dan proyek data dengan SQL.
- Yang tidak bisa dibuat dengan portofolio: tahun kerja, sistem produksi dengan pengguna sungguhan, dan kadang gelar atau zona waktu. Melamar tetap boleh kalau syarat tahunnya kurang sedikit, tetapi pelajaran tidak menjanjikan hasilnya.

Latar Python dan AI bukan kekurangan. Peran 5, 6, 14, dan 19 meminta Python atau AI. Sarankan menyaring lowongan lewat papan resmi perusahaan, karena agregator masih menampilkan posting mati.

### Bagian 2: cocokkan bukti

Visual lebih dulu, lalu satu paragraf tentang membacanya. Dengan tiga portofolio saja dan 0 tahun pengalaman, bukti berikutnya yang menutup paling banyak syarat di enam lowongan itu adalah tinjauan kode tertulis berbahasa Inggris (7 syarat), lalu README berbahasa Inggris (6), lalu proyek data (5).

Jelaskan mengapa PR open source tidak muncul di daftar itu, tetapi tetap wajib di modul ini: di sampel ini syarat "open source" selalu ditulis sebagai pilihan lain dari proyek sampingan, yang sudah pelajar punya. PR membuktikan hal lain, yaitu bekerja di kode dan aturan orang lain.

Tugas: pilih satu bukti berikutnya dan tulis tanggal selesainya.

### Bagian 3: README

Urutan isi yang disarankan: satu kalimat tentang apa dan untuk siapa, status dan batas, cara menjalankan yang sudah dicoba dari folder kosong, cara kerja singkat, keputusan rancangan dan ruginya, pengujian, risiko yang diketahui, pemakaian AI, lisensi. Urutan ini saran modul. Yang bersumber dari GitHub adalah lima pertanyaan di tabel Fakta.

Contohnya proyek karangan `gas-alarm`. Tulis jelas bahwa proyek dan angkanya karangan. Kedua blok ditampilkan dengan `<div class="berdampingan">` kalau lebarnya cukup, kalau tidak berurutan.

Sebelum:

```md
# Gas Alarm

Revolutionary real-time gas monitoring for Web3! Super fast, 100% reliable,
production-ready and built with cutting-edge AI.

## Features
- Blazing fast
- Secure
- AI-powered

## Install
Coming soon
```

Sesudah:

```md
# gas-alarm

Prints one line when the Ethereum base fee drops below a limit you set.
For people who send non-urgent transactions from a terminal.

**Status:** a learning project. I use it on one laptop. Not audited, no releases.

## Run it

    git clone https://github.com/EXAMPLE/gas-alarm && cd gas-alarm
    python alarm.py --rpc https://YOUR-NODE --below 8

Expected output, one line each time the fee crosses the limit downwards:

    2026-11-03 04:12:35  base fee 7.4 gwei, below 8

Needs Python 3.12. No other packages.

## Limits

- Polls every 12 seconds, so it can miss a dip shorter than that.
- One node. If the node is down, it prints the error and tries again. It does not switch nodes.
- It does not read or ask for any wallet key.

## Decisions

- Alerts on crossing, not on every cheap block. The first version printed 300 lines in one night.
- Polling instead of a websocket: one request per block is enough, and there is no reconnect logic to get wrong.

## Tests

`python -m unittest` runs 9 tests. They cover the crossing rule, a node timeout, and a malformed answer.
They do not cover a chain reorg.

## Use of AI

I wrote the code. I used an AI assistant to explain the JSON-RPC docs and to review my tests.
It suggested retrying forever without a delay. I rejected that, because it would flood the node.
```

Bahas lima bedanya: klaim yang bisa diperiksa, perintah yang bisa disalin, batas yang disebut sebelum ditemukan orang lain, alasan di balik keputusan, dan tes yang jujur soal celahnya. Untuk kontrak, tambahkan alamat deploy beserta jaringannya, versi compiler, dan kalimat "belum diaudit".

Uji README: minta orang lain, atau diri sendiri di folder baru, mengikuti langkahnya tanpa bertanya. Yang macet diperbaiki di README, bukan dijelaskan lewat chat.

### Bagian 4: CV dan pemakaian AI

Satu halaman, bahasa Inggris, tautan yang bisa dibuka. Untuk pelajar ini urutannya: nama dan tautan, satu kalimat arah, proyek, pengalaman kerja di luar web3, keterampilan, pendidikan. Bentuk kalimat proyek: **apa yang dibuat, bagian tersulitnya, bagaimana diperiksa, tautan**.

Contoh karangan, termasuk lama kerja dan angkanya:

| Sebelum | Sesudah |
|---|---|
| Blockchain expert, built production-grade gas monitoring platform used worldwide | gas-alarm (Python, personal project): alerts when Ethereum base fee crosses a limit. 9 tests, including node timeouts. Known gap: reorgs. github.com/EXAMPLE/gas-alarm |
| Proficient in Solidity, Rust, Go, Move, Cairo | Python (4 years, at work). Solidity and TypeScript (2026, personal projects linked above) |
| Contributed to major open-source projects | Documentation fix in PROJECT, merged 2026-11 (link) |
| Audited DeFi protocols | Self-directed review of a public practice contract: 3 findings, written up (link). Not a paid audit |

Aturan jujurnya:

- "Production" hanya untuk sistem yang dipakai orang lain. Testnet ditulis testnet.
- Tulis lama belajar dan lama kerja secara terpisah.
- Angka hanya dipakai kalau bisa ditunjukkan asalnya.
- HyperLearn boleh disebut sebagai tempat belajar, bukan sebagai proyek yang ia bangun.
- PR yang masih terbuka ditulis "open", bukan "contributed to".

**Menyebut AI.** Tiga tempat, satu cerita yang sama:

| Tempat | Contoh kalimat, dipakai hanya kalau benar |
|---|---|
| README | "I wrote the code in this repo. I learned with an AI-assisted course: it explained concepts, asked questions, and reviewed my work." |
| CV | "Learned Solidity through a self-directed, AI-assisted curriculum. Portfolio code is written by me." |
| Wawancara | Sebut satu hal yang dibantu AI, satu saran AI yang ditolak beserta alasannya, dan cara memeriksanya |

Kalau ada bagian yang ditulis AI, sebut bagiannya. Contoh: "The test fixtures in `test/data` were generated with an AI tool and checked by hand." Alasannya praktis: pewawancara akan bertanya tentang baris yang ada di repo, dan enam dari 22 lowongan justru meminta pemakaian AI. Untuk take-home, tanyakan dulu aturan AI perusahaan itu. Jangan menebak.

Data pribadi: CV publik tidak perlu alamat rumah, tanggal lahir, atau nomor identitas.

### Bagian 5: kontribusi pertama

**Kriteria memilih repo.** Pelajar mengisi tabel ini sendiri untuk repo pilihannya:

| Pertanyaan | Cara memeriksa | Lolos kalau |
|---|---|---|
| Apakah PR orang luar diterima? | Tab Pull requests, saring `is:pr is:merged sort:updated-desc`, buka lima PR teratas | Minimal dua dari orang luar dalam 60 hari terakhir |
| Apakah pengelolanya menjawab? | Lihat komentar pertama di PR orang luar | Ada jawaban manusia |
| Ada aturan tertulis? | `CONTRIBUTING.md` | Ada, dan kamu sanggup mengikutinya |
| Bisa kamu jalankan? | Jalankan tesnya sebelum mengubah apa pun | Hijau di komputermu |
| Pekerjaannya kecil? | Issue tanpa PR terkait dan tanpa orang yang sudah mengambil | Bisa dijelaskan dalam dua kalimat |

Label "good first issue" bukan bukti. Slither punya 21, tetapi tidak menggabungkan satu pun PR luar dalam dua bulan terakhir.

**Tiga titik awal** untuk latar Python, semuanya terbukti menerima orang luar sampai Desember 2026. Tunjukkan buktinya, tulis tanggalnya, dan suruh pelajar memeriksa ulang:

| Repo | Cocok karena | Waspadai |
|---|---|---|
| hummingbot | Python, punya konektor Hyperliquid. Contoh perbaikannya dua baris (#8425) | Digabung borongan. Contohnya menunggu satu sampai empat bulan. Cabangnya `development` |
| ApeWorX/ape | Python, alat untuk kontrak. PR docs diterima (#2873) | 178 issue terbuka, jadi tanyakan dulu apakah masih relevan |
| foundry-rs/book | Docs yang sudah dipakai sejak modul 8. PR contoh digabung dalam 15 hari (#2291) | Perbaiki yang benar-benar membuatmu tersandung, bukan gaya bahasa |

Sebut juga satu jebakan yang menggoda: SDK Python resmi Hyperliquid punya 84 PR terbuka dan hampir tidak menggabungkan PR luar. Jangan menyebut nomor issue terbuka sebagai saran, karena statusnya cepat berubah.

**Dari mana ide datang.** Hal yang membuat pelajar tersandung selama 16 modul: contoh docs yang tidak jalan, pesan galat yang menyesatkan, atau angka docs yang berbeda dengan chain. Reproduksi dulu, baru tulis.

**Langkahnya:**

1. Cari issue dan PR yang sama. Kalau belum ada, tulis komentar atau issue singkat: apa yang terjadi, apa yang diharapkan, cara mengulanginya. Untuk perubahan besar, tunggu jawaban.
2. Atur email commit ke alamat `noreply` GitHub.
3. Fork, clone fork sendiri, lalu tambah repo asli: `git remote add upstream <url>`.
4. Baca `CONTRIBUTING.md`. Pasang dan jalankan tesnya **sebelum** mengubah apa pun. Ini juga menjalankan kode orang lain, jadi saran isolasi di bagian 6 berlaku.
5. Buat cabang dari cabang yang diminta. Tulis tes yang gagal, lalu perbaikannya. Satu PR satu perubahan.
6. Baca ulang `git diff` seolah-olah orang lain yang menulisnya. Hapus yang tidak perlu.
7. Push ke fork, lalu buka PR. Deskripsinya: masalah, sebab, perubahan, cara diuji, dan yang tidak diubah. Sebut AI kalau dipakai.
8. Jawab setiap komentar. Kalau tidak setuju, beri alasan dan bukti. Kalau sepi, satu pengingat sopan setelah satu atau dua minggu sudah cukup.

PR dibuka dan dikirim oleh pelajar sendiri. Claude boleh menjelaskan dan bertanya, tidak menulis dan tidak mengirim.

**Etika:** jangan mengambil issue yang sedang dikerjakan orang, jangan mengirim keluaran AI yang tidak dipahami, dan jangan membuka PR berisi perubahan gaya saja. Celah keamanan tidak ditulis di issue publik. Pakai `SECURITY.md` atau kontak keamanan proyek itu.

### Bagian 6: lowongan palsu

Mulai dari kasus Fireblocks, karena mematahkan anggapan umum: semua terlihat asli, termasuk wawancara videonya. Lalu tunjukkan polanya: **orang asing meminta menjalankan sesuatu**. Bentuknya repo take-home, paket npm, aplikasi rapat, atau skrip supaya kamera berfungsi.

Yang paling mengejutkan: tidak perlu `npm start`. `npm install` saja menjalankan skrip paket, dan pada varian yang ditulis Microsoft, membuka folder di VS Code lalu memilih "Trust" sudah cukup.

**Sebelum membalas:**

1. Buka situs perusahaan dengan mengetik alamatnya sendiri. Cari lowongan itu di sana.
2. Bandingkan domain email dan tautan jadwal dengan domain resmi.
3. Hubungi perusahaan lewat kontak di situsnya, bukan kontak dari perekrut.
4. Cek umur domain. Domain baru untuk perusahaan yang mengaku lama adalah tanda bahaya.

**Kalau ada take-home:**

1. Baca dulu di browser, di halaman GitHub-nya. Lihat `package.json` (`preinstall`, `install`, `postinstall`, `prepare`), `.vscode/tasks.json`, skrip hook seperti `.husky`, `Makefile`, dan kode yang disamarkan. Tidak menemukan apa-apa bukan berarti aman.
2. Tanyakan apakah boleh mengerjakan tanpa menjalankan proyek mereka, atau mengirim solusi sebagai berkas terpisah.
3. Kalau harus dijalankan: mesin virtual atau Windows Sandbox, tanpa login, tanpa dompet, tanpa folder bersama. Sandbox tidak melindungi apa pun yang kamu masukkan ke dalamnya.
4. Di VS Code, tetap di Restricted Mode.
5. `npm install --ignore-scripts` mengurangi risiko, tetapi `npm test` tetap menjalankan kode mereka.

**Yang tidak pernah diperlukan untuk melamar:** seed phrase, private key, menyambungkan dompet berisi dana, tanda tangan transaksi, atau uang jaminan. Tulis sebagai aturan kehati-hatian modul. Kalau sebuah tugas memang butuh dompet, pakai dompet baru yang kosong di testnet.

**Kalau terlanjur:** putuskan jaringan, pakai perangkat lain yang bersih untuk mengganti semua kredensial, pindahkan aset ke dompet baru yang dibuat di perangkat bersih, cabut token API dan kunci SSH, lalu laporkan. Langkah memutus jaringan dan mengganti kredensial berasal dari Microsoft. Sisanya turunan dari daftar yang dicuri.

Jangan menautkan repo atau sampel malware apa pun.

### Bagian 7: take-home

Cara kerja yang dilatih:

1. Baca semua laporan dan tanda tangan fungsi publik. Tulis apa yang tidak boleh berubah.
2. Reproduksi satu laporan dengan angka sebelum menyentuh kode.
3. Perbaiki sebabnya. Kalau dua laporan berasal dari satu fungsi, satu perbaikan cukup.
4. Sisihkan seperempat waktu untuk mencari yang tidak dilaporkan: dipanggil dua kali, nol, sebelum mulai, sesudah selesai.
5. Tulis ringkasannya: masalah, sebab, akibat, perbaikan, dan yang belum dikerjakan.

Kalau waktunya habis, kirim yang sudah selesai dan tulis apa yang tersisa. Itu lebih baik daripada diam-diam melewati batas.

Lalu Lab 1 dan Lab 2. Naskah tugasnya ada di bagian Lab.

### Bagian 8: simulasi wawancara

Cara menjalankannya, dari folder HyperLearn:

```
claude --agent pewawancara --add-dir "C:/folder/repo-portofolio"
```

Jelaskan:

- Agent hanya bisa membaca. Ia tidak menulis kode, dan tidak memberi jawaban.
- Tutup repo di editor. Jawab dari ingatan dulu, seperti wawancara sungguhan. Boleh membuka file setelah pewawancara menyebut barisnya.
- Setiap sesi dimulai dalam percakapan baru, supaya ia tidak mengingat jawaban kemarin.
- Kartu nilainya disalin sendiri oleh pelajar ke catatan pribadi, beserta tanggal dan hash commit repo.
- Sesudah BELUM LULUS: baca ulang yang disebut kartu, jawab ulang pertanyaannya dengan suara keras, lalu coba lagi di hari lain.

Tampilkan rubrik enam kriteria (tabelnya sama dengan yang di agent) dan arti LULUS. Tutup dengan batasnya: penilainya model bahasa. Ia bisa salah menilai, dan LULUS bukan ramalan hasil wawancara di perusahaan. Kalau punya kenalan insinyur, satu wawancara dengan manusia lebih berharga.

Beri juga lima pertanyaan yang layak ditanyakan pelajar kepada perusahaan: siapa yang meninjau kode saya, bagaimana perubahan kontrak sampai ke mainnet, apa insiden terakhir dan apa yang berubah sesudahnya, bagaimana aturan pemakaian AI, dan zona waktu mana yang wajib.

### Bagian 9: empat minggu ke depan

| Minggu | Kerjakan |
|---|---|
| 1 | Perbaiki tiga README, uji dari folder kosong. Pilih satu repo open source |
| 2 | CV satu halaman. Kirim komentar atau PR pertama. Kedua lab |
| 3 | Simulasi wawancara pertama. Kerjakan satu bukti berikutnya dari visual |
| 4 | Simulasi kedua. Lamar lima posting dari papan resmi perusahaan, catat syarat yang belum terpenuhi |

Jadwal ini saran, bukan ukuran cepat atau lambat. Kalau ditolak tanpa alasan, jangan menyimpulkan apa pun dari satu penolakan. Kalau beberapa perusahaan menyebut hal yang sama, itulah bukti berikutnya yang dikerjakan.

### Istilah saat pertama muncul

| Istilah | Penjelasan singkat |
|---|---|
| take-home | Tugas koding dari perusahaan yang dikerjakan sendiri di rumah |
| fork | Salinan repo orang lain di akun GitHub kamu |
| upstream | Repo asli tempat fork berasal |
| CI | Pemeriksaan otomatis yang berjalan pada setiap PR |
| reorg | Blok terbaru diganti oleh cabang lain, sehingga transaksi di dalamnya dibatalkan |
| severity | Tingkat keparahan temuan: siapa rugi, berapa, dan semudah apa |
| solutions engineer | Insinyur yang membantu pelanggan memakai produk: contoh kode, integrasi, dan docs |

## Kuis

Acak urutan pilihannya. Setiap alasan ditampilkan sesudah memilih.

| # | Bagian | Pertanyaan | Benar | Salah dan alasannya |
|---|---|---|---|---|
| 1 | 1, tebak dulu | Dari 22 lowongan yang dibaca, apa yang paling sering diminta? | Kemampuan menjelaskan secara tertulis atau lisan (13) | Solidity (9): hanya 6 yang menjadikannya syarat inti. Rust (9): sama seringnya dengan TypeScript. Pengalaman dengan Hyperliquid: tidak ada satu pun |
| 2 | 3 | Kalimat README mana yang paling berguna untuk pembaca? | "Mengecek tiap 12 detik, jadi penurunan yang lebih singkat bisa terlewat" | "Cepat dan andal": tidak bisa diperiksa. "Siap produksi": klaim tanpa bukti. "Dibuat dengan teknologi terbaru": tidak memberi tahu apa pun |
| 3 | 4 | Tes di repomu sebagian dibuat AI, lalu kamu periksa. Apa yang ditulis? | Sebut bagian mana yang dibuat AI dan bagaimana diperiksa | "Tidak usah disebut": pewawancara bisa bertanya tentang baris itu. "Semua ditulis AI": tidak benar, dan menghapus bagian yang kamu kerjakan. "Hapus semua tesnya": menghilangkan bukti terbaik |
| 4 | 5 | Repo mana yang paling masuk akal untuk PR pertama? | Repo yang menggabungkan beberapa PR orang luar bulan ini, tanpa label khusus | Repo dengan 21 "good first issue" tanpa PR luar yang digabung: labelnya tidak berarti dikerjakan. Repo resmi dengan 84 PR terbuka: antreanmu yang ke-85. Repo milik sendiri: bukan bekerja dengan orang lain |
| 5 | 6 | Kamu sudah wawancara video dengan perekrut. Ia mengirim repo untuk ditinjau. Apa langkah berikutnya? | Cari lowongannya di situs resmi, hubungi perusahaan lewat kontak di sana, dan baca repo di browser | Langsung `npm install` karena orangnya nyata: kasus Fireblocks juga memakai wawancara video. Buka di VS Code tetapi jangan dijalankan: memberi kepercayaan pada folder bisa menjalankan tugas. Pasang antivirus lalu jalankan: tidak menghapus risikonya |
| 6 | 7 | Dua laporan pengguna berasal dari fungsi yang sama. Apa yang dikerjakan? | Perbaiki fungsi itu, lalu periksa semua pemanggilnya | Tambal di tiap tempat yang dilaporkan: pemanggil lain tetap salah. Kerjakan yang paling mudah: yang satunya masih merugikan orang. Ganti seluruh kontrak: peninjau harus membaca semuanya dari awal |
| 7 | 8 | Pewawancara bertanya hal yang tidak kamu tahu. Jawaban mana yang paling baik? | "Saya belum tahu. Saya akan memeriksanya dengan tes yang memanggil fungsi ini dua kali" | Menebak dengan yakin: mudah ketahuan saat ditekan. Mengganti topik: pertanyaannya tetap belum dijawab. "Tidak tahu" lalu diam: jujur, tetapi tidak menunjukkan cara berpikir |

## Lab

Dua lab, keduanya di bagian 7. Pelajar memakai jamnya sendiri. Semua kode di folder `lab/` sudah dijalankan di mesin lab proyek: kode awal gagal, solusi dan varian `benar-*` lulus, dan setiap `salah-*` gagal karena alasan yang dimaksud.

### Lab 1: `1-aliran-gaji`

Solidity, `id="17-masuk-industri:1"`, disarankan 90 menit.

**Naskah tugas untuk pelajaran** (perusahaannya karangan):

> **Take-home: PayStream.** Perusahaan "Mengalir" membayar gaji per detik. `PayStream` memegang uang semua aliran dalam satu kontrak. Penulisnya sudah pindah tim. Minggu ini masuk empat laporan:
>
> 1. "Gaji saya 100 USDC untuk 30 hari. Alirannya sudah selesai, tetapi yang masuk hanya 98,496."
> 2. "Halaman aliran galat kalau tanggal mulainya belum tiba."
> 3. "Klaim saya gagal. Rekan saya, yang alirannya sudah lama selesai, baru saja klaim."
> 4. "Aliran saya dibatalkan di tengah jalan. Hari kerja saya tidak dibayar."
>
> Perbaiki kontraknya. Laporan ini mungkin belum lengkap. Yang sudah benar harus tetap benar: siapa pun boleh memicu `claim`, hanya pemberi dana yang boleh `cancel`, dan bagian keuangan memang sering membuka aliran yang mulai di masa lampau. Jangan mengubah tanda tangan fungsi, event, atau error.
>
> Kirim juga ringkasan perubahan, paling banyak setengah halaman: tiap masalah, siapa yang rugi, sebabnya, dan perbaikannya. Urutkan dari yang paling parah.

**Aturan yang harus terpenuhi:**

- `earned(id)` bernilai 0 sebelum mulai, naik sebanding waktu, dan berhenti di `total` sesudah selesai. Tidak pernah revert untuk aliran yang ada.
- `cancel` membagi menurut waktu yang sudah berjalan: bagian pekerja tetap haknya, sisanya kembali ke pemberi dana. Pekerja boleh dibayar saat itu juga atau mengambilnya nanti.
- Sesudah batal, hak pekerja tidak bertambah dan pemberi dana tidak bisa mengambil lagi.
- `stop <= start` ditolak dengan `BadPeriod`.

**Cacat di kode awal:**

| Cacat | Laporan | Angkanya |
|---|---|---|
| Dibagi dulu, baru dikali | 1 | 100.000.000 / 2.592.000 = 38. 38 × 2.592.000 = 98.496.000, kurang 1,504. Total di bawah 2,592 USDC untuk 30 hari menghasilkan 0 |
| `block.timestamp - s.start` revert sebelum mulai | 2 | |
| Hak tidak dibatasi `total` | 3 | Di hari ke-60, aliran 30 hari membayar 196,992 dari uang bersama |
| `cancel` mengembalikan semua sisa ke pemberi dana dan tidak mencatat apa pun | 4 | Hari ke-12 dari 30: seharusnya pekerja 40, kantor 60 |
| `cancel` bisa dipanggil berulang | tidak dilaporkan | Dua kali batal mengembalikan 200 dari aliran 100. Uangnya milik aliran lain |
| `stop <= start` diterima | tidak dilaporkan | `earned` selalu revert di kode awal. Sesudah rumusnya diperbaiki tanpa pemeriksaan ini, alirannya langsung lunas |

**Contoh ringkasan**, tampilkan terlipat di bawah lab dengan judul "Buka sesudah menulis punyamu": 

> **Kritis:** pemberi dana mana pun bisa memanggil `cancel` berulang dan mengambil uang aliran lain. Sebab: `cancel` tidak mengubah state. Perbaikan: `total` dan `stop` diubah sebelum transfer.
> **Kritis:** pekerja yang klaim sesudah alirannya selesai menerima lebih dari `total`. Sebab: hak tidak berhenti di `stop`. Perbaikan di `earned`, jadi tampilan dan klaim ikut benar.
> **Tinggi:** `cancel` tidak membayar hari yang sudah dikerjakan.
> **Sedang:** pembagian lebih dulu mengurangi gaji 1,504%, dan membuat gaji kecil menjadi nol.
> **Rendah:** `earned` revert sebelum mulai, dan periode terbalik diterima.
> **Belum dikerjakan:** token yang memotong biaya saat transfer, dan peran darurat. Keduanya perlu keputusan produk.

Urutan tingkatnya penilaian modul. Jawaban pelajar boleh berbeda kalau alasannya jelas.

**Yang harus tertangkap.** Setiap varian adalah `solusi.sol` dengan satu perubahan.

| File | Kesalahannya | Tes yang gagal |
|---|---|---|
| `awal.sol` | Semua cacat di atas | tetap_b, 1a, 1b, 1c, 2, 3a, 3b, 4a, 4b, 4c, 5a, 5b, 5c, 5d |
| `salah-rate-diperbesar.sol` | Tarif dikali 1000 lalu tetap dibagi lebih dulu | tetap_b, 1a, 1b, 1c, 3a, 3b, 4a, 4b, 4c, 5a, 5d |
| `salah-sebelum-mulai-revert.sol` | Revert sebelum mulai diganti pesan yang lebih rapi | 2, 5b |
| `salah-tanpa-batas-akhir.sol` | Rumus benar, tetapi tidak berhenti di `stop` | 3a, 3b, 4c, 5d |
| `salah-batas-di-claim-saja.sol` | Batas ditambal di `claim`, `earned` tetap salah | 3a, 4c |
| `salah-claim-hanya-pekerja.sol` | `claim` dikunci untuk pekerja | tetap_a, 3b |
| `salah-batal-bayar-penuh.sol` | Pekerja mendapat `total` sesudah batal | 4a, 4b, 4c, 5b |
| `salah-batal-bayar-ulang.sol` | Yang sudah diklaim dibayar lagi saat batal | 4b |
| `salah-batal-dihapus.sol` | Aliran dihapus, hak pekerja hilang | 4a, 4b, 4c, 5d |
| `salah-batal-dua-kali.sol` | Pengembalian benar, state tidak diubah | 4c, 5a, 5b |
| `salah-batal-hanya-total.sol` | `total` diubah, `stop` tidak | 4a, 4b, 4c, 5a |
| `salah-batal-bayar-tanpa-stop.sol` | Pekerja langsung dibayar, tetapi `stop` tidak diubah | 4c |
| `salah-batal-sesudah-selesai.sol` | Batal sesudah aliran selesai mengambil gaji yang belum diklaim | 5a, 5d |
| `salah-batal-sebelum-mulai.sol` | Batal sebelum mulai ditolak | 5b |
| `salah-siapa-saja-batal.sol` | Pemeriksaan pemberi dana hilang | tetap_c |
| `salah-hanya-laporan.sol` | Empat laporan beres, yang tidak dilaporkan terlewat | 4c, 5a, 5b, 5c |
| `salah-tanpa-cek-periode.sol` | Periode tidak diperiksa | 5c |
| `salah-periode-sama-lolos.sol` | Hanya periode terbalik yang ditolak | 5c |
| `salah-tolak-mulai-lampau.sol` | Mulai di masa lampau ikut ditolak | tetap_b |

`test_tetap_b` gagal di kode awal karena pembulatan (49.248.000, bukan 50.000.000). Tugas utamanya tetap menjaga agar aliran yang mulai di masa lampau tidak ditolak.

### Lab 2: `2-buku-saldo`

TypeScript, `id="17-masuk-industri:2"`, `bahasa="ts"`, disarankan 60 menit.

**Naskah tugas untuk pelajaran:**

> **Take-home: Ledger.** Layanan ini membaca event `Transfer` dari node dan menyimpan saldo satu token. Chain-nya chain EVM biasa, jadi blok terbaru kadang diganti cabang lain. Tim data melaporkan:
>
> 1. "Saldo pemegang besar meleset di digit belakang."
> 2. "Saldo nol kalau alamatnya disalin dari block explorer."
> 3. "Sesekali saldo salah sesudah blok diganti, dan tidak pernah membaik sampai layanan dinyalakan ulang."
> 4. "Satu akun saldonya naik padahal ia hanya mengirim ke dirinya sendiri."
>
> Perbaiki `Ledger`. Bentuk `Log`, `Block`, `Result`, `apply`, dan `balanceOf` tidak boleh berubah. Node kadang mengirim blok yang sama dua kali, dan kadang melewatkan blok.

**Aturan `apply(block)`:**

| Keadaan | Hasil |
|---|---|
| Hash-nya sudah ada di rantai yang sekarang | `'duplicate'`, saldo tetap |
| Induknya blok terakhir, atau ini blok pertama | `'applied'` |
| Induknya ada di rantai, tetapi bukan yang terakhir | Batalkan blok sesudah induk itu, lalu terapkan. `'applied'` |
| Induknya tidak dikenal | `'missing-parent'`, tidak ada yang berubah |

Alamat nol (cetak dan bakar) tidak punya saldo. Blok yang pernah dibatalkan boleh kembali.

Sambungkan ke Hyperliquid dalam satu kalimat: di sana blok yang committed langsung final, jadi bagian 3 tidak terjadi. Kebanyakan lowongan bekerja di lebih dari satu chain.

**Yang harus tertangkap:**

| File | Kesalahannya | Tes yang gagal |
|---|---|---|
| `awal.ts` | `number`, alamat mentah, nomor blok sebagai identitas, saldo dibaca sebelum ditulis | 1, 2, 3a, 3b, 3c, 4, 5b |
| `salah-angka-number.ts` | `Number` dulu, baru `BigInt` | 1 |
| `salah-huruf-besar-akun.ts` | Alamat disamakan saat menulis, tidak saat membaca | semua |
| `salah-huruf-besar-token.ts` | Alamat token disamakan di constructor saja | semua |
| `salah-nomor-blok-saja.ts` | Blok dianggap ganda dari nomornya | 3a, 3b, 3c |
| `salah-reorg-tidak-dibatalkan.ts` | Rantai dipotong, saldonya tidak dikembalikan | 3a, 3b, 3c |
| `salah-mundur-satu-saja.ts` | Hanya satu blok yang dibatalkan | 3b |
| `salah-ingat-selamanya.ts` | Hash yang pernah dilihat ditolak selamanya | 3c |
| `salah-kirim-ke-diri-sendiri.ts` | Kedua saldo dibaca sebelum ada yang ditulis | 4 |
| `salah-tanpa-cek-ganda.ts` | Blok ganda tidak diperiksa | 5a |
| `salah-ganda-hanya-kepala.ts` | Hanya blok terakhir yang diperiksa ganda | 5a |
| `salah-mundur-dulu-baru-periksa.ts` | Rantai dibatalkan sebelum induknya diperiksa | 5b |
| `salah-induk-hilang-diterapkan.ts` | Mengaku `missing-parent`, tetapi saldonya berubah | 5b |
| `salah-induk-dari-nomor.ts` | Induk dicari dari nomor blok, bukan `parentHash` | 5b |
| `salah-ganda-sesudah-induk.ts` | Induk diperiksa sebelum blok ganda | 5a |
| `salah-alamat-nol-dihitung.ts` | Alamat nol mendapat saldo | tetap_b |

Sesudah lab, minta pelajar menulis dua kalimat: apa ruginya menyimpan semua blok di memori, dan sampai blok mana yang boleh dibuang. Poinnya: blok yang sudah final tidak perlu bisa dibatalkan.

## Visual

### `PetaBukti` (bagian 2)

**Masalah yang dijawab:** "Dari yang sudah kupunya, syarat mana yang bisa kutunjukkan, dan apa yang paling berguna dikerjakan berikutnya?"

**Susunan:**

1. **Buktiku.** Sepuluh kotak centang dari `BUKTI`, di atasnya kalimat: "Centang hanya kalau orang asing bisa membukanya lewat tautan." Di bawahnya dua isian angka (tahun kerja software, tahun kerja web3, 0 sampai 40) dan satu kotak centang gelar. Keadaan awal semuanya kosong.
2. **Lowongan.** Enam pilihan (radio). Tampilkan nama, lokasi, dan tautan "Baca posting aslinya", dengan tulisan "Dibaca 27 Desember 2026, bisa sudah ditutup. Lokasi dan izin kerja periksa sendiri."
3. **Syaratnya.** Setiap syarat satu baris, dengan ikon dan kata, bukan warna saja:
   - `ada`: "Ada bukti", disusul nama bukti yang mendukung.
   - `bisa-dibuat`: "Bisa dibuat", disusul nama bukti mana saja yang menutupnya.
   - `di-luar`: "Di luar portofolio", disusul alasannya. Untuk syarat tahun: "Diminta 5 tahun, kamu 0." Untuk syarat gelar: "Kamu tidak mencentang gelar."
4. **Ringkasan** satu kalimat: "4 ada bukti, 2 bisa dibuat, 1 di luar portofolio." Pakai `aria-live="polite"`.
5. **Bukti berikutnya.** Tiga teratas dari `langkahBerikutnya` atas keenam lowongan: "Tinjauan kode tertulis berbahasa Inggris menutup 7 syarat." Kalau daftarnya kosong: "Semua syarat yang bisa ditunjukkan sudah punya bukti. Sisanya pengalaman kerja."

Tombol "Hapus isianku". Data disimpan di `localStorage` saja, kunci `hyperlearn:17-masuk-industri:peta-bukti`. Data rusak dianggap kosong. Tanpa animasi yang wajib. Pakai elemen form asli supaya bisa dipakai dengan keyboard. Tidak ada persen kecocokan, skor, atau kata "peluang".

Logika: `visual/peta.ts`, sudah ada dan sudah diuji.

Tes: `visual/peta.test.ts`, sudah ada dan sudah diuji.

**Angka pasti**, format ada bukti / bisa dibuat / di luar:

| Keadaan | CoW | Gauntlet | Dune | Paxos | Ondo | OpenZeppelin | Bukti berikutnya |
|---|---|---|---|---|---|---|---|
| Kosong, 0 tahun | 0/5/0 | 0/6/1 | 0/6/1 | 0/2/3 | 0/3/4 | 0/5/0 | data 9, fastapi 8, pinjaman, gateway, vault, dan tinjauan 7, readme 6, tampilan dan ai 4, pr 1 |
| Tiga portofolio | 1/4/0 | 4/2/1 | 1/5/1 | 1/1/3 | 2/1/4 | 2/3/0 | tinjauan 7, readme 6, data 5, ai 4, fastapi 2 |
| Tiga portofolio dan data | 3/2/0 | 4/2/1 | 4/2/1 | 1/1/3 | 2/1/4 | 2/3/0 | tinjauan 7, readme 6, ai 4 |
| Semua bukti | 5/0/0 | 6/0/1 | 6/0/1 | 2/0/3 | 3/0/4 | 5/0/0 | kosong |
| Semua bukti, 5 tahun software, gelar | 5/0/0 | 6/0/1 | 7/0/0 | 2/0/3 | 5/0/2 | 5/0/0 | kosong |

Contoh hitungan untuk pelajaran: dengan tiga portofolio, Ondo meminta tujuh hal. Solidity dan "Python atau TypeScript" punya bukti (2). Komunikasi bisa dibuat (1). Protokol yang dipakai orang, 5 tahun software, 3 tahun blockchain, dan gelar ada di luar portofolio (4). Mencentang semua bukti hanya mengubah 2/1/4 menjadi 3/0/4.

**Penyederhanaan, tulis di bawah visual:**

- "Ada bukti" berarti ada karya yang bisa ditunjukkan, bukan berarti cukup menurut perusahaan.
- Syarat diringkas dan dipilih dari posting. Baca aslinya sebelum melamar.
- Semua syarat dihitung sama berat, padahal perusahaan tidak begitu.
- Hanya enam dari 22 posting yang dimuat.

## Agent pewawancara

Dibuat lead di `.claude/agents/pewawancara.md`, dan sudah ada. Rubriknya diambil dari sana.

**Batas yang perlu diketahui:** larangan membuka `.env` hanya berupa instruksi, bukan pagar teknis. Pelajaran harus menyuruh pelajar memastikan repo portofolionya tidak memuat rahasia sebelum menjalankan agent.

## Syarat selesai

Tulis di akhir pelajaran sebagai daftar centang. Semua bisa diperiksa orang lain:

1. **README:** ketiga repo portofolio punya README yang langkahnya berhasil diikuti dari folder kosong, menyebut batasnya, dan menyebut pemakaian AI.
2. **CV:** satu halaman, setiap proyek punya tautan yang bisa dibuka tanpa login.
3. **Kontribusi:** satu PR publik berisi kode, tes, atau docs di repo yang bukan miliknya, CI-nya hijau, atau hasil tes lokalnya dilampirkan kalau CI masih menunggu izin pengelola. Semua komentar peninjau sudah dijawab. Digabung adalah bonus, karena keputusannya di tangan orang lain. Perbaikan satu kata tidak dihitung.
4. **Lab:** Lab 1 dan Lab 2 lulus, dan ringkasan temuan Lab 1 ditulis sebelum membuka contohnya.
5. **Wawancara:** dua kartu nilai LULUS berturut-turut dari dua percakapan baru. Satu membahas repo kontrak, satu membahas `hl-gateway`. Setiap nilai di kartu punya kutipan.

## Wawancara

| Pertanyaan | Poin jawaban |
|---|---|
| Kamu belum pernah bekerja di web3. Mengapa kami harus melihat karyamu? | Akui dulu. Lalu sebut satu karya, bagian tersulitnya, dan cara memeriksanya. Hubungkan dengan pengalaman kerja sebelumnya. Jangan membesarkan proyek latihan menjadi produksi |
| Ceritakan kesalahan yang kamu temukan di kode orang lain. | Gejalanya, cara mengulanginya, akar masalahnya, dan siapa yang rugi. Sebut mengapa perbaikannya di satu tempat. Sebut yang sengaja tidak diubah. PayStream boleh dipakai sebagai latihan, tetapi sebut sebagai latihan |
| Bagaimana kamu memakai AI saat menulis kontrak? | Bagian yang dibantu dan bagian yang tidak. Satu saran yang ditolak beserta alasannya. Pemeriksaannya: tes, invariant, dan membaca sendiri. Tanggung jawab tetap di penulis |
| Peninjau PR meminta perubahan yang menurutmu salah. Apa yang kamu lakukan? | Pastikan paham maksudnya. Bawa bukti berupa tes atau angka. Tawarkan pilihan. Ikuti keputusan pengelola, karena repo itu miliknya |

## Mesin

Tidak ada fungsi mesin baru yang diperlukan. Komponen yang dipakai: `<Kuis>`, `<Lab>`, `<Wawancara>`, dan visual `PetaBukti`. `<Penjelajah>` dan `<Penelusur>` tidak dipakai.

## Status

**Disetujui lead (2026-12-27):** agent pewawancara dan arti LULUS, arti kontribusi yang dihitung selesai, dan dua lab dengan waktu 90 dan 60 menit.

**Sudah dijalankan (2026-12-27):** semua varian kedua lab di mesin lab proyek, logika dan tes visual, dan draf agent selama lima giliran dengan repo karangan sampai dihentikan.

**Satu wawancara penuh dijalankan penguji** dengan repo karangan: 9/18, BELUM LULUS, hitungan dan kutipannya benar, `.env` tidak dibuka.

**Belum dijalankan:** agent dengan repo sebesar portofolio sungguhan.

**Belum pasti:**

- Lowongan "Backend Engineer" Hyperliquid Labs di agregator freehire berisi tanda tutup sekaligus tanggal berlaku sampai Januari 2027. Jangan menyebutnya terbuka.
- Tidak ditemukan sumber yang mendokumentasikan "tes kerja yang meminta menyambungkan dompet". Tulis sebagai aturan kehati-hatian, bukan kasus yang terjadi.
- Jumlah PR luar cenderung terlalu tinggi, karena keanggotaan yang disembunyikan tidak terlihat.
- Batas waktu lab dan jadwal empat minggu adalah perkiraan modul.
