// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, Vm} from "forge-std/Test.sol";
import {ActionEncoder, Order, Tif} from "../ActionEncoder.sol";

interface ICoreWriter {
    function sendRawAction(bytes calldata data) external;
}

contract MahalReceive {
    uint256 public n;
    receive() external payable { n = 1; }
}

contract MurahReceive {
    receive() external payable {}
}

contract CoreWriterForkTest is Test {
    ICoreWriter constant CORE_WRITER = ICoreWriter(0x3333333333333333333333333333333333333333);

    function setUp() public {
        vm.createSelectFork("https://rpc.hyperliquid.xyz/evm");
    }

    function test_corewriter_asli_menerbitkan_payload_kita() public {
        bytes memory p = new ActionEncoder().limitOrder(Order(false, 1, true, 1583_10000000, 1430000, 4, false, Tif.Ioc, 72135));
        vm.recordLogs();
        uint256 g = gasleft();
        CORE_WRITER.sendRawAction(p);
        g -= gasleft();
        Vm.Log[] memory l = vm.getRecordedLogs();
        emit log_named_uint("gas panggilan", g);
        assertEq(l.length, 1);
        assertEq(l[0].topics[0], keccak256("RawAction(address,bytes)"));
        assertEq(l[0].topics[1], bytes32(uint256(uint160(address(this)))));
        assertEq(abi.decode(l[0].data, (bytes)), p);
    }

    function test_isi_kosong_juga_diterima() public {
        uint256 g = gasleft();
        CORE_WRITER.sendRawAction("");
        emit log_named_uint("gas kosong", g - gasleft());
    }

    function test_gas_kurang_dan_success_diabaikan() public {
        (bool ok,) = address(CORE_WRITER).call{gas: 20_000}(abi.encodeCall(ICoreWriter.sendRawAction, ("")));
        assertFalse(ok);
    }

    function test_hype_ke_sistem() public {
        vm.recordLogs();
        (bool ok,) = 0x2222222222222222222222222222222222222222.call{value: 1 ether}("");
        assertTrue(ok);
        assertEq(vm.getRecordedLogs()[0].topics[0], keccak256("Received(address,uint256)"));
    }

    function test_receive_9000_gas() public {
        (bool ok,) = address(new MahalReceive()).call{value: 1, gas: 9_000}("");
        assertFalse(ok);
        (ok,) = address(new MurahReceive()).call{value: 1, gas: 9_000}("");
        assertTrue(ok);
    }
}
