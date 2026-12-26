// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface ICoreWriter {
    function sendRawAction(bytes calldata data) external;
}

/// Untuk dilihat, bukan untuk dipakai: siapa pun bisa memanggilnya, jadi siapa pun menguasai akun Core kontrak ini.
contract ActionSender {
    ICoreWriter constant CORE_WRITER = ICoreWriter(0x3333333333333333333333333333333333333333);

    /// Diterbitkan CoreWriter, bukan kontrak ini. Ditulis di sini supaya bisa dibaca di layar.
    event RawAction(address indexed user, bytes data);

    /// Aksi 7. ntl memakai 6 desimal: 30 USD = 30000000.
    function sendUsdClassTransfer(uint64 ntl, bool toPerp) external {
        CORE_WRITER.sendRawAction(abi.encodePacked(uint8(1), uint24(7), abi.encode(ntl, toPerp)));
    }

    /// Aksi 999 tidak ada di HyperCore.
    function sendUnknownAction() external {
        CORE_WRITER.sendRawAction(abi.encodePacked(uint8(1), uint24(999), abi.encode(uint64(1))));
    }

    function sendNothing() external {
        CORE_WRITER.sendRawAction("");
    }
}
