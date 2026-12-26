import json
import urllib.request

RPC = "https://rpc.hyperliquid.xyz/evm"  # hanya membaca


def rpc(calls):
    body = json.dumps(
        [{"jsonrpc": "2.0", "id": i, "method": m, "params": p} for i, (m, p) in enumerate(calls)]
    ).encode()
    headers = {"content-type": "application/json", "user-agent": "latihan"}
    with urllib.request.urlopen(urllib.request.Request(RPC, body, headers), timeout=30) as r:
        answer = json.load(r)
    if isinstance(answer, dict):  # seluruh kiriman ditolak, misalnya karena batas permintaan
        raise SystemExit(answer["error"])
    return [x["result"] for x in sorted(answer, key=lambda x: x["id"])]


latest = int(rpc([("eth_blockNumber", [])])[0], 16)
# 62 blok berurutan selalu memuat minimal satu blok besar
calls = [("eth_getBlockByNumber", [hex(n), False]) for n in range(latest - 61, latest + 1)]
blocks = [b for i in range(0, len(calls), 20) for b in rpc(calls[i : i + 20])]  # RPC menolak lebih dari 20 per kiriman
for b in blocks:
    number, second, limit, used, fee = (
        int(b[k], 16) for k in ("number", "timestamp", "gasLimit", "gasUsed", "baseFeePerGas")
    )
    kind = "BESAR" if limit == 30_000_000 else "kecil"
    print(f"{number}  :{second % 60:02d}  {kind}  {used:>10,} gas  {fee / 1e9:.4f} gwei")
