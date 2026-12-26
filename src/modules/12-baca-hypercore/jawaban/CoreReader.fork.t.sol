// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

import {Test} from "forge-std/Test.sol";
import {CoreReader, PerpAssetInfo, SpotInfo} from "../src/CoreReader.sol";

/// Membaca HyperCore sungguhan. Jalankan dengan profil fork: FOUNDRY_PROFILE=fork, lalu
/// forge test --match-path "fork/CoreReader*" --fork-url hyperevm
/// Batas RPC 100 permintaan per menit. Jangan memakai fuzz atau invariant di sini.
contract CoreReaderForkTest is Test {
    uint32 constant BTC_PERP = 0;
    uint32 constant HYPE_PERP = 159;
    uint32 constant HYPE_SPOT = 107;
    uint64 constant HYPE_TOKEN = 150;

    CoreReader reader;

    function setUp() public {
        reader = new CoreReader();
    }

    /// Contoh jadi: index harus menunjuk aset yang kamu kira.
    function test_index_menunjuk_aset_yang_benar() public view {
        (, bytes memory btc) = address(0x80a).staticcall(abi.encode(BTC_PERP));
        assertEq(abi.decode(btc, (PerpAssetInfo)).coin, "BTC");
        (, bytes memory hype) = address(0x80a).staticcall(abi.encode(HYPE_PERP));
        assertEq(abi.decode(hype, (PerpAssetInfo)).coin, "HYPE");
        (, bytes memory pair) = address(0x80b).staticcall(abi.encode(HYPE_SPOT));
        assertEq(abi.decode(pair, (SpotInfo)).tokens[0], HYPE_TOKEN);
    }

    /// 1. Oracle dan mark BTC paling jauh berbeda 2%.
    function test_oracle_dekat_dengan_mark() public view {
        (, bytes memory mark) = address(0x806).staticcall(abi.encode(BTC_PERP));
        assertApproxEqRel(reader.perpPrice(BTC_PERP), uint256(abi.decode(mark, (uint64))) * 1e7, 0.02e18);
    }

    /// 2. HYPE perp dan HYPE spot paling jauh berbeda 5%. Salah desimal berarti selisih minimal 10 kali.
    function test_perp_dekat_dengan_spot() public view {
        assertApproxEqRel(reader.perpPrice(HYPE_PERP), reader.spotPrice(HYPE_SPOT), 0.05e18);
    }

    /// 3. Perp yang tidak ada harus ditolak dengan error yang jelas.
    function test_perp_yang_tidak_ada() public {
        vm.expectRevert(abi.encodeWithSelector(CoreReader.ReadFailed.selector, address(0x807), 99999));
        reader.perpPrice(99999);
    }
}
