// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Poin awal anggota Club. Pemilik mengisinya bertahap, lalu membukanya sekali.
contract ClubPoints {
    address public immutable owner;
    uint256 public count; // jumlah anggota yang sudah dimasukkan
    bool public isOpen;
    mapping(address member => uint256) public points;

    event Added(uint256 start, uint256 length);
    event Opened(uint256 count);

    error NotOwner(address caller);
    error WrongStart(uint256 given, uint256 expected);
    error LengthMismatch();
    error AlreadyOpen();
    error WrongCount(uint256 count, uint256 expected);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner(msg.sender);
        _;
    }

    constructor(address owner_) {
        owner = owner_;
    }

    /// `start` harus sama dengan `count`, supaya kelompok yang sama tidak bisa masuk dua kali.
    function add(uint256 start, address[] calldata members, uint256[] calldata amounts) external onlyOwner {
        if (isOpen) revert AlreadyOpen();
        if (start != count) revert WrongStart(start, count);
        if (members.length != amounts.length) revert LengthMismatch();
        for (uint256 i = 0; i < members.length; i++) {
            points[members[i]] += amounts[i];
        }
        count = start + members.length;
        emit Added(start, members.length);
    }

    /// `expectedCount` mencegah kontrak terbuka sebelum semua anggota masuk.
    function open(uint256 expectedCount) external onlyOwner {
        if (isOpen) revert AlreadyOpen();
        if (count != expectedCount) revert WrongCount(count, expectedCount);
        isOpen = true;
        emit Opened(count);
    }
}
