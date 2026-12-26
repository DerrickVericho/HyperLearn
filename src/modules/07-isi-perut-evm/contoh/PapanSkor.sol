// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract LogikaSkor {
    uint256 public skor;

    function tambah(uint256 jumlah) external {
        skor += jumlah;
    }
}

contract PapanSkor {
    address public logika = address(new LogikaSkor());
    uint256 public skor;

    error Gagal();

    function tambah(uint256 jumlah) external {
        (bool ok, ) = logika.delegatecall(abi.encodeCall(LogikaSkor.tambah, (jumlah)));
        if (!ok) revert Gagal();
    }
}
