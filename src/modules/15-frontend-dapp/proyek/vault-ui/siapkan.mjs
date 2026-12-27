// Memasang token dan vault latihan di anvil. Dengan argumen "hasil": menambah 10.000 pUSD ke vault.
import { readFileSync } from 'node:fs';
import { createPublicClient, createWalletClient, http, parseUnits } from 'viem';
import { foundry } from 'viem/chains';

const transport = http('http://127.0.0.1:8545');
const publik = createPublicClient({ chain: foundry, transport, pollingInterval: 200 });
if ((await publik.getChainId()) !== 31337) throw new Error('Ini bukan anvil. Skrip berhenti.');

// Akun 0 dan 1 milik anvil. anvil yang menandatangani, jadi tidak ada kunci di sini.
const [pemasang, pengguna] = await publik.request({ method: 'eth_accounts' });
const dompet = createWalletClient({ account: pemasang, chain: foundry, transport });
const baca = (nama) => JSON.parse(readFileSync(new URL(`./out/Latihan.sol/${nama}.json`, import.meta.url), 'utf8'));
const TOKEN = '0x5FbDB2315678afecb367f032d93F642f64180aa3';
const VAULT = '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512';
const token = baca('PracticeUSD');
const vault = baca('PracticeVault');

async function selesai(hash) {
  const r = await publik.waitForTransactionReceipt({ hash });
  if (r.status !== 'success') throw new Error(`Transaksi ${hash} revert`);
  return r;
}
const tulis = async (kontrak, address, functionName, args) =>
  selesai(await dompet.writeContract({ address, abi: kontrak.abi, functionName, args }));

if (process.argv[2] === 'hasil') {
  await tulis(token, TOKEN, 'mint', [VAULT, parseUnits('10000', 6)]);
  console.log('Vault bertambah 10.000 pUSD.');
} else {
  if (await publik.getTransactionCount({ address: pemasang })) throw new Error('anvil sudah terpakai. Matikan, nyalakan lagi, lalu ulangi.');
  const pasang = async (kontrak, args) =>
    (await selesai(await dompet.deployContract({ abi: kontrak.abi, bytecode: kontrak.bytecode.object, args }))).contractAddress;
  const alamat = [await pasang(token, []), await pasang(vault, [TOKEN])];
  if (alamat.join().toLowerCase() !== `${TOKEN},${VAULT}`.toLowerCase()) throw new Error(`Alamatnya berbeda: ${alamat}`);

  // Penyetor lama: 40.000 pUSD menjadi 40.000 share.
  await tulis(token, TOKEN, 'mint', [pemasang, parseUnits('40000', 6)]);
  await tulis(token, TOKEN, 'approve', [VAULT, parseUnits('40000', 6)]);
  await tulis(vault, VAULT, 'deposit', [parseUnits('40000', 6), pemasang]);
  await tulis(token, TOKEN, 'mint', [pengguna, parseUnits('5000', 6)]);
  console.log(`Siap.\nToken ${TOKEN}\nVault ${VAULT}\nPengguna ${pengguna} punya 5.000 pUSD`);
}
