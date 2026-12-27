/** Satu event Transfer. `value` adalah angka 256-bit dalam hex, seperti jawaban eth_getLogs. */
export interface Log { token: string; from: string; to: string; value: string }
export interface Block { number: number; hash: string; parentHash: string; logs: Log[] }
export type Result = 'applied' | 'duplicate' | 'missing-parent';

const ZERO = '0x0000000000000000000000000000000000000000';

/** Menyimpan salinan saldo sesudah tiap blok. Mundur berarti membuang salinan. */
export class Ledger {
  private chain: { hash: string; balances: Map<string, bigint> }[] = [];

  constructor(private token: string) {}

  apply(block: Block): Result {
    if (this.chain.some((b) => b.hash === block.hash)) return 'duplicate';
    const parent = this.chain.findIndex((b) => b.hash === block.parentHash);
    if (this.chain.length > 0 && parent === -1) return 'missing-parent';
    this.chain.length = parent + 1;
    const balances = new Map(this.chain.at(-1)?.balances);
    const add = (account: string, delta: bigint) => {
      const key = account.toLowerCase();
      if (key !== ZERO) balances.set(key, (balances.get(key) ?? 0n) + delta);
    };
    for (const log of block.logs) {
      if (log.token.toLowerCase() !== this.token.toLowerCase()) continue;
      add(log.from, -BigInt(log.value));
      add(log.to, BigInt(log.value));
    }
    this.chain.push({ hash: block.hash, balances });
    return 'applied';
  }

  balanceOf(account: string): bigint {
    return this.chain.at(-1)?.balances.get(account.toLowerCase()) ?? 0n;
  }
}
