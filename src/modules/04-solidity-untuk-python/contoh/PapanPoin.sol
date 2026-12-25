// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Papan poin untuk trader. Kontrak contoh, bukan sistem poin Hyperliquid.
contract PapanPoin {
    address public pemilik;
    uint8 public musim = 254;
    uint256 private _kodeRahasia;
    uint256 public totalPoin;
    mapping(address trader => uint256) public poin;

    error BukanPemilik(address pemanggil);
    error SengajaGagal(uint256 poinSementara);

    modifier hanyaPemilik() {
        if (msg.sender != pemilik) revert BukanPemilik(msg.sender);
        _;
    }

    constructor(uint256 kodeRahasia) {
        pemilik = msg.sender;
        _kodeRahasia = kodeRahasia;
    }

    function klaim(uint256 jumlah) external {
        poin[msg.sender] += jumlah;
        totalPoin += jumlah;
    }

    function klaimLaluGagal(uint256 jumlah) external {
        poin[msg.sender] += jumlah;
        totalPoin += jumlah;
        revert SengajaGagal(poin[msg.sender]);
    }

    function musimBerikutnya() external hanyaPemilik {
        musim += 1;
    }

    function cobaTambah(uint256 jumlah) external view returns (uint256) {
        uint256 sementara = poin[msg.sender];
        sementara += jumlah;
        return sementara;
    }

    function hitungBonus(uint256 jumlah) external pure returns (uint256) {
        return jumlah * 5 / 2;
    }
}
