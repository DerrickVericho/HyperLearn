// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Attacker, HypeBank} from "./Lab.sol";

/// Penabung biasa.
contract Saver {
    function save(HypeBank bank) external payable {
        bank.deposit{value: msg.value}();
    }
}

/// Bukan bank. Hanya mencatat apa yang diminta Attacker.
contract Pencatat {
    uint256 public disetor;
    uint256 public ditarik;
    mapping(address => uint256) public balanceOf;

    function deposit() external payable {
        disetor += msg.value;
    }

    function withdrawAll() external {
        require(disetor > 0, "withdrawAll() dipanggil sebelum deposit()");
        ditarik += 1;
    }
}

contract TesLab {
    HypeBank bank;
    Attacker attacker;

    receive() external payable {}

    function setUp() external {
        bank = new HypeBank();
        attacker = new Attacker(bank);
    }

    function test_1_ModalDisetorLaluDitarik() external {
        Pencatat catatan = new Pencatat();
        attacker = new Attacker(HypeBank(address(catatan)));
        _jalankan(3 ether);
        require(catatan.disetor() == 3 ether, "seluruh modal harus disetor lewat deposit(). Lihat TODO 1");
        require(catatan.ditarik() > 0, "withdrawAll() belum dipanggil. Lihat TODO 1");
    }

    /// Ani 10 HYPE, modal 1. Semua 11 HYPE keluar dari bank.
    function test_2_BankKosong() external {
        _serang(10 ether, 1 ether);
        require(address(bank).balance == 0, "bank masih berisi HYPE. Tarikan harus berulang sampai habis");
    }

    /// Ani 2 HYPE, modal 2. Pas habis di tarikan kedua.
    function test_3_IsiBankSamaDenganTarikan() external {
        _serang(2 ether, 2 ether);
        require(address(bank).balance == 0, "isi bank tepat sama dengan satu tarikan, jadi masih bisa ditarik");
    }

    /// Ani 5 HYPE, modal 2. Tarikan 2, 2, 2. Sisa 1 tidak cukup untuk satu tarikan.
    function test_4_BerhentiSaatTidakCukup() external {
        _serang(5 ether, 2 ether);
        require(address(bank).balance == 1 ether, "bank harus tersisa 1 HYPE");
    }

    function test_5_HasilSampaiKeOwner() external {
        uint256 sebelum = address(this).balance;
        _serang(10 ether, 1 ether);
        require(address(attacker).balance == 0, "HYPE masih tertinggal di kontrak Attacker. Lihat TODO 3");
        require(address(this).balance == sebelum, "owner harus menerima modal dan seluruh isi bank");
    }

    function _serang(uint256 isi, uint256 modal) internal {
        new Saver().save{value: isi}(bank);
        _jalankan(modal);
        require(address(bank).balance < isi, "isi bank tidak berkurang, jadi belum ada yang tercuri. Lihat TODO 2");
    }

    function _jalankan(uint256 modal) internal {
        try attacker.attack{value: modal}() {}
        catch Error(string memory sebab) {
            bool kirimGagal = keccak256(bytes(sebab)) == keccak256("HYPE transfer failed");
            revert(string.concat("attack() dibatalkan: ", sebab, kirimGagal ? ". Penarikan ulang di receive() ditolak bank. Lihat TODO 2" : ""));
        } catch {
            revert("attack() dibatalkan tanpa pesan. Kalau TODO 1 dan 2 sudah benar, periksa jumlah yang dikirim ke owner di TODO 3");
        }
    }
}
