// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IOldPoints {
    function points(uint256 id) external view returns (uint256);
}

contract NewPoints {
    IOldPoints public immutable oldPoints;
    uint256 public immutable memberCount;

    uint256 public next; // id anggota berikutnya yang belum dipindah
    uint256 public totalPoints;
    mapping(uint256 id => uint256) public points;

    error AlreadyDone();
    error NotEnoughGas();

    event Migrated(uint256 from, uint256 to);

    constructor(IOldPoints oldPoints_, uint256 memberCount_) {
        oldPoints = oldPoints_;
        memberCount = memberCount_;
    }

    function migrate(uint256 maxItems) external returns (uint256 moved) {
        // Versi ini memindahkan semua anggota dalam satu transaksi.
        // Dengan 60 anggota ia masih muat. Dengan 200 anggota tidak ada blok kecil yang menampungnya.
        maxItems;
        for (uint256 id = 0; id < memberCount; id++) {
            points[id] = oldPoints.points(id);
            totalPoints += points[id];
            moved++;
        }
    }
}
