// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";

enum Tif {
    Alo,
    Gtc,
    Ioc
}

struct Order {
    bool isSpot;
    uint32 index; // index perp atau index spot, bukan asset ID
    bool isBuy;
    uint256 price8; // harga manusia x 10^8, seperti keluaran CoreReader di modul 12
    uint256 size8; // ukuran manusia x 10^8
    uint8 szDecimals;
    bool reduceOnly;
    Tif tif;
    uint128 cloid;
}

/// Menyusun payload untuk CoreWriter. Tidak ada yang dikirim di sini.
contract ActionEncoder {
    using SafeCast for uint256;

    error BadTick(uint256 price8);
    error BadLot(uint256 size8);

    /// Aturan 1: byte versi 0x01, nomor aksi 3 byte, lalu field.
    function frame(uint24 actionId, bytes memory fields) public pure returns (bytes memory) {
        bytes memory data = new bytes(4 + fields.length);
        data[0] = 0x01;
        data[1] = bytes1(uint8(actionId >> 16));
        data[2] = bytes1(uint8(actionId >> 8));
        data[3] = bytes1(uint8(actionId));
        for (uint256 i = 0; i < fields.length; i++) {
            data[i + 4] = fields[i];
        }
        return data;
    }

    /// Aturan 2: aksi 7. spotWei memakai 8 desimal, field ntl memakai 6.
    function usdClassTransfer(uint64 spotWei, bool toPerp) external pure returns (bytes memory) {
        return frame(7, abi.encode(spotWei / 100, toPerp));
    }

    /// Aturan 3: aksi 6.
    function spotSend(address to, uint64 token, uint64 amount) external pure returns (bytes memory) {
        return frame(6, abi.encode(to, token, amount));
    }

    /// Aturan 4: perp memakai index-nya, spot ditambah 10000.
    function assetId(bool isSpot, uint32 index) public pure returns (uint32) {
        return isSpot ? 10_000 + index : index;
    }

    /// Aturan 5: aksi 11.
    function cancelByCloid(bool isSpot, uint32 index, uint128 cloid) external pure returns (bytes memory) {
        return frame(11, abi.encode(assetId(isSpot, index), cloid));
    }

    /// Aturan 6: revert kalau harga atau ukuran pasti ditolak HyperCore.
    function checkTickAndLot(bool isSpot, uint256 price8, uint256 size8, uint8 szDecimals) public pure {
        if (size8 == 0 || size8 % 10 ** (8 - szDecimals) != 0) revert BadLot(size8);
        if (price8 == 0) revert BadTick(price8);
        if (price8 % 1e8 == 0) return;
        uint256 maxDecimals = (isSpot ? 8 : 6) - szDecimals;
        if (price8 % 10 ** (8 - maxDecimals) != 0) revert BadTick(price8);
        uint256 digits = price8;
        while (digits % 10 == 0) digits /= 10;
        if (digits >= 100_000) revert BadTick(price8);
    }

    /// Aturan 7: aksi 1.
    function limitOrder(Order calldata o) external pure returns (bytes memory) {
        checkTickAndLot(o.isSpot, o.price8, o.size8, o.szDecimals);
        return frame(
            1,
            abi.encode(
                assetId(o.isSpot, o.index),
                o.isBuy,
                o.price8.toUint64(),
                o.size8.toUint64(),
                o.reduceOnly,
                uint8(o.tif) + 1,
                o.cloid
            )
        );
    }
}
