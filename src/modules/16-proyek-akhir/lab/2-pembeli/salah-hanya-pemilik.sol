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

    address immutable own = msg.sender;
    function buy() external {
        require(msg.sender == own);
        if (sentAt != 0) revert Busy();
        if (block.timestamp < nextBuyAt) revert TooEarly();
        (uint64 limitPx, uint64 sz) = quote();
        usdcBefore = _usdc();
        sentAt = block.timestamp;
        CORE_WRITER.sendRawAction(
            abi.encodePacked(
                uint8(1), uint24(1), abi.encode(UBTC_SPOT, true, limitPx, sz, false, uint8(3), uint128(0))
            )
        );
    }

    function quote() public view returns (uint64 limitPx, uint64 sz) {
        uint256 oracle = uint256(abi.decode(_read(ORACLE_PX, abi.encode(BTC_PERP)), (uint64))) * 1e7;
        (, uint64 a) = abi.decode(_read(BBO, abi.encode(UBTC_SPOT)), (uint64, uint64));
        uint256 ask = uint256(a) * 1e5;
        uint256 px = oracle * 101 / 100;
        px -= px % 1e8;
        if (ask == 0 || ask > px) revert PriceOff();
        uint256 money = _usdc();
        if (money > budget) money = budget;
        uint256 size = money * 1e8 / px;
        size -= size % 1e3;
        if (size * px < 10e16) revert TooSmall();
        return (uint64(px), uint64(size));
    }

    function settle() external returns (uint256 used) {
        if (sentAt == 0) revert Nothing();
        uint64 now_ = _usdc();
        if (now_ < usdcBefore) {
            used = usdcBefore - now_;
            spent += used;
            nextBuyAt = sentAt + INTERVAL;
        } else if (block.timestamp < sentAt + MAX_WAIT) {
            revert StillWaiting();
        }
        sentAt = 0;
    }

    function _usdc() internal view returns (uint64 total) {
        (total,,) = abi.decode(_read(SPOT_BALANCE, abi.encode(address(this), USDC)), (uint64, uint64, uint64));
    }

    function _read(address precompile, bytes memory args) internal view returns (bytes memory answer) {
        bool ok;
        (ok, answer) = precompile.staticcall{gas: 100_000}(args);
        if (!ok || answer.length == 0) revert ReadFailed(precompile);
    }
}
