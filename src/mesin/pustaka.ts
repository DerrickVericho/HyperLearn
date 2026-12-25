// Menyertakan file OpenZeppelin yang diimpor kontrak, beserta file yang diimpor file itu.
const AWALAN = '@openzeppelin/contracts/';
const file = import.meta.glob<string>('/node_modules/@openzeppelin/contracts/{access,interfaces,token,utils}/**/*.sol', {
  query: '?raw',
  import: 'default',
  exhaustive: true, // tanpa ini Vite melewati node_modules
});

export async function lengkapi(sumber: Record<string, string>): Promise<Record<string, string>> {
  const semua = { ...sumber };
  const antre = Object.keys(sumber);
  for (let nama = antre.pop(); nama !== undefined; nama = antre.pop()) {
    const jalur = [...semua[nama].matchAll(/^\s*import\s[^"';]*["']([^"']+)["']/gm)].map(([, j]) =>
      j.startsWith('.') ? new URL(j, `file:///${nama}`).pathname.slice(1) : j,
    );
    const baru = jalur.filter((j) => j.startsWith(AWALAN) && !(j in semua) && file[`/node_modules/${j}`]); // yang tidak ada dilaporkan solc
    await Promise.all(baru.map(async (j) => { semua[j] = await file[`/node_modules/${j}`](); }));
    antre.push(...baru);
  }
  return semua;
}
