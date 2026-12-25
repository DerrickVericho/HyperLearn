// Menyalin compiler Solidity ke public/ supaya bisa dimuat web worker tanpa internet.
import { copyFileSync, existsSync, statSync } from 'node:fs';

const asal = new URL('../node_modules/solc/soljson.js', import.meta.url);
const tujuan = new URL('../public/soljson.js', import.meta.url);

if (!existsSync(tujuan) || statSync(tujuan).size !== statSync(asal).size) {
  copyFileSync(asal, tujuan);
  console.log('soljson.js disalin ke public/');
}
