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

    function toCore(uint256 amount) external onlyOwner {
        if (amount == 0) revert BadAmount();
        _beforeSend(amount);
        ubtc.safeTransfer(UBTC_SYSTEM, amount);
    }

    function payOut(address to, uint64 amount) external onlyOwner {
        if (!confirm()) revert InFlight();
        CORE_WRITER.sendRawAction(abi.encodePacked(uint8(1), uint24(6), abi.encode(to, UBTC, amount)));
    }

    function repay(uint256 usd) external onlyOwner {
        owed -= usd;
    }

    // ---- tugas ----

    function _beforeSend(uint256 amount) internal {
        uint256 core = _coreBalance();
        if (core >= expected) expected = core;
        expected += amount * 100;
    }

    function confirm() public returns (bool) {
        if (expected == 0) return true;
        if (_coreBalance() < expected) return false;
        expected = 0;
        return true;
    }

    function holdings() public view returns (uint256) {
        return ubtc.balanceOf(address(this)) * 100 + _coreBalance() + _jalan();
    }

    function _jalan() internal view returns (uint256) {
        uint256 c = _coreBalance();
        return expected > c ? expected - c : 0;
    }

    function reserves() public view returns (uint256 low, uint256 high) {
        uint256 amount = holdings();
        uint256 oracle = uint256(abi.decode(_read(ORACLE_PX, abi.encode(BTC_PERP)), (uint64))) * 100;
        (uint64 bid, uint64 ask) = abi.decode(_read(BBO, abi.encode(UBTC_SPOT)), (uint64, uint64));
        if (oracle == 0) revert ReadFailed(ORACLE_PX);
        if (bid == 0 || ask == 0) revert ReadFailed(BBO);
        low = Math.mulDiv(amount, Math.min(oracle, bid), 1e5);
        high = Math.mulDiv(amount, Math.max(oracle, ask), 1e5, Math.Rounding.Ceil);
    }

    function borrow(uint256 usd) external onlyOwner {
        (uint256 low,) = reserves();
        if (owed + usd > low) revert NotEnough();
        owed += usd;
    }

    function mustHalt() external view returns (bool) {
        (, uint256 high) = reserves();
        return high < owed;
    }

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
