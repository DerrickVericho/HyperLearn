/** Satu event Transfer. `value` adalah angka 256-bit dalam hex, seperti jawaban eth_getLogs. */
export interface Log { token: string; from: string; to: string; value: string }
export interface Block { number: number; hash: string; parentHash: string; logs: Log[] }
export type Result = 'applied' | 'duplicate' | 'missing-parent';

const ZERO = '0x0000000000000000000000000000000000000000';

/** Saldo satu token, dihitung dari blok yang dikirim node. */
export class Ledger {
  private balances = new Map<string, number>();
  private head?: Block;
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  apply(block: Block): Result {
    if (this.head && block.number <= this.head.number) return 'duplicate';
    for (const log of block.logs) {
      if (log.token !== this.token) continue;
      const value = Number(log.value);
      const from = this.balances.get(log.from) ?? 0;
      const to = this.balances.get(log.to) ?? 0;
      if (log.from !== ZERO) this.balances.set(log.from, from - value);
      if (log.to !== ZERO) this.balances.set(log.to, to + value);
    }
    this.head = block;
    return 'applied';
  }

  balanceOf(account: string): bigint {
    return BigInt(this.balances.get(account) ?? 0);
  }
}
