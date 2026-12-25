// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// Celengan untuk satu jenis token. Penabung memegang share, dan share itu sendiri adalah token.
contract CelenganToken is ERC20 {
    using SafeERC20 for IERC20;

    uint256 public constant KUNCI_MAKS = 365 days;

    IERC20 public immutable aset;
    mapping(address penabung => uint256) public bukaPada;

    event Dikunci(address indexed penabung, uint256 bukaPada);

    error MasihTerkunci(uint256 bukaPada);
    error KunciTerlaluLama(uint256 maksimum, uint256 diminta);

    constructor(IERC20 aset_) ERC20("Share Celengan", "sCEL") {
        aset = aset_;
    }

    /// Menyetor token yang sudah diizinkan lewat approve. 1 token menjadi 1 share.
    function setor(uint256 jumlah) external {
        aset.safeTransferFrom(msg.sender, address(this), jumlah);
        _mint(msg.sender, jumlah);
    }

    /// Menukar share kembali menjadi token.
    function tarik(uint256 jumlah) external {
        _burn(msg.sender, jumlah);
        aset.safeTransfer(msg.sender, jumlah);
    }

    /// Mengunci share pemanggil selama `lama` detik dari sekarang. Bisa diperpanjang, tidak bisa dipersingkat.
    function kunci(uint256 lama) external {
        if (lama > KUNCI_MAKS) revert KunciTerlaluLama(KUNCI_MAKS, lama);
        uint256 waktuBuka = block.timestamp + lama;
        if (waktuBuka < bukaPada[msg.sender]) revert MasihTerkunci(bukaPada[msg.sender]);
        bukaPada[msg.sender] = waktuBuka;
        emit Dikunci(msg.sender, waktuBuka);
    }

    /// Dilewati setiap kali share dicetak, dipindahkan, atau dibakar.
    function _update(address from, address to, uint256 value) internal override {
        if (block.timestamp < bukaPada[from]) revert MasihTerkunci(bukaPada[from]);
        if (block.timestamp < bukaPada[to]) revert MasihTerkunci(bukaPada[to]);
        super._update(from, to, value);
    }
}
