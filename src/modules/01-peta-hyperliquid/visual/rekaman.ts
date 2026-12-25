/* Rekaman blok mainnet 25 Desember 2026. Diambil ulang pada 26 Desember 2026 dari
   https://rpc.hyperliquid.xyz/explorer (blockDetails) dan https://rpc.hyperliquid.xyz/evm
   (eth_getBlockByNumber, eth_getBlockReceipts). Kolom yang tidak dipakai dibuang.
   Jawaban L1 aslinya ratusan KB, jadi yang disimpan hanya ringkasan dari bacaL1 dan 8 contohnya. */
import { bacaEvm, type BlokL1 } from './blok-asli';

export const LABEL_REKAMAN = 'Rekaman 25 Desember 2026';

export const REKAMAN_L1: BlokL1 = {
  nomor: 1270862433,
  waktu: 1798213055307,
  proposer: '0x80f0cd23da5bf3a0101110cfd0f89c8a69a1384d',
  jumlah: 979,
  isi: { Order: 461, Batal: 452, Ubah: 64, EVM: 1, Lainnya: 1 },
  contoh: [
    { jenis: 'evmRawTx', alamat: '0x58e1b0e63c905d5982324fcd9108582623b8132e', hash: '0xc8364577a8573682c9b0044bbfd2610000715d5d435a55546bfef0ca675b106d', error: null },
    { jenis: 'order', alamat: '0x4cf1aa03b2ee27f922c2b089dc9f7d3a2551e717', hash: '0x7b09bc12c1e878fe7c83044bbfd261010100d3f85ceb97d01ed2676580ec52e9', error: null },
    { jenis: 'modify', alamat: '0x96b02a09fadb7af1dcaf0f59340f1766836cf0f6', hash: '0x1b2a5cf8d998b7a31ca4044bbfd26101340074de749bd675bef3084b989c918d', error: null },
    { jenis: 'batchModify', alamat: '0x6d80820e0aba44bc204bb0894bb496439aa52197', hash: '0xcdfdd393f329fa1ecf77044bbfd261013500eb798e2d18f071c67ee6b22dd409', error: null },
    { jenis: 'cancelByCloid', alamat: '0x25773676902085225ae5751075e4161369334897', hash: '0x77a360875600638a791d044bbfd261019300786cf103825c1b6c0bda15043d75', error: null },
    { jenis: 'cancel', alamat: '0x56d158eada7bab341ad1954cbcff88d34ec2c129', hash: '0x901dc458a2b42afd9197044bbfd261019600dc3e3db749cf33e66fab61b804e8', error: null },
    { jenis: 'validatorL1UpdateReferenceOracle', alamat: '0x420a4ed7b6bb361da586868adec2f2bb9ab75e66', hash: '0x3248956a04d3c61333c2044bbfd261020108004f9fd6e4e5d61140bcc3d79ffd', error: null },
    { jenis: 'scheduleCancel', alamat: '0xdd4f66125defd0265f806a0ccfd0ee63e2bb4f02', hash: '0x633d5d0c9e3b54f964b7044bbfd26102010e00f2393e73cb0706085f5d3f2ee4', error: null }
  ]
};

/** Berisi transaksi yang sama dengan evmRawTx di REKAMAN_L1. */
export const REKAMAN_PASANGAN = bacaEvm({
  result: {
    number: '0x345057c',
    timestamp: '0x6b2e8dc0',
    gasLimit: '0x2dc6c0',
    gasUsed: '0x73ed3',
    transactions: [
      { hash: '0x6af6a5ecd2b2df38821fade0a2c8bbf9f3c830d0267533b76c2951c88025d7d8', to: '0xdb793f57d351595072296b59a2fcd66e7f56532b' }
    ]
  }
}, {
  result: [
    { transactionHash: '0x6af6a5ecd2b2df38821fade0a2c8bbf9f3c830d0267533b76c2951c88025d7d8', gasUsed: '0x73ed3', effectiveGasPrice: '0x5f5e100', status: '0x1' }
  ]
});

export const REKAMAN_BESAR = bacaEvm({
  result: {
    number: '0x34504de',
    timestamp: '0x6b2e8d24',
    gasLimit: '0x1c9c380',
    gasUsed: '0x65fd0e',
    transactions: [
      { hash: '0xa93fa09ca0019e52a5476d69d55e023f5c3f67b9f176895dd5be393156629c17', to: '0xe8571fd6629da6e488f7bbd83e729c20fa9b97b4' },
      { hash: '0x584a8344eb66abc377c36c395df0c31efd87b435124af0831fd2e313e29cc0a4', to: '0xa45cac407245d3cc921cc5a3f54d7afe08f4283f' },
      { hash: '0x6f37dd3fb349244d65ee5b9d808ac8030f51de4b14b8277c32c4ee0d76c41a34', to: '0xead19ae861c29bbb2101e834922b2feee69b9091' },
      { hash: '0x1e353fbc093729499fdfe7168356f539206ac4657eff4dbc933ada015f0b5d27', to: '0x44f265f89181ad7aa331e737d9190276df01491d' },
      { hash: '0x96986270db064f7efec52191c0c5beaedcc00e33d0b11f34e0511108f7793bfe', to: '0x282f4b7e7e941491d3dc7a7024c96e3b9bd9c804' }
    ]
  }
}, {
  result: [
    { transactionHash: '0xa93fa09ca0019e52a5476d69d55e023f5c3f67b9f176895dd5be393156629c17', gasUsed: '0xe3c37', effectiveGasPrice: '0x70479f8', status: '0x1' },
    { transactionHash: '0x584a8344eb66abc377c36c395df0c31efd87b435124af0831fd2e313e29cc0a4', gasUsed: '0x25a36', effectiveGasPrice: '0x5f5e101', status: '0x1' },
    { transactionHash: '0x6f37dd3fb349244d65ee5b9d808ac8030f51de4b14b8277c32c4ee0d76c41a34', gasUsed: '0x44db65', effectiveGasPrice: '0x5f5e100', status: '0x1' },
    { transactionHash: '0x1e353fbc093729499fdfe7168356f539206ac4657eff4dbc933ada015f0b5d27', gasUsed: '0x4f6c3', effectiveGasPrice: '0x5f5e100', status: '0x1' },
    { transactionHash: '0x96986270db064f7efec52191c0c5beaedcc00e33d0b11f34e0511108f7793bfe', gasUsed: '0xb9479', effectiveGasPrice: '0x5f5e100', status: '0x1' }
  ]
});

export const REKAMAN_KECIL = bacaEvm({
  result: {
    number: '0x3450503',
    timestamp: '0x6b2e8d49',
    gasLimit: '0x2dc6c0',
    gasUsed: '0x83a39',
    transactions: [
      { hash: '0x69497311e2aee65c5a2e80192fef4c7290345fe04039b0b4c31a8d4f53c9b390', to: '0xb88339cb7199b77e23db6e890353e22632ba630f' },
      { hash: '0x153fbfdb28c3b181b621e5a9e1d892e68ad39d51e37db65a488ebaac1588f298', to: '0x998d7c178a1f9607b47ea3a8e22426451b3ce707' },
      { hash: '0x37f3e66333a8048b8c73faea74ad8dcc1245898c3525f7d27deff23694c1fb24', to: '0x278d858f05b94576c1e6f73285886876ff6ef8d2' },
      { hash: '0x7851297ae27408a9d49310bd21791ce3466a22b6710bdaa13bd75de31be4e5ee', to: '0x233ff29b239abc1d7748605da9b205c3e008626e' }
    ]
  }
}, {
  result: [
    { transactionHash: '0x69497311e2aee65c5a2e80192fef4c7290345fe04039b0b4c31a8d4f53c9b390', gasUsed: '0xb584', effectiveGasPrice: '0x8c122780', status: '0x1' },
    { transactionHash: '0x153fbfdb28c3b181b621e5a9e1d892e68ad39d51e37db65a488ebaac1588f298', gasUsed: '0x41abf', effectiveGasPrice: '0x1dcd6500', status: '0x1' },
    { transactionHash: '0x37f3e66333a8048b8c73faea74ad8dcc1245898c3525f7d27deff23694c1fb24', gasUsed: '0x14ce0', effectiveGasPrice: '0x9058563', status: '0x0' },
    { transactionHash: '0x7851297ae27408a9d49310bd21791ce3466a22b6710bdaa13bd75de31be4e5ee', gasUsed: '0x21d16', effectiveGasPrice: '0x5f5e101', status: '0x1' }
  ]
});
