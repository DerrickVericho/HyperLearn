// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {ClubPoints} from "../src/ClubPoints.sol";
import {Launch} from "../script/Launch.s.sol";
import {Members} from "../script/Members.sol";

/// Memeriksa Launch.s.sol tanpa jaringan. Muat atau tidaknya di blok kecil diperiksa di anvil.
contract LaunchTest is Test {
    Launch internal launch;

    function setUp() public {
        launch = new Launch();
    }

    function test_1_AddressIsPredictable() public {
        _run();
    }

    function test_2_FreshLaunchFinishes() public {
        _checkDone(_run());
    }

    function test_3_SecondRunSendsNothing() public {
        ClubPoints first = _run();
        vm.recordLogs();
        ClubPoints second = _run();
        assertEq(address(second), address(first), "jalan kedua memakai kontrak lain");
        assertEq(vm.getRecordedLogs().length, 0, "jalan kedua masih mengirim transaksi");
    }

    function test_4_ContinuesAfterDeployOnly() public {
        _deploy();
        _checkDone(_run());
    }

    /// Jumlahnya sengaja ganjil, supaya tidak pas dengan kelipatan BATCH.
    function test_5_ContinuesFromTheMiddle() public {
        ClubPoints club = _deploy();
        _add(club, 0, 131);
        _checkDone(_run());
    }

    function test_6_OpensWhenOnlyOpenIsMissing() public {
        ClubPoints club = _deploy();
        _add(club, 0, Members.TOTAL);
        vm.recordLogs();
        _checkDone(_run());
        assertEq(vm.getRecordedLogs().length, 1, "yang tersisa hanya satu panggilan open");
    }

    function _run() internal returns (ClubPoints club) {
        club = launch.run(); // pengirimnya kontrak tes ini
        assertEq(address(club), _expected(), "alamat harus berasal dari CREATE2 dengan SALT dan owner");
    }

    function _initCode() internal view returns (bytes memory) {
        return abi.encodePacked(type(ClubPoints).creationCode, abi.encode(address(this)));
    }

    function _expected() internal view returns (address) {
        return vm.computeCreate2Address(launch.SALT(), keccak256(_initCode()));
    }

    function _deploy() internal returns (ClubPoints) {
        (bool ok,) = CREATE2_FACTORY.call(abi.encodePacked(launch.SALT(), _initCode()));
        assertTrue(ok, "deploy lewat pabrik gagal");
        return ClubPoints(_expected());
    }

    function _add(ClubPoints club, uint256 start, uint256 end) internal {
        (address[] memory members, uint256[] memory amounts) = Members.slice(start, end);
        club.add(start, members, amounts);
    }

    function _checkDone(ClubPoints club) internal view {
        assertEq(club.count(), Members.TOTAL, "jumlah anggota belum lengkap");
        for (uint256 i = 0; i < Members.TOTAL; i++) {
            assertEq(club.points(Members.member(i)), Members.amount(i), "poin anggota salah");
        }
        assertTrue(club.isOpen(), "kontrak belum dibuka");
    }
}
