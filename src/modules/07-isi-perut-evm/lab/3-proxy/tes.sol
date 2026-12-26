// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Proxy, CelenganV1, CelenganV2} from "./Lab.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// Perintah khusus alat tes. Alamat dan namanya sama dengan Foundry.
interface Vm {
    struct Log {
        bytes32[] topics;
        bytes data;
        address emitter;
    }

    function recordLogs() external;
    function getRecordedLogs() external returns (Log[] memory);
}

Vm constant VM = Vm(0x7109709ECfa91a80626fF3989D68f67F5b1DD12D);

/// Pengguna. Bisa memanggil apa pun dan menerima HYPE.
contract Dompet {
    receive() external payable {}

    function panggil(address ke, uint256 nilai, bytes calldata data) external returns (bool ok, bytes memory hasil) {
        return ke.call{value: nilai}(data);
    }
}

/// Logika yang membaca slot mana pun milik proxy. Dipasang lewat naikkan.
contract Pengintip {
    function slot(bytes32 nomor) external view returns (bytes32 isi) {
        assembly {
            isi := sload(nomor)
        }
    }
}

abstract contract Dasar {
    using Strings for uint256;

    bytes32 constant SLOT_LOGIKA = 0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc;
    bytes32 constant SLOT_ADMIN = 0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103;

    CelenganV1 logika;
    Proxy proxy;
    CelenganV1 jar; // proxy, dipanggil seolah-olah CelenganV1
    Dompet ani;
    Dompet budi;

    function setUp() public {
        ani = new Dompet();
        budi = new Dompet();
        _isi(ani);
        _isi(budi);
        logika = new CelenganV1();
        proxy = new Proxy(address(logika), abi.encodeCall(CelenganV1.mulai, (address(ani))));
        jar = CelenganV1(address(proxy));
    }

    function _isi(Dompet siapa) internal {
        (bool ok, ) = address(siapa).call{value: 100 ether}("");
        require(ok);
    }

    function _setor(Dompet siapa, uint256 jumlah) internal {
        (bool ok, ) = siapa.panggil(address(proxy), jumlah, abi.encodeCall(jar.setor, ()));
        require(ok, "setoran lewat proxy ditolak. Periksa apakah fallback sudah ada dan bertanda payable.");
    }

    function _angka(string memory fungsi) internal view returns (uint256) {
        return _baca(fungsi, abi.encodeWithSignature(fungsi));
    }

    function _angka(string memory fungsi, address siapa) internal view returns (uint256) {
        return _baca(fungsi, abi.encodeWithSignature(fungsi, siapa));
    }

    function _baca(string memory fungsi, bytes memory data) internal view returns (uint256) {
        (bool ok, bytes memory isi) = address(proxy).staticcall(data);
        require(ok && isi.length == 32, string.concat(fungsi, " lewat proxy tidak ada jawabannya. Periksa: _pasang mencatat alamat logika, fallback memanggil _teruskan, dan naikkan memanggil _pasang."));
        return abi.decode(isi, (uint256));
    }

    function _sama(string memory nama, uint256 nyata, uint256 harap) internal pure {
        require(nyata == harap, string.concat(nama, " seharusnya ", harap.toString(), ", ternyata ", nyata.toString()));
    }

    function _alamat(string memory nama, bytes32 slot, address harap) internal view {
        uint256 isi = _baca(nama, abi.encodeCall(Pengintip.slot, (slot)));
        require(isi == uint256(uint160(harap)), string.concat(nama, " seharusnya ", Strings.toHexString(harap), ", ternyata ", Strings.toHexString(isi)));
    }

    function _galat(string memory nama, bool ok, bytes memory isi, bytes memory harap) internal pure {
        require(!ok, string.concat(nama, " seharusnya ditolak, ternyata berhasil"));
        require(keccak256(isi) == keccak256(harap), string.concat(nama, " ditolak dengan alasan yang salah"));
    }
}

/// Proxy dengan logika versi pertama.
contract ProxyTest is Dasar {
    function testDataTinggalDiProxy() public {
        _setor(ani, 5 ether);
        _setor(budi, 7 ether);
        _sama("saldo Ani lewat proxy", _angka("saldoDari(address)", address(ani)), 5 ether);
        _sama("totalSimpanan lewat proxy", _angka("totalSimpanan()"), 12 ether);
        _sama("saldo Ani di kontrak logika", logika.saldoDari(address(ani)), 0);
        _sama("HYPE di proxy", address(proxy).balance, 12 ether);
        _sama("HYPE di kontrak logika", address(logika).balance, 0);
    }

    function testErrorDanHypeDiteruskan() public {
        _setor(ani, 5 ether);
        (bool ok, bytes memory isi) = ani.panggil(address(proxy), 0, abi.encodeCall(jar.tarik, (6 ether)));
        _galat("Ani menarik 6 dari 5", ok, isi, abi.encodeWithSelector(CelenganV1.SaldoKurang.selector, 5 ether, 6 ether));
        (ok, ) = ani.panggil(address(proxy), 0, abi.encodeCall(jar.tarik, (2 ether)));
        require(ok, "Ani menarik 2 dari 5 seharusnya berhasil");
        _sama("HYPE Ani", address(ani).balance, 97 ether);
    }

    function testMulaiHanyaSekali() public {
        require(address(uint160(_angka("pemilik()"))) == address(ani), "pemilik di proxy seharusnya Ani");
        (bool ok, bytes memory isi) = budi.panggil(address(proxy), 0, abi.encodeCall(jar.mulai, (address(budi))));
        _galat("Budi memanggil mulai lagi", ok, isi, abi.encodeWithSelector(CelenganV1.SudahDimulai.selector));
    }

    function testAlamatTanpaKodeDitolak() public {
        (bool ok, bytes memory isi) = address(proxy).call(abi.encodeCall(proxy.naikkan, (address(0xBEEF))));
        _galat("naikkan ke alamat tanpa kode", ok, isi, abi.encodeWithSelector(Proxy.TanpaKode.selector, address(0xBEEF)));
    }

    function testSlotBaku() public {
        address p = address(new Pengintip());
        proxy.naikkan(p);
        _alamat("SLOT_LOGIKA", SLOT_LOGIKA, p);
        _alamat("SLOT_ADMIN", SLOT_ADMIN, address(this));
        _alamat("slot 0", 0, address(ani));
    }
}

/// Proxy yang dinaikkan ke versi kedua.
contract UpgradeTest is Dasar {
    using Strings for uint256;

    function testHanyaAdminYangMenaikkan() public {
        address v2 = address(new CelenganV2());
        (bool ok, bytes memory isi) = budi.panggil(address(proxy), 0, abi.encodeCall(proxy.naikkan, (v2)));
        _galat("Budi memanggil naikkan", ok, isi, abi.encodeWithSelector(Proxy.BukanAdmin.selector, address(budi)));
        VM.recordLogs();
        proxy.naikkan(v2);
        Vm.Log[] memory log = VM.getRecordedLogs();
        require(log.length == 1, string.concat("naikkan seharusnya menerbitkan 1 event, ternyata ", log.length.toString()));
        require(log[0].topics[0] == Proxy.Upgraded.selector && log[0].topics[1] == bytes32(uint256(uint160(v2))), "Upgraded seharusnya berisi alamat logika baru");
    }

    function testDataSelamatSesudahNaik() public {
        _setor(ani, 5 ether);
        _setor(budi, 7 ether);
        proxy.naikkan(address(new CelenganV2()));
        require(address(uint160(_angka("pemilik()"))) == address(ani), "pemilik berubah sesudah naik ke V2");
        _sama("totalSimpanan sesudah naik ke V2", _angka("totalSimpanan()"), 12 ether);
        _sama("saldo Ani sesudah naik ke V2", _angka("saldoDari(address)", address(ani)), 5 ether);
        _sama("saldo Budi sesudah naik ke V2", _angka("saldoDari(address)", address(budi)), 7 ether);
        _sama("batasSetoran sebelum diatur", _angka("batasSetoran()"), 0);
        _sama("dijeda sebelum diatur", _angka("dijeda()"), 0);
    }

    function testFiturBaruV2() public {
        _setor(ani, 5 ether);
        proxy.naikkan(address(new CelenganV2()));
        CelenganV2 v2 = CelenganV2(payable(address(proxy)));
        (bool ok, ) = ani.panggil(address(proxy), 0, abi.encodeCall(v2.atur, (true, 3 ether)));
        require(ok, "pemilik seharusnya bisa memanggil atur");
        bytes memory isi;
        (ok, isi) = budi.panggil(address(proxy), 1 ether, abi.encodeCall(v2.setor, ()));
        _galat("menyetor saat dijeda", ok, isi, abi.encodeWithSelector(CelenganV2.SedangDijeda.selector));
        (ok, ) = ani.panggil(address(proxy), 0, abi.encodeCall(v2.atur, (false, 3 ether)));
        (ok, isi) = budi.panggil(address(proxy), 3 ether + 1, abi.encodeCall(v2.setor, ()));
        _galat("menyetor di atas batas", ok, isi, abi.encodeWithSelector(CelenganV2.MelebihiBatas.selector, 3 ether, 3 ether + 1));
        _setor(budi, 3 ether);
        _sama("totalSimpanan", _angka("totalSimpanan()"), 8 ether);
        _sama("saldo Ani", _angka("saldoDari(address)", address(ani)), 5 ether);
    }
}
