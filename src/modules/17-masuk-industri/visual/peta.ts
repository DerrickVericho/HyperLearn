/** Kemampuan yang diminta lowongan dan bisa ditunjukkan lewat karya publik. */
export type Tanda =
  | 'solidity' | 'uji' | 'defi' | 'tinjauan' | 'typescript' | 'react' | 'api' | 'transaksi'
  | 'python' | 'sql' | 'data' | 'karya' | 'oss' | 'ai' | 'tulisan';

export interface Bukti { id: string; nama: string; tanda: Tanda[] }

export type Syarat = { teks: string } & (
  | { tanda: Tanda[] }                               // cukup salah satu
  | { tahun: number; bidang: 'software' | 'web3' }   // lama bekerja
  | { gelar: true }
  | { luar: string }                                 // alasan karya publik tidak cukup
);

export interface Lowongan { id: string; nama: string; lokasi: string; url: string; syarat: Syarat[] }

export interface Profil { punya: string[]; software: number; web3: number; gelar: boolean }

export type Status = 'ada' | 'bisa-dibuat' | 'di-luar';

export const BUKTI: Bukti[] = [
  { id: 'pinjaman', nama: 'Portofolio 1: pasar pinjaman, dengan fuzz dan invariant', tanda: ['solidity', 'uji', 'defi', 'karya'] },
  { id: 'gateway', nama: 'Portofolio 2: hl-gateway', tanda: ['typescript', 'api', 'transaksi', 'uji', 'karya'] },
  { id: 'vault', nama: 'Portofolio 3: HypeVault, dengan analisis risiko', tanda: ['solidity', 'uji', 'defi', 'karya'] },
  { id: 'tampilan', nama: 'Tampilan vault dengan React dan viem (modul 15)', tanda: ['react', 'typescript', 'karya'] },
  { id: 'pr', nama: 'PR yang digabung di repo milik orang lain', tanda: ['oss'] },
  { id: 'tinjauan', nama: 'Tinjauan kode atau keamanan tertulis dalam bahasa Inggris', tanda: ['tinjauan', 'tulisan'] },
  { id: 'data', nama: 'Proyek data on-chain dengan Python dan SQL', tanda: ['python', 'sql', 'data', 'karya'] },
  { id: 'fastapi', nama: 'Layanan FastAPI dengan tes', tanda: ['python', 'api', 'uji', 'karya'] },
  { id: 'readme', nama: 'README bahasa Inggris yang sudah dicoba orang lain', tanda: ['tulisan'] },
  { id: 'ai', nama: 'Catatan cara memakai AI, dengan contoh keluaran yang kamu tolak', tanda: ['ai'] },
];

const ashby = 'https://jobs.ashbyhq.com/';
export const LOWONGAN: Lowongan[] = [
  { id: 'cow', nama: 'Junior Software/Data Engineer, CoW DAO', lokasi: 'Lisbon atau remote. Tidak merekrut dari AS, Australia, dan Selandia Baru. Diutamakan Eropa atau selisih paling banyak 5 jam dari CEST', url: `${ashby}cow-dao/c4e8320d-9032-4777-84d5-95abc29f8ad8`, syarat: [
    { teks: 'Python yang rapi', tanda: ['python'] },
    { teks: 'SQL', tanda: ['sql'] },
    { teks: 'Pernah merilis sesuatu yang berjalan: proyek sampingan, open source, atau hackathon', tanda: ['karya', 'oss'] },
    { teks: 'Memakai AI dan bertanggung jawab atas hasilnya', tanda: ['ai'] },
    { teks: 'Komunikasi tertulis yang ringkas', tanda: ['tulisan'] },
  ] },
  { id: 'gauntlet', nama: 'Software Engineer (Early Career), Gauntlet', lokasi: 'New York, San Francisco, Los Angeles, atau remote. Hanya yang bisa bekerja di AS daratan atau Kanada', url: 'https://jobs.lever.co/gauntlet/2e8b0930-3890-444d-8bce-ff30228f9565', syarat: [
    { teks: 'Kuat di satu bahasa modern', tanda: ['python', 'typescript'] },
    { teks: 'Pernah membuat sesuatu yang besar di luar tugas kuliah', tanda: ['karya'] },
    { teks: 'Pengujian dan perangkat lunak yang mudah dirawat', tanda: ['uji'] },
    { teks: 'Tahu kapan percaya, memeriksa, dan tidak memakai AI', tanda: ['ai'] },
    { teks: 'Minat nyata pada kripto dan DeFi', tanda: ['defi'] },
    { teks: 'Menyampaikan keputusan teknis', tanda: ['tulisan'] },
    { teks: 'Magang atau kerja di lingkungan teknis yang kuat', luar: 'Hanya bisa didapat dari bekerja atau magang' },
  ] },
  { id: 'dune', nama: 'Solutions Engineer, Dune', lokasi: 'Remote, AS bagian timur atau Eropa', url: `${ashby}dune/bdbaa819-db6e-46d7-9aab-cb2c824dacb5`, syarat: [
    { teks: 'SQL', tanda: ['sql'] },
    { teks: 'Python', tanda: ['python'] },
    { teks: 'API', tanda: ['api'] },
    { teks: 'Data blockchain, atau bukti cepat belajar', tanda: ['data'] },
    { teks: 'Lancar memakai alat AI', tanda: ['ai'] },
    { teks: 'Komunikasi yang jelas, tertulis dan lisan', tanda: ['tulisan'] },
    { teks: '1 sampai 3 tahun di peran teknis, data, atau pelanggan', tahun: 1, bidang: 'software' },
  ] },
  { id: 'paxos', nama: 'Staff Software Engineer, Blockchain, Paxos', lokasi: 'Remote, AS', url: `${ashby}paxos/1e3d91f2-ac26-4377-a2ab-f69acb8fb4a4`, syarat: [
    { teks: 'Siklus transaksi, finality, dan tanda tangan', tanda: ['transaksi'] },
    { teks: 'Komunikasi lisan dan tertulis', tanda: ['tulisan'] },
    { teks: 'Go, Java, Rust, C++, atau bahasa backend sejenis', luar: 'Tidak diajarkan di HyperLearn' },
    { teks: 'Mengoperasikan sistem produksi yang kritis', luar: 'Hanya bisa didapat dari bekerja' },
    { teks: '8 tahun rekayasa perangkat lunak', tahun: 8, bidang: 'software' },
  ] },
  { id: 'ondo', nama: 'Blockchain Engineer, Ondo Finance', lokasi: 'Remote, zona waktu AS', url: 'https://job-boards.greenhouse.io/ondofinance/jobs/4521614009', syarat: [
    { teks: 'Solidity', tanda: ['solidity'] },
    { teks: 'Python atau TypeScript untuk tooling (diutamakan)', tanda: ['python', 'typescript'] },
    { teks: 'Komunikasi teknis dan nonteknis', tanda: ['tulisan'] },
    { teks: 'Membangun dan membesarkan protokol DeFi', luar: 'Protokol berpengguna, bukan proyek latihan' },
    { teks: '5 tahun rekayasa perangkat lunak', tahun: 5, bidang: 'software' },
    { teks: '3 tahun rekayasa blockchain', tahun: 3, bidang: 'web3' },
    { teks: 'Gelar sarjana ilmu komputer atau bidang teknis terkait', gelar: true },
  ] },
  { id: 'oz', nama: 'Blockchain Security Researcher, OpenZeppelin', lokasi: 'Remote, seluruh dunia', url: 'https://openzeppelin.com/careers/opening/?gh_jid=4254142003', syarat: [
    { teks: 'Solidity dan ekosistem EVM', tanda: ['solidity'] },
    { teks: 'Pernah merancang kontrak, bukan hanya mengaudit', tanda: ['solidity'] },
    { teks: 'Mengaudit sendiri dari awal sampai akhir (tugas perannya)', tanda: ['tinjauan'] },
    { teks: 'Memakai AI tiap hari dan menilai hasilnya dengan kritis', tanda: ['ai'] },
    { teks: 'Bahasa Inggris tingkat lanjut, lisan dan tertulis', tanda: ['tulisan'] },
  ] },
];

export function status(s: Syarat, p: Profil): Status {
  if ('tahun' in s) return p[s.bidang] >= s.tahun ? 'ada' : 'di-luar';
  if ('gelar' in s) return p.gelar ? 'ada' : 'di-luar';
  if ('luar' in s) return 'di-luar';
  return buktiUntuk(s, p).length > 0 ? 'ada' : 'bisa-dibuat';
}

export function buktiUntuk(s: Syarat, p: Profil): Bukti[] {
  if (!('tanda' in s)) return [];
  return BUKTI.filter((b) => p.punya.includes(b.id) && b.tanda.some((t) => s.tanda.includes(t)));
}

export function hitung(l: Lowongan, p: Profil): Record<Status, number> {
  const n = { ada: 0, 'bisa-dibuat': 0, 'di-luar': 0 };
  for (const s of l.syarat) n[status(s, p)]++;
  return n;
}

/** Berapa syarat yang tertutup kalau satu bukti ditambahkan. Terbanyak dulu, yang tidak menutup apa pun dibuang. */
export function langkahBerikutnya(p: Profil, lowongan = LOWONGAN): { bukti: Bukti; menutup: number }[] {
  const ada = (q: Profil) => lowongan.reduce((n, l) => n + hitung(l, q).ada, 0);
  return BUKTI.filter((b) => !p.punya.includes(b.id))
    .map((bukti) => ({ bukti, menutup: ada({ ...p, punya: [...p.punya, bukti.id] }) - ada(p) }))
    .filter((x) => x.menutup > 0)
    .sort((a, b) => b.menutup - a.menutup);
}
