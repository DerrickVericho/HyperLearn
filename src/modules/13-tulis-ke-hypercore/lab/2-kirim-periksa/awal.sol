// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";

interface ICoreWriter {
    function sendRawAction(bytes calldata data) external;
}

/// Memindahkan HYPE milik satu pemilik: EVM -> spot Core -> saldo staking, dan kembali ke antrean 7 hari.
/// Satu kiriman berjalan pada satu waktu. Hasilnya diperiksa, tidak dianggap berhasil.
contract StakeDesk {
    enum Kind {
        None,
        Bridge,
        Stake,
        Unstake
    }

    struct Pending {
        Kind kind;
        uint64 amount; // satuan Core, 8 desimal
        uint64 balanceBefore; // saldo bukti sebelum mengirim
        uint64 sentAt;
    }

    ICoreWriter internal constant CORE_WRITER = ICoreWriter(0x3333333333333333333333333333333333333333);
    address internal constant HYPE_BRIDGE = 0x2222222222222222222222222222222222222222;
    address internal constant SPOT_BALANCE = address(0x801);
    address internal constant DELEGATOR_SUMMARY = address(0x805);
    address internal constant CORE_USER_EXISTS = address(0x810);

    uint64 public constant HYPE_TOKEN = 150;
    /// Satu satuan Core HYPE sama dengan 10^10 wei EVM.
    uint256 public constant EVM_PER_CORE = 1e10;
    /// Pilihan kontrak ini, bukan batas dari protokol.
    uint256 public constant MAX_WAIT = 60;

    address public immutable owner;
    Pending public pending;

    event Sent(Kind kind, uint64 amount);
    event Settled(Kind kind, uint64 amount, bool success);

    error NotOwner();
    error Busy();
    error NothingPending();
    error StillWaiting();
    error NoCoreAccount();
    error BadAmount();
    error NotEnough(uint256 available);
    error ReadFailed(address precompile);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    receive() external payable {}

    /// Aturan 1: kirim HYPE ke spot Core. Sisa di bawah 10^10 wei akan terbakar, jadi ditolak.
    function bridge(uint256 evmAmount) external onlyOwner {
        // Tulis di sini.
    }

    /// Aturan 2: spot Core -> saldo staking, aksi 4.
    function stake(uint64 amount) external onlyOwner {
        // Tulis di sini.
    }

    /// Aturan 2: saldo staking -> antrean penarikan, aksi 5.
    function unstake(uint64 amount) external onlyOwner {
        // Tulis di sini.
    }

    /// Aturan 3: siapa pun boleh memeriksa hasilnya.
    function settle() external returns (bool success) {
        // Tulis di sini.
    }

    /// Aturan 4: semua HYPE milik kontrak ini, 18 desimal.
    function totalHype() external view returns (uint256) {
        // Tulis di sini.
    }

    function _start(Kind kind, uint64 amount) internal {
        // Tulis di sini.
    }

    function _send(uint24 actionId, uint64 amount) internal {
        // Tulis di sini.
    }

    /// Saldo yang berubah kalau kiriman jenis ini berhasil.
    function _evidence(Kind kind) internal view returns (uint64 balance) {
        // Tulis di sini.
    }

    function _arrived(Pending memory p) internal view returns (bool) {
        // Tulis di sini.
    }

    function _coreTotal() internal view returns (uint256) {
        (uint64 total,) = _spot();
        (uint64 delegated, uint64 undelegated, uint64 withdrawing) = _staking();
        return uint256(total) + delegated + undelegated + withdrawing;
    }

    function _spot() internal view returns (uint64 total, uint64 hold) {
        (total, hold,) = abi.decode(_read(SPOT_BALANCE, abi.encode(address(this), HYPE_TOKEN)), (uint64, uint64, uint64));
    }

    function _staking() internal view returns (uint64 delegated, uint64 undelegated, uint64 withdrawing) {
        (delegated, undelegated, withdrawing,) =
            abi.decode(_read(DELEGATOR_SUMMARY, abi.encode(address(this))), (uint64, uint64, uint64, uint64));
    }

    function _read(address precompile, bytes memory args) internal view returns (bytes memory answer) {
        bool ok;
        (ok, answer) = precompile.staticcall{gas: 50_000}(args);
        if (!ok || answer.length == 0) revert ReadFailed(precompile);
    }
}
