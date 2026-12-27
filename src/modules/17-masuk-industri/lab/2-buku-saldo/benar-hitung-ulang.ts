/** Satu event Transfer. `value` adalah angka 256-bit dalam hex, seperti jawaban eth_getLogs. */
export interface Log { token: string; from: string; to: string; value: string }
export interface Block { number: number; hash: string; parentHash: string; logs: Log[] }
export type Result = 'applied' | 'duplicate' | 'missing-parent';

const ZERO = '0x0000000000000000000000000000000000000000';

/** Menyimpan rantai saja. Saldo dihitung ulang setiap ditanya. Lambat, tetapi benar. */
export class Ledger {
  private chain: Block[] = [];

  constructor(private token: string) {}

  apply(block: Block): Result {
    if (this.chain.some((b) => b.hash === block.hash)) return 'duplicate';
    const parent = this.chain.findIndex((b) => b.hash === block.parentHash);
    if (this.chain.length > 0 && parent === -1) return 'missing-parent';
    this.chain = [...this.chain.slice(0, parent + 1), block];
    return 'applied';
  }

  balanceOf(account: string): bigint {
    const sama = (x: string, y: string) => x.toLowerCase() === y.toLowerCase();
    if (sama(account, ZERO)) return 0n;
    let saldo = 0n;
    for (const log of this.chain.flatMap((b) => b.logs)) {
      if (!sama(log.token, this.token)) continue;
      if (sama(log.from, account)) saldo -= BigInt(log.value);
      if (sama(log.to, account)) saldo += BigInt(log.value);
    }
    return saldo;
  }
}
