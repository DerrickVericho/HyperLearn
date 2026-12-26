// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";

struct PerpAssetInfo {
    string coin;
    uint32 marginTableId;
    uint8 szDecimals;
    uint8 maxLeverage;
    bool onlyIsolated;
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

/// Memindahkan jumlah token antara satuan Core dan satuan ERC-20, dan membaca banyak harga sekaligus.
contract CoreTreasury {
    address internal constant ORACLE_PX = address(0x807);
    address internal constant PERP_ASSET_INFO = address(0x80a);
    address internal constant TOKEN_INFO = address(0x80c);

    /// Nomor token HYPE di mainnet. Di testnet 1105.
    uint32 public constant HYPE_TOKEN = 150;
    /// Batas gas satu pembacaan. perpAssetInfo(BTC) butuh 10.504.
    uint256 public constant READ_GAS = 50_000;

    error ReadFailed(address precompile, uint256 id);
    error EmptyAnswer(address precompile, uint256 id);
    error NoPrice(uint256 id);
    error NotLinked(uint32 token);

    /// Aturan 1: desimal ERC-20 dikurangi desimal Core.
    function extraDecimals(uint32 token) public view returns (int8) {
        if (token == HYPE_TOKEN) return 10;
        TokenInfo memory info = abi.decode(_read(TOKEN_INFO, token), (TokenInfo));
        if (info.evmContract == address(0)) revert NotLinked(token);
        return info.evmExtraWeiDecimals;
    }

    /// Aturan 2.
    function evmToCore(uint32 token, uint256 evmAmount) external view returns (uint64 coreAmount, uint256 dust) {
        int8 extra = extraDecimals(token);
        if (extra < 0) return (SafeCast.toUint64(evmAmount * 10 ** uint8(-extra)), 0);
        if (extra > 0) {
            uint256 unit = 10 ** uint8(extra);
            return (SafeCast.toUint64(evmAmount / unit), evmAmount % unit);
        }
    }

    /// Aturan 3.
    function coreToEvm(uint32 token, uint64 coreAmount) external view returns (uint256 evmAmount, uint256 dust) {
        int8 extra = extraDecimals(token);
        if (extra > 0) return (coreAmount * 10 ** uint8(extra), 0);
        if (extra < 0) {
            uint256 unit = 10 ** uint8(-extra);
            return (coreAmount / unit, coreAmount % unit);
        }
    }

    /// Aturan 4. ok[i] false berarti perps[i] tidak punya harga yang bisa dipakai.
    function perpPrices(uint32[] calldata perps) external view returns (bool[] memory ok, uint256[] memory prices) {
        ok = new bool[](perps.length);
        prices = new uint256[](perps.length);
        for (uint256 i = 0; i < perps.length; i++) {
            (bool a, bytes memory px) = ORACLE_PX.staticcall{gas: READ_GAS}(abi.encode(perps[i]));
            (bool b, bytes memory info) = PERP_ASSET_INFO.staticcall{gas: READ_GAS}(abi.encode(perps[i]));
            if (!a || !b || px.length == 0 || info.length == 0) continue;
            uint256 raw = abi.decode(px, (uint64));
            if (raw == 0) continue;
            ok[i] = true;
            prices[i] = raw * 10 ** (2 + abi.decode(info, (PerpAssetInfo)).szDecimals);
        }
    }

    // Dari lab 1.

    function perpPrice(uint32 perp) public view returns (uint256) {
        uint256 raw = abi.decode(_read(ORACLE_PX, perp), (uint64));
        if (raw == 0) revert NoPrice(perp);
        PerpAssetInfo memory info = abi.decode(_read(PERP_ASSET_INFO, perp), (PerpAssetInfo));
        return raw * 10 ** (2 + info.szDecimals);
    }

    function _read(address precompile, uint256 id) internal view returns (bytes memory answer) {
        bool success;
        (success, answer) = precompile.staticcall(abi.encode(id));
        if (!success) revert ReadFailed(precompile, id);
        if (answer.length == 0) revert EmptyAnswer(precompile, id);
    }
}
