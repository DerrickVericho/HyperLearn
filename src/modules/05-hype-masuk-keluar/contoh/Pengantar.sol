// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Kontrak tanpa receive() dan tanpa fungsi payable.
contract RumahTanpaPintu {}

/// Mengantar HYPE dari isinya sendiri. Jumlah diketik dalam HYPE utuh supaya mudah.
contract Pengantar {
    RumahTanpaPintu public rumah = new RumahTanpaPintu();
    uint256 public tercatatTerkirim;

    event Terkirim(address indexed tujuan, uint256 jumlah);

    error KirimGagal(address tujuan, uint256 jumlah);

    function isi() external payable {}

    function antar(address tujuan, uint256 hype) external {
        uint256 jumlah = hype * 1 ether;
        tercatatTerkirim += jumlah;
        (bool ok, ) = tujuan.call{value: jumlah}("");
        if (!ok) revert KirimGagal(tujuan, jumlah);
        emit Terkirim(tujuan, jumlah);
    }

    function antarKeRumahA(uint256 hype) external {
        uint256 jumlah = hype * 1 ether;
        tercatatTerkirim += jumlah;
        address(rumah).call{value: jumlah}("");
        emit Terkirim(address(rumah), jumlah);
    }

    function antarKeRumahB(uint256 hype) external {
        uint256 jumlah = hype * 1 ether;
        tercatatTerkirim += jumlah;
        (bool ok, ) = address(rumah).call{value: jumlah}("");
        if (!ok) revert KirimGagal(address(rumah), jumlah);
        emit Terkirim(address(rumah), jumlah);
    }
}
