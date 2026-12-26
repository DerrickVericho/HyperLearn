// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Memanggil precompile dan melaporkan apa adanya: berhasil atau tidak, berapa byte, angka pertama, dan gasnya.
contract PrecompileReader {
    uint256 public constant GAS_LIMIT = 50_000;

    struct Result {
        bool success;
        uint256 answerLength;
        uint256 firstWord;
        uint256 gasUsed;
    }

    function oraclePx(uint256 id) external view returns (Result memory) {
        return _read(address(0x807), id);
    }

    function spotPx(uint256 id) external view returns (Result memory) {
        return _read(address(0x808), id);
    }

    function bbo(uint256 id) external view returns (Result memory) {
        return _read(address(0x80e), id);
    }

    /// Alamat sesudah precompile terakhir.
    function emptyAddress(uint256 id) external view returns (Result memory) {
        return _read(address(0x815), id);
    }

    function codeLength() external view returns (uint256) {
        return address(0x807).code.length;
    }

    function _read(address precompile, uint256 id) private view returns (Result memory r) {
        bytes memory input = abi.encode(id);
        bytes memory answer;
        uint256 gasBefore = gasleft();
        (r.success, answer) = precompile.staticcall{gas: GAS_LIMIT}(input);
        r.gasUsed = gasBefore - gasleft();
        r.answerLength = answer.length;
        if (answer.length >= 32) r.firstWord = uint256(bytes32(answer));
    }
}
