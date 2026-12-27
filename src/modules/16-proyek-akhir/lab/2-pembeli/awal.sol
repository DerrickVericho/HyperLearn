// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface ICoreWriter {
    function sendRawAction(bytes calldata data) external;
}

/// Membeli UBTC sekali sehari dengan USDC di HyperCore. Siapa pun boleh memicunya.
contract SteadyBuyer {
    ICoreWriter constant CORE_WRITER = ICoreWriter(0x3333333333333333333333333333333333333333);
    address constant SPOT_BALANCE = address(0x801);
    address constant ORACLE_PX = address(0x807);
    address constant BBO = address(0x80e);

    uint64 constant USDC = 0;
    uint32 constant BTC_PERP = 0;
    uint32 constant UBTC_SPOT = 10142;

    uint256 public constant INTERVAL = 1 days;
    uint256 public constant MAX_WAIT = 60 seconds;

    uint64 public immutable budget; // USDC per hari, 8 desimal

    uint64 public usdcBefore; // saldo USDC saat order dikirim
    uint256 public sentAt; // 0 = tidak ada order yang ditunggu
    uint256 public nextBuyAt;
    uint256 public spent; // total USDC yang benar-benar terpakai

    error TooEarly();
    error Busy();
    error Nothing();
    error StillWaiting();
    error PriceOff();
    error TooSmall();
    error ReadFailed(address precompile);

    constructor(uint64 budget_) {
        budget = budget_;
    }

    /// Aturan 2: siapa pun boleh memanggil. Satu order pada satu waktu, satu pembelian sehari.
    function buy() external {
        // Tulis di sini.
    }

    /// Aturan 1: batas harga dan ukuran order, keduanya berskala 10^8.
    /// Harga mentah: oracle 500000 dan bbo 50000000 sama-sama berarti 50.000 dolar.
    function quote() public view returns (uint64 limitPx, uint64 sz) {
        // Tulis di sini.
    }

    /// Aturan 3: siapa pun boleh memanggil. Mengembalikan USDC yang benar-benar terpakai.
    function settle() external returns (uint256 used) {
        // Tulis di sini.
    }

    // ---- diberikan ----

    /// Saldo USDC kontrak ini di HyperCore, 8 desimal.
    function _usdc() internal view returns (uint64 total) {
        (total,,) = abi.decode(_read(SPOT_BALANCE, abi.encode(address(this), USDC)), (uint64, uint64, uint64));
    }

    function _read(address precompile, bytes memory args) internal view returns (bytes memory answer) {
        bool ok;
        (ok, answer) = precompile.staticcall{gas: 100_000}(args);
        if (!ok || answer.length == 0) revert ReadFailed(precompile);
    }
}
