# Blueprint proyek HyperLearn

Status: Fase 0 disetujui dan dikerjakan 25 Desember 2026. Status terbaru ada di [STATUS.md](STATUS.md).

Dokumen ini mengatur **cara membangun**. Isi pelajarannya ada di [rencana-belajar-hyperliquid.md](rencana-belajar-hyperliquid.md).

## 1. Apa yang kamu setujui

| # | Keputusan | Usulan |
|---|---|---|
| 1 | Isi belajar | 17 modul, 4 tahap, 3 portofolio |
| 2 | Tech stack | Bagian 2 |
| 3 | Subagents | Lead dan 5 subagent, bagian 3 |
| 4 | Garis batas | Subagent membangun web. Kode portofolio kamu yang tulis |
| 5 | Definition of done | Bagian 4 |
| 6 | Langkah berikutnya | **Hanya Fase 0**, bagian 5 |

Setuju sekarang tidak berarti setuju untuk semua fase. Setiap fase berhenti dan menunggu keputusanmu. Kurikulum dan rancangan tetap bisa berubah di tiap perhentian.

## 2. Tech stack

### Web belajar

| Kebutuhan | Pilihan | Alasan |
|---|---|---|
| Kerangka situs | Astro 7 + MDX | Pelajaran ditulis seperti Markdown, komponen interaktif bisa disisipkan |
| Komponen interaktif | React 19 + TypeScript 6 | React juga dipakai di modul frontend. TypeScript 7 sudah ada, tetapi `@astrojs/check` baru menerima versi 5 dan 6 |
| Animasi | CSS, SVG, dan Canvas bawaan browser | Cukup untuk simulasi. Library animasi baru ditambah kalau terbukti perlu |
| Gaya | CSS biasa dengan satu file token warna dan jarak | Satu sumber gaya untuk semua subagent |
| Editor kode | CodeMirror 6 + `@replit/codemirror-lang-solidity` | Editor dalam halaman dengan dukungan Solidity |
| Compiler | solc 0.8.39 di web worker, target Cancun | Cocok dengan HyperEVM, OpenZeppelin, dan hyper-evm-lib |
| EVM di browser | `@ethereumjs/evm` 10 | Bisa memasang precompile tiruan HyperCore |
| Progress belajar | localStorage + ekspor file | Tanpa database dan login |
| Tes | Vitest untuk logika, Playwright untuk halaman | |

### Yang kamu pelajari dan pakai sendiri

| Tahap | Tools |
|---|---|
| Mulai modul 8 | Foundry, Git, OpenZeppelin |
| Modul 12-13 | hyper-evm-lib |
| Modul 14 | Hyperliquid Python SDK, lalu TypeScript dan viem |
| Modul 15-16 | React, viem |

### Sengaja tidak dipakai

Backend, database, Docker, login, state management, dan framework CSS. Ditambah hanya kalau ada kebutuhan nyata.

## 3. Subagents

### Peran

| Peran | Yang dikerjakan | Boleh mengubah | Tidak boleh |
|---|---|---|---|
| **Lead** (sesi utama) | Kerangka situs, mesin EVM, integrasi, memperbarui status, bicara denganmu | Semua | Menandai modul selesai tanpa penguji |
| **periset-modul** | Riset dan `brief.md` | `brief.md` | Menulis angka tanpa sumber |
| **penulis-pelajaran** | Pelajaran dan kuis, dari `brief.md` | `pelajaran.mdx` | Menambah fakta yang tidak ada di brief |
| **pembuat-lab** | Kode awal, solusi, tes, petunjuk bertingkat | Folder `lab/` | Mengubah tes supaya solusi lolos |
| **pembuat-visual** | Simulator dan animasi | Folder `visual/` | Menambah dependency |
| **penguji** | Mengerjakan modul sebagai pemula, lalu melapor | Tidak ada (tanpa Edit dan Write) | Memperbaiki sendiri temuannya |

Aturan bersama:

- Subagent tidak bisa bertanya langsung kepadamu. Pertanyaan dikembalikan ke lead.
- Subagent hanya menyentuh folder modulnya. Kebutuhan di bagian bersama diminta ke lead.
- Penguji selalu dimulai baru, tanpa cerita dari pembuatnya.
- Maksimal dua modul dikerjakan bersamaan, karena tiap subagent memakan kuota.

### Alur satu modul

```text
periset-modul ──► brief.md (tujuan, fakta, spesifikasi lab, visual, dan pelajaran)
                     │
        ┌────────────┴────────────┐
   pembuat-lab              pembuat-visual      (paralel)
        └────────────┬────────────┘
             penulis-pelajaran                  (agent baru, hanya membaca brief dan hasil lab/visual)
                     │
                   lead: gabungkan, jalankan `npm run cek`
                     │
                  penguji ──► temuan ──► pembuatnya memperbaiki
                     │                    (maksimal 2 putaran,
                     │                     lalu lead memutuskan)
                    kamu: coba modulnya
```

### Isi folder modul

```text
src/modules/02-order-book/
  brief.md          tujuan, fakta + sumber, spesifikasi
  pelajaran.mdx     materi dan kuis
  lab/              awal.sol, solusi.sol, tes.sol, petunjuk.md
  visual/           komponen, logika simulasi, tes logika
```

### Contoh definisi subagent

Akan disimpan di `.claude/agents/`. Contoh untuk penguji:

```markdown
---
name: penguji
description: Menguji satu modul HyperLearn sebagai pemula. Pakai setelah npm run cek lulus.
disallowedTools: Write, Edit, NotebookEdit
---

Kamu bisa Python, tetapi belum pernah menulis Solidity.
Kerjakan modul yang diberikan lewat browser, dari atas sampai bawah.
Jangan membaca solusi.sol sebelum mencoba sendiri.

Laporkan setiap masalah dengan: lokasi, yang kamu lakukan, yang terjadi,
yang kamu harapkan, dan tingkatnya (menghalangi, membingungkan, kecil).
Periksa juga tiga fakta acak terhadap sumber yang dicantumkan.
Jangan memperbaiki apa pun.
```

`disallowedTools` menutup alat edit, tetapi Bash masih bisa mengubah file. Setelah penguji selesai, lead memeriksa `git status` untuk memastikan tidak ada perubahan.

### Model dan konteks

Periset dan penulis memakai Opus. Lab, visual, dan penguji memakai Sonnet. Setiap agent hanya mendapat alat yang diperlukan, dan konteksnya diringkas di 150 ribu token. Kalau mutu temuan penguji turun, kembalikan modelnya ke Opus di `.claude/agents/penguji.md`.

## 4. Status dan definition of done

### Status modul

Dicatat di `STATUS.md`, sehingga sesi baru bisa langsung melanjutkan.

| Status | Artinya | Syarat pindah |
|---|---|---|
| `antre` | Belum dikerjakan | Modul prasyaratnya minimal `siap-dicoba` |
| `brief` | Riset dan spesifikasi | Semua fakta punya sumber, lead menerima brief |
| `dibuat` | Materi, lab, dan visual dikerjakan | `npm run cek` lulus |
| `diuji` | Penguji mengerjakan modul | Tidak ada temuan menghalangi atau membingungkan |
| `siap-dicoba` | Menunggu kamu | Kamu mencoba dan menyetujui |
| `selesai` | Selesai dibangun | - |
| `terhambat` | Perlu keputusan | Penyebab dan opsinya ditulis, lalu ditanyakan kepadamu |

### Done per bagian

**Materi**
- [ ] Tujuan belajar tertulis dan dijawab oleh kuis atau lab.
- [ ] Setiap angka dan alamat punya sumber serta tanggal cek.
- [ ] Istilah baru dijelaskan saat pertama muncul.

**Lab**
- [ ] Kode awal bisa di-compile tetapi gagal tes.
- [ ] Solusi lulus semua tes.
- [ ] Minimal satu jawaban salah yang umum tertangkap oleh tes.
- [ ] Petunjuk bertingkat tidak langsung membuka jawaban.

**Visual**
- [ ] Logika simulasi punya tes dan cocok dengan contoh hitungan di brief.
- [ ] Bisa dipakai dengan keyboard dan menghormati reduced motion.
- [ ] Penyederhanaan dari sistem asli ditulis di dekat simulasi.

**Modul**
- [ ] Semua poin di atas terpenuhi.
- [ ] `npm run cek` lulus: tipe, tes, lab, link, dan halaman tanpa error console.
- [ ] Penguji menyelesaikannya dari awal sampai akhir.
- [ ] Kamu sudah mencobanya dan setuju.

### Done untuk kamu

Ini terpisah dari selesainya web. Kamu naik tahap kalau:

| Tahap | Bukti |
|---|---|
| 1 | Menulis ulang `HypeJar` dari file kosong tanpa melihat solusi |
| 2 | Portofolio 1 publik, dan kamu bisa menjelaskan setiap invariant-nya |
| 3 | Portofolio 2 publik dan berjalan terhadap testnet atau data asli |
| 4 | `HypeVault` publik, satu kontribusi open source, dan lulus simulasi wawancara |

### Done untuk proyek

17 modul berstatus `selesai`, tiga portofolio publik, dan semua fakta dicek ulang dalam 30 hari terakhir.

## 5. Fase

| Fase | Isi | Gerbang keputusanmu |
|---|---|---|
| **0. Fondasi** | Git, kerangka situs, definisi subagent, dan uji risiko: compile, jalankan, panggil oracle tiruan di browser | Uji risiko berhasil, atau kita ganti pendekatan |
| **1. Irisan pertama** | Modul 2 (simulasi) dan 4 (coding), lengkap lewat alur subagent | Gaya visual, cara mengajar, dan alur kerja dikunci |
| **2. Sisa Tahap 1** | Modul 1, 3, 5, 6 | Kamu mulai belajar |
| **3. Tahap 2** | Modul 7-10 | Disesuaikan dengan kesulitanmu di Tahap 1 |
| **4. Tahap 3** | Modul 11-14 | Docs Hyperliquid dicek ulang sebelum mulai |
| **5. Tahap 4** | Modul 15-17 | Lowongan dicek ulang, portofolio dipoles |

Fase 3 dan seterusnya sebaiknya dibangun sambil kamu belajar, bukan ditumpuk di depan.

### Isi Fase 0

1. Siapkan Git di folder ini. Belum diunggah ke GitHub.
2. Uji risiko di satu halaman sekali pakai.
3. Kalau berhasil: kerangka Astro, `npm run cek`, dan `STATUS.md`.
4. Tulis empat definisi subagent dan `CLAUDE.md` proyek.

Selesai kalau kontrak kecil bisa di-compile, dijalankan, dan membaca harga dari oracle tiruan `0x807` di browser, serta `npm run cek` lulus.

## 6. Menjaga proyek panjang tetap rapi

- **Satu sesi per modul.** Sesi baru membaca `CLAUDE.md` dan `STATUS.md`, bukan riwayat chat.
- **Satu commit per modul** yang lulus, sehingga mudah dibatalkan.
- **Keputusan dicatat** di `STATUS.md` dalam satu baris: tanggal, keputusan, alasan.

## 7. Risiko

| Risiko | Penanganan |
|---|---|
| Compiler atau EVM berat di browser | Diuji pertama kali di Fase 0. Cadangannya Foundry lokal sejak awal |
| Simulator berbeda dari HyperCore asli | Bandingkan dengan docs, RPC, dan hyper-evm-lib. Tulis penyederhanaannya |
| Hyperliquid berubah | Fakta punya tanggal cek dan diperiksa ulang per fase |
| Web terus dipoles, belajarnya tertunda | Kamu mulai belajar setelah Fase 2 |
| Kuota habis | Maksimal dua modul bersamaan |

## 8. Belum diuji

- Penguji perlu alat browser. Kalau tidak bisa memakai panel browser, gantinya Playwright.
