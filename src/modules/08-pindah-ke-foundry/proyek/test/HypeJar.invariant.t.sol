// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {JarSetup} from "./JarSetup.sol";
import {JarHandler} from "./JarHandler.sol";

contract HypeJarInvariantTest is JarSetup {
    JarHandler internal handler;

    function setUp() public override {
        super.setUp();
        address[] memory actors = new address[](3);
        (actors[0], actors[1], actors[2]) = (ani, budi, citra);
        handler = new JarHandler(jar, actors);
        targetContract(address(handler));
    }

    /// Contoh. Isi kontrak tidak pernah kurang dari catatannya.
    function invariant_JarIsBacked() public view {
        assertGe(address(jar).balance, jar.totalSaved());
    }

    // Tugas 5. Tulis tiga invariant lagi:
    // - jumlah semua celengan sama dengan totalSaved
    // - totalSaved cocok dengan catatan handler
    // - setiap penabung dihitung sekali
}
