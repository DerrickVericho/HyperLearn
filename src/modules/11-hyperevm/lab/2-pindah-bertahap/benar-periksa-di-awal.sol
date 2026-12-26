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
        uint256 from = next;
        if (from == memberCount) revert AlreadyDone();

        uint256 left = memberCount - from;
        if (maxItems < left) left = maxItems;

        uint256 sum;
        if (gasleft() <= 120_000) revert NotEnoughGas();
        for (; moved < left && gasleft() > 95_000;) {
            uint256 id = from + moved;
            uint256 p = oldPoints.points(id);
            points[id] = p;
            sum += p;
            moved++;
        }
        if (moved == 0) revert NotEnoughGas();

        next = from + moved;
        totalPoints += sum;
        emit Migrated(from, from + moved);
    }
}
