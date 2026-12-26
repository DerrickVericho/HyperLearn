// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
/// Pool tanpa token sungguhan dan tanpa fee. Hanya angkanya.
contract TwapPool {
    uint256 public hypeReserve = 1_000 ether;
    uint256 public clubReserve = 40_000 ether;
    uint256 public cumulative; // jumlah dari (harga x detik)
    uint256 public updatedAt = block.timestamp;
    uint256 public savedCumulative;
    uint256 public savedAt = block.timestamp;
    /// Harga sekarang: berapa CLUB untuk 1 HYPE, dengan 18 desimal.
    function spotPrice() public view returns (uint256) {
        return clubReserve * 1e18 / hypeReserve;
    }
    function sellClub(uint256 clubIn) external returns (uint256 hypeOut) {
        _update();
        hypeOut = clubIn * hypeReserve / (clubReserve + clubIn);
        clubReserve += clubIn;
        hypeReserve -= hypeOut;
    }
    function sellHype(uint256 hypeIn) external returns (uint256 clubOut) {
        _update();
        clubOut = hypeIn * clubReserve / (hypeReserve + hypeIn);
        hypeReserve += hypeIn;
        clubReserve -= clubOut;
    }
    /// Catat titik awal rentang yang baru.
    function save() external {
        _update();
        savedCumulative = cumulative;
        savedAt = block.timestamp;
    }
    /// Rata-rata harga sejak save() terakhir.
    function averagePrice() external view returns (uint256) {
        uint256 total = cumulative + spotPrice() * (block.timestamp - updatedAt);
        return (total - savedCumulative) / (block.timestamp - savedAt);
    }
    function _update() private {
        cumulative += spotPrice() * (block.timestamp - updatedAt);
        updatedAt = block.timestamp;
    }
}
