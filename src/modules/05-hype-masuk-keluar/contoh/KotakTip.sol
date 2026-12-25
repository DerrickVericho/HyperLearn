// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Kotak tip. Siapa pun bisa mengirim HYPE ke sini. Belum ada cara mengeluarkannya.
contract KotakTip {
    uint256 public totalTip;
    mapping(address pengirim => uint256) public tipDari;

    event TipMasuk(address indexed pengirim, uint256 jumlah);

    error SengajaGagal(uint256 saldoSementara);

    receive() external payable {
        _catat();
    }

    function beriTip() external payable {
        _catat();
    }

    function intip() external payable returns (uint256 dikirim, uint256 isiKontrak) {
        _catat();
        return (msg.value, address(this).balance);
    }

    function tipLaluGagal() external payable {
        _catat();
        revert SengajaGagal(address(this).balance);
    }

    function _catat() internal {
        tipDari[msg.sender] += msg.value;
        totalTip += msg.value;
        emit TipMasuk(msg.sender, msg.value);
    }
}
