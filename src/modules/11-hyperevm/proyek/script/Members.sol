// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Daftar 300 anggota buatan. Di proyek sungguhan, isinya dibaca dari file.
library Members {
    uint256 internal constant TOTAL = 300;

    function member(uint256 i) internal pure returns (address) {
        return address(uint160(uint256(keccak256(abi.encode("anggota club", i)))));
    }

    function amount(uint256 i) internal pure returns (uint256) {
        return (i + 1) * 1e18;
    }

    /// Anggota `start` sampai sebelum `end`.
    function slice(uint256 start, uint256 end) internal pure returns (address[] memory members, uint256[] memory amounts) {
        members = new address[](end - start);
        amounts = new uint256[](end - start);
        for (uint256 i = start; i < end; i++) {
            members[i - start] = member(i);
            amounts[i - start] = amount(i);
        }
    }
}
