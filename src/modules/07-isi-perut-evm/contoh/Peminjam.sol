// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Pencatat {
    uint256 public angka;
    address public pengisi;

    function isi(uint256 baru) external {
        angka = baru;
        pengisi = msg.sender;
    }
}

/// Urutan variabelnya sengaja sama dengan Pencatat, ditambah satu di belakang.
contract Peminjam {
    uint256 public angka;
    address public pengisi;
    Pencatat public pencatat = new Pencatat();

    error Gagal();

    function lewatCall(uint256 baru) external {
        pencatat.isi(baru);
    }

    function lewatDelegatecall(uint256 baru) external {
        (bool ok, ) = address(pencatat).delegatecall(abi.encodeCall(Pencatat.isi, (baru)));
        if (!ok) revert Gagal();
    }

    function isiPencatat() external view returns (uint256 angkaDiSana, address pengisiDiSana) {
        return (pencatat.angka(), pencatat.pengisi());
    }
}
