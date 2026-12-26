// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Lemari {
    uint128 public setoran;
    uint64 public dibukaPada;
    bool public aktif;
    uint256 public total;
    mapping(address penabung => uint256) public saldo;
    uint256[] public riwayat;
    string public catatan;

    function catat(uint128 jumlah) external {
        setoran = jumlah;
        dibukaPada = uint64(block.timestamp);
        aktif = true;
        total += jumlah;
        saldo[msg.sender] += jumlah;
        riwayat.push(jumlah);
    }

    function tulis(string calldata teks) external {
        catatan = teks;
    }

    /// Isi mentah satu slot, 32 byte apa adanya.
    function isiSlot(uint256 nomor) external view returns (bytes32 isi) {
        assembly {
            isi := sload(nomor)
        }
    }
}
