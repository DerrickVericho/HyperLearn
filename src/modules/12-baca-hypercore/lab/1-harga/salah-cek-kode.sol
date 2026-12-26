// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

// Bentuk jawaban precompile, sama dengan L1Read.sol.
struct PerpAssetInfo {
    string coin;
    uint32 marginTableId;
    uint8 szDecimals;
    uint8 maxLeverage;
    bool onlyIsolated;
}

struct SpotInfo {
    string name;
    uint64[2] tokens; // [token dasar, token quote]
}

struct TokenInfo {
    string name;
    uint64[] spots;
    uint64 deployerTradingFeeShare;
    address deployer;
    address evmContract;
    uint8 szDecimals;
    uint8 weiDecimals;
    int8 evmExtraWeiDecimals;
}

/// Membaca harga HyperCore. Semua harga keluar dengan 8 desimal, seperti feed BTC/USD Chainlink.
contract CoreReader {
    address internal constant ORACLE_PX = address(0x807); // (uint32 perp) -> uint64
    address internal constant SPOT_PX = address(0x808); // (uint32 spot) -> uint64
    address internal constant PERP_ASSET_INFO = address(0x80a); // (uint32 perp) -> PerpAssetInfo
    address internal constant SPOT_INFO = address(0x80b); // (uint32 spot) -> SpotInfo
    address internal constant TOKEN_INFO = address(0x80c); // (uint32 token) -> TokenInfo

    error ReadFailed(address precompile, uint256 id);
    error EmptyAnswer(address precompile, uint256 id);
    error NoPrice(uint256 id);

    /// Aturan 1. Semua pembacaan lewat fungsi ini.
    function _read(address precompile, uint256 id) internal view returns (bytes memory answer) {
        if (precompile.code.length == 0) revert ReadFailed(precompile, id);
        bool ok;
        (ok, answer) = precompile.staticcall(abi.encode(id));
        if (!ok) revert ReadFailed(precompile, id);
        if (answer.length == 0) revert EmptyAnswer(precompile, id);
    }

    /// Aturan 2 dan 4.
    function perpPrice(uint32 perp) external view returns (uint256) {
        uint256 raw = abi.decode(_read(ORACLE_PX, perp), (uint64));
        if (raw == 0) revert NoPrice(perp);
        PerpAssetInfo memory info = abi.decode(_read(PERP_ASSET_INFO, perp), (PerpAssetInfo));
        return raw * 10 ** (2 + info.szDecimals);
    }

    /// Aturan 3 dan 4.
    function spotPrice(uint32 spot) external view returns (uint256) {
        uint256 raw = abi.decode(_read(SPOT_PX, spot), (uint64));
        if (raw == 0) revert NoPrice(spot);
        SpotInfo memory pair = abi.decode(_read(SPOT_INFO, spot), (SpotInfo));
        TokenInfo memory base = abi.decode(_read(TOKEN_INFO, pair.tokens[0]), (TokenInfo));
        return raw * 10 ** base.szDecimals;
    }
}
