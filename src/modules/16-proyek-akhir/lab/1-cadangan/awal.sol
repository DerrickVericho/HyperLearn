// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

interface ICoreWriter {
    function sendRawAction(bytes calldata data) external;
}

/// Penerbit utang dalam dolar, dijamin UBTC yang tersebar di HyperEVM dan HyperCore.
contract ReserveDesk {
    using SafeERC20 for IERC20;

    ICoreWriter constant CORE_WRITER = ICoreWriter(0x3333333333333333333333333333333333333333);
    address constant SPOT_BALANCE = address(0x801);
    address constant ORACLE_PX = address(0x807);
    address constant BBO = address(0x80e);

    uint64 constant UBTC = 197;
    uint32 constant BTC_PERP = 0;
    uint32 constant UBTC_SPOT = 10142;
    address constant UBTC_SYSTEM = 0x20000000000000000000000000000000000000c5;

    IERC20 public immutable ubtc;
    address public immutable owner;

    uint256 public owed; // USD, 8 desimal
    uint256 public expected; // saldo Core sesudah semua kiriman tiba, 10 desimal. 0 = tidak ada kiriman

    error NotOwner();
    error BadAmount();
    error InFlight();
    error NotEnough();
    error ReadFailed(address precompile);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(IERC20 ubtc_) {
        ubtc = ubtc_;
        owner = msg.sender;
    }

    // ---- diberikan ----

    /// Mengirim UBTC ke HyperCore. Beberapa kiriman boleh berjalan bersamaan.
    function toCore(uint256 amount) external onlyOwner {
        if (amount == 0) revert BadAmount();
        _beforeSend(amount);
        ubtc.safeTransfer(UBTC_SYSTEM, amount);
    }

    /// Mengirim UBTC dari HyperCore ke orang lain. Ditahan selama masih ada kiriman di jalan.
    function payOut(address to, uint64 amount) external onlyOwner {
        if (!confirm()) revert InFlight();
        CORE_WRITER.sendRawAction(abi.encodePacked(uint8(1), uint24(6), abi.encode(to, UBTC, amount)));
    }

    function repay(uint256 usd) external onlyOwner {
        owed -= usd;
    }

    // ---- tugasmu ----

    /// Aturan 1: dipanggil sebelum UBTC keluar. Kalau saldo Core sudah mencapai `expected`, kiriman lama
    /// sudah tiba, jadi mulai lagi dari saldo sekarang. Lalu tambahkan kiriman baru.
    /// `amount` memakai satuan EVM: 1 UBTC = 10^8. Di Core 1 UBTC = 10^10.
    function _beforeSend(uint256 amount) internal {
        // Tulis di sini.
    }

    /// Aturan 3: true kalau tidak ada kiriman di jalan, dan catatannya dihapus. False kalau masih ada.
    function confirm() public returns (bool) {
        // Tulis di sini.
    }

    /// Aturan 2: semua UBTC, termasuk yang di jalan. 10 desimal.
    function holdings() public view returns (uint256) {
        // Tulis di sini.
    }

    /// Aturan 4: nilai paling rendah dan paling tinggi, dalam dolar 8 desimal.
    /// Harga mentah: oracle 500000 dan bbo 50000000 sama-sama berarti 50.000 dolar.
    function reserves() public view returns (uint256 low, uint256 high) {
        // Tulis di sini.
    }

    /// Aturan 5: seluruh utang sesudahnya tidak boleh melebihi nilai rendah.
    function borrow(uint256 usd) external onlyOwner {
        // Tulis di sini.
    }

    /// Aturan 6: true hanya kalau jaminannya pasti kurang.
    function mustHalt() external view returns (bool) {
        // Tulis di sini.
    }

    // ---- diberikan ----

    function _coreBalance() internal view returns (uint256 total) {
        (uint64 t,,) = abi.decode(_read(SPOT_BALANCE, abi.encode(address(this), UBTC)), (uint64, uint64, uint64));
        return t;
    }

    function _read(address precompile, bytes memory args) internal view returns (bytes memory answer) {
        bool ok;
        (ok, answer) = precompile.staticcall{gas: 100_000}(args);
        if (!ok || answer.length == 0) revert ReadFailed(precompile);
    }
}
