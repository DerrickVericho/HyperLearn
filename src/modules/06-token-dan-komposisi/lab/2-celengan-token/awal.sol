// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// Celengan untuk satu jenis token. Penabung memegang share, dan share itu sendiri adalah token.
// TODO 1: jadikan kontrak ini turunan ERC20, lalu isi nama dan simbolnya di constructor.
contract CelenganToken {
    using SafeERC20 for IERC20;

    uint256 public constant KUNCI_MAKS = 365 days;

    IERC20 public immutable aset;
    mapping(address penabung => uint256) public bukaPada;

    event Dikunci(address indexed penabung, uint256 bukaPada);

    error MasihTerkunci(uint256 bukaPada);
    error KunciTerlaluLama(uint256 maksimum, uint256 diminta);

    constructor(IERC20 aset_) {
        aset = aset_;
    }

    /// Menyetor token yang sudah diizinkan lewat approve. 1 token menjadi 1 share.
    function setor(uint256 jumlah) external {
        // TODO 2: ambil token dari pemanggil lewat SafeERC20, lalu cetak share sebanyak itu untuknya.
    }

    /// Menukar share kembali menjadi token.
    function tarik(uint256 jumlah) external {
        // TODO 2: bakar share pemanggil, lalu kirim token sebanyak itu kepadanya lewat SafeERC20.
    }

    /// Mengunci share pemanggil selama `lama` detik dari sekarang. Bisa diperpanjang, tidak bisa dipersingkat.
    function kunci(uint256 lama) external {
        if (lama > KUNCI_MAKS) revert KunciTerlaluLama(KUNCI_MAKS, lama);
        uint256 waktuBuka = block.timestamp + lama;
        if (waktuBuka < bukaPada[msg.sender]) revert MasihTerkunci(bukaPada[msg.sender]);
        bukaPada[msg.sender] = waktuBuka;
        emit Dikunci(msg.sender, waktuBuka);
    }

    // TODO 3: tulis ulang _update supaya share milik orang yang terkunci tidak bisa keluar.
    // Kalau belum waktunya, tolak dengan MasihTerkunci. Kalau sudah, jalankan _update milik ERC20.
}
