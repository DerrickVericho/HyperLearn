// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC4626, ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";

/// WHYPE adalah ERC-20 dengan dua fungsi tambahan: membungkus dan membuka bungkus HYPE.
interface IWHYPE is IERC20 {
    function deposit() external payable;
    function withdraw(uint256 wad) external;
}

/// Celengan bersama. Penabung memegang share, dan nilai share ikut naik kalau isi celengan bertambah.
contract HypeJar is ERC4626 {
    uint256 public constant KUNCI_MAKS = 365 days;
    IWHYPE public constant WHYPE = IWHYPE(0x5555555555555555555555555555555555555555);

    mapping(address penabung => uint256) public bukaPada;

    event Dikunci(address indexed penabung, uint256 bukaPada);

    error JumlahNol();
    error KirimGagal(address penerima, uint256 jumlah);
    error MasihTerkunci(uint256 bukaPada);
    error KunciTerlaluLama(uint256 maksimum, uint256 diminta);

    constructor() ERC20("HypeJar Share", "sJAR") ERC4626(WHYPE) {}

    /// HYPE dari WHYPE adalah hasil membuka bungkus. HYPE dari siapa pun selain itu adalah setoran.
    receive() external payable {
        // TODO 2: HYPE dari kontrak WHYPE cukup diterima. HYPE dari siapa pun selain itu adalah setoran.
    }

    /// Menyetor HYPE. Dibungkus menjadi WHYPE, lalu pemanggil mendapat share.
    function setor() external payable {
        _setor();
    }

    /// Menarik sejumlah HYPE dengan membakar share secukupnya.
    function tarik(uint256 jumlah) external {
        // TODO 2: bakar share pemanggil lewat withdraw, dengan kontrak ini sebagai penerima WHYPE-nya.
        // Buka bungkusnya, lalu kirim HYPE ke pemanggil. Tolak dengan KirimGagal kalau pengirimannya gagal.
    }

    /// Menambah isi celengan tanpa mendapat share. Nilainya terbagi ke semua pemegang share.
    function beriHadiah() external payable {
        WHYPE.deposit{value: msg.value}();
    }

    /// Mengunci share pemanggil selama `lama` detik dari sekarang. Bisa diperpanjang, tidak bisa dipersingkat.
    function kunci(uint256 lama) external {
        if (lama > KUNCI_MAKS) revert KunciTerlaluLama(KUNCI_MAKS, lama);
        uint256 waktuBuka = block.timestamp + lama;
        if (waktuBuka < bukaPada[msg.sender]) revert MasihTerkunci(bukaPada[msg.sender]);
        bukaPada[msg.sender] = waktuBuka;
        emit Dikunci(msg.sender, waktuBuka);
    }

    /// Nilai share milik penabung dalam WHYPE, dibulatkan ke bawah.
    function saldoDari(address penabung) external view returns (uint256) {
        return convertToAssets(balanceOf(penabung));
    }

    // TODO 3: tulis ulang maxRedeem. Selama terkunci, jawabannya 0.

    function _setor() internal {
        // TODO 1: hitung share untuk msg.value dengan previewDeposit. Kalau hasilnya 0, tolak dengan JumlahNol.
        // Bungkus HYPE-nya menjadi WHYPE, cetak share untuk pemanggil, lalu terbitkan Deposit.
        // Urutannya penting: kapan harga share harus dihitung?
    }

    // TODO 4: tulis ulang _decimalsOffset supaya penyetor pertama tidak bisa merugikan penyetor berikutnya.

    /// Dilewati setiap kali share dicetak, dipindahkan, atau dibakar.
    function _update(address from, address to, uint256 value) internal override {
        if (block.timestamp < bukaPada[from]) revert MasihTerkunci(bukaPada[from]);
        super._update(from, to, value);
    }
}
