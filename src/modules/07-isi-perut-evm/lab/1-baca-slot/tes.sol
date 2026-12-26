// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Arsip, PembacaArsip} from "./Lab.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

contract ArsipTest {
    using Strings for uint256;

    // Alamat yang byte pertamanya tidak nol, supaya pergeseran yang salah terlihat.
    address constant ANI = 0xa11Ce00000000000000000000000000000000a11;
    address constant BUDI = 0xB0D0000000000000000000000000000000000b0D;
    address constant CITRA = 0xc174000000000000000000000000000000000c17;

    Arsip arsip;
    PembacaArsip pembaca;

    function setUp() public {
        arsip = new Arsip(CITRA, 1798156800, true);
        pembaca = new PembacaArsip();
        arsip.catat(ANI, 11, 5, 50);
        arsip.catat(BUDI, 22, 7, 70);
        arsip.catat(ANI, 33, 9, 90);
    }

    function testBukaSlot0() public view {
        _cekSlot0(arsip, CITRA, 1798156800, true);
    }

    function testBukaSlot0NilaiUjung() public {
        _cekSlot0(new Arsip(BUDI, type(uint64).max, false), BUDI, type(uint64).max, false);
        _cekSlot0(new Arsip(address(0), 0, true), address(0), 0, true);
    }

    function testSlotPoin() public view {
        _cekAngka("slotPoin(Ani)", pembaca.slotPoin(ANI), 33);
        _cekAngka("slotPoin(Budi)", pembaca.slotPoin(BUDI), 22);
    }

    function testSlotDaftar() public view {
        _cekAlamat("slotDaftar(0)", pembaca.slotDaftar(0), ANI);
        _cekAlamat("slotDaftar(1)", pembaca.slotDaftar(1), BUDI);
        _cekAlamat("slotDaftar(2)", pembaca.slotDaftar(2), ANI);
        _cekAngka("slotDaftar(3), sesudah isi terakhir,", pembaca.slotDaftar(3), 0);
    }

    function testSlotTarget() public view {
        _cekAngka("slotTarget(Ani)", pembaca.slotTarget(ANI), 90);
        _cekAngka("slotTarget(Budi)", pembaca.slotTarget(BUDI), 70);
    }

    function _cekSlot0(Arsip a, address pemilik, uint64 dibukaPada, bool aktif) internal view {
        (address p, uint64 d, bool k) = pembaca.bukaSlot0(a.ambilSlot(0));
        require(p == pemilik, string.concat("pemilik seharusnya ", _teks(pemilik), ", ternyata ", _teks(p)));
        require(d == dibukaPada, string.concat("dibukaPada seharusnya ", uint256(dibukaPada).toString(), ", ternyata ", uint256(d).toString()));
        require(k == aktif, string.concat("aktif seharusnya ", aktif ? "true" : "false", ", ternyata ", k ? "true" : "false"));
    }

    function _cekAngka(string memory nama, bytes32 slot, uint256 harap) internal view {
        _cekTerisi(nama, slot);
        uint256 isi = uint256(arsip.ambilSlot(slot));
        require(isi == harap, string.concat(nama, " menunjuk slot yang berisi ", isi.toString(), ", seharusnya ", harap.toString()));
    }

    function _cekAlamat(string memory nama, bytes32 slot, address harap) internal view {
        _cekTerisi(nama, slot);
        address isi = address(uint160(uint256(arsip.ambilSlot(slot))));
        require(isi == harap, string.concat(nama, " menunjuk slot yang berisi ", _teks(isi), ", seharusnya ", _teks(harap)));
    }

    function _cekTerisi(string memory nama, bytes32 slot) internal pure {
        require(slot != 0, string.concat(nama, " masih menunjuk slot 0"));
    }

    function _teks(address a) internal pure returns (string memory) {
        if (a == ANI) return "alamat Ani";
        if (a == BUDI) return "alamat Budi";
        if (a == CITRA) return "alamat Citra";
        if (a == address(0)) return "alamat nol";
        return Strings.toHexString(a);
    }
}
