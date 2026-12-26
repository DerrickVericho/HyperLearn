// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Pencatat {
    uint256 public angka;

    function isi(uint256 baru) external {
        angka = baru;
    }
}

contract ProxyMini {
    // Slot jauh, supaya tidak bertabrakan dengan variabel milik Pencatat.
    bytes32 private constant SLOT_LOGIKA = 0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc;

    constructor(address logika) {
        assembly {
            sstore(SLOT_LOGIKA, logika)
        }
    }

    fallback() external payable {
        assembly {
            let logika := sload(SLOT_LOGIKA)
            calldatacopy(0, 0, calldatasize())
            let berhasil := delegatecall(gas(), logika, 0, calldatasize(), 0, 0)
            returndatacopy(0, 0, returndatasize())
            switch berhasil
            case 0 { revert(0, returndatasize()) }
            default { return(0, returndatasize()) }
        }
    }
}
