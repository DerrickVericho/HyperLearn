// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Token ERC-20 dari nol. Nama fungsi dan event mengikuti standar, jadi tetap bahasa Inggris.
contract Koin {
    string public constant name = "Koin Belajar";
    string public constant symbol = "KOIN";
    uint8 public constant decimals = 18;

    uint256 public totalSupply;
    mapping(address pemegang => uint256) public balanceOf;
    mapping(address pemilik => mapping(address pemakai => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    error SaldoKurang(uint256 tersedia, uint256 diminta);
    error IzinKurang(uint256 tersedia, uint256 diminta);

    /// Semua koin awal menjadi milik pembuat kontrak.
    constructor(uint256 jumlahAwal) {
        totalSupply = jumlahAwal;
        balanceOf[msg.sender] = jumlahAwal;
        emit Transfer(address(0), msg.sender, jumlahAwal);
    }

    /// Memindahkan koin milik pemanggil.
    function transfer(address to, uint256 value) external returns (bool) {
        _pindah(msg.sender, to, value);
        return true;
    }

    /// Memberi izin kepada spender untuk memindahkan koin pemanggil, paling banyak value.
    function approve(address spender, uint256 value) external returns (bool) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }

    /// Memindahkan koin milik from, memakai izin yang ia berikan kepada pemanggil.
    function transferFrom(address from, address to, uint256 value) external returns (bool) {
        uint256 izin = allowance[from][msg.sender];
        if (value > izin) revert IzinKurang(izin, value);
        allowance[from][msg.sender] = izin - value;
        _pindah(from, to, value);
        return true;
    }

    function _pindah(address from, address to, uint256 value) internal {
        uint256 saldoPengirim = balanceOf[from];
        uint256 saldoPenerima = balanceOf[to];
        if (value > saldoPengirim) revert SaldoKurang(saldoPengirim, value);
        balanceOf[from] = saldoPengirim - value;
        balanceOf[to] = saldoPenerima + value;
        emit Transfer(from, to, value);
    }
}
