/** Satu event Transfer. `value` adalah angka 256-bit dalam hex, seperti jawaban eth_getLogs. */
export interface Log { token: string; from: string; to: string; value: string }
export interface Block { number: number; hash: string; parentHash: string; logs: Log[] }
export type Result = 'applied' | 'duplicate' | 'missing-parent';

const ZERO = '0x0000000000000000000000000000000000000000';

/** Saldo satu token, dihitung dari blok yang dikirim node. */
export class Ledger {
  /** Rantai yang sedang dianggap benar, dari blok tertua ke terbaru. */
  private chain: Block[] = [];
  private balances = new Map<string, bigint>();
  private token: string;

  constructor(token: string) {
    this.token = token.toLowerCase();
  }

  apply(block: Block): Result {
    if (this.chain.some((b) => b.hash === block.hash)) return 'duplicate';
    const parent = this.chain.findIndex((b) => b.hash === block.parentHash);
    if (this.chain.length > 0 && parent === -1) { this.chain.push(block); this.move(block, 1n); return 'missing-parent'; }
    while (this.chain.length > parent + 1) this.move(this.chain.pop()!, -1n);
    this.chain.push(block);
    this.move(block, 1n);
    return 'applied';
  }

  balanceOf(account: string): bigint {
    return this.balances.get(account.toLowerCase()) ?? 0n;
  }

  /** arah 1n menerapkan blok, -1n membatalkannya. */
  private move(block: Block, arah: bigint) {
    for (const log of block.logs) {
      if (log.token.toLowerCase() !== this.token) continue;
      const value = BigInt(log.value) * arah;
      this.add(log.from, -value);
      this.add(log.to, value);
    }
  }

  private add(account: string, delta: bigint) {
    const key = account.toLowerCase();
    if (key !== ZERO) this.balances.set(key, (this.balances.get(key) ?? 0n) + delta);
  }
}
