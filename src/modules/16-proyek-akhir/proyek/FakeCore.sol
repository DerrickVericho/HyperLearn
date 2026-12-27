// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import {Vm} from "forge-std/Vm.sol";

/// Dipasang dengan vm.etch di alamat sistem, lalu meneruskan semua panggilan ke FakeCore.
contract Gate {
    FakeCore immutable core;

    constructor(FakeCore c) {
        core = c;
    }

    fallback() external payable {
        _forward();
    }

    receive() external payable {
        _forward();
    }

    function _forward() internal {
        if (uint160(address(this)) < 0x1000) {
            (bool found, bytes memory answer) = core.read(uint160(address(this)), msg.data);
            if (!found) {
                assembly {
                    invalid() // seperti precompile asli: semua gas habis
                }
            }
            assembly {
                return(add(answer, 32), mload(answer))
            }
        }
        core.receiveCall(address(this), msg.sender, msg.value, msg.data);
    }
}

/// HyperCore tiruan untuk satu pasar spot, HYPE/USDC. Tidak bergerak sebelum nextBlock() dipanggil.
contract FakeCore {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address constant WRITER = 0x3333333333333333333333333333333333333333;
    address constant BRIDGE = 0x2222222222222222222222222222222222222222;
    uint64 constant HYPE = 150;
    uint64 constant USDC = 0;

    struct Action {
        address from;
        bytes data;
        uint256 height; // dijalankan di nextBlock() yang menghasilkan blok ini
        bool fails;
    }

    struct Transfer {
        address owner;
        uint64 amount;
    }

    mapping(address => mapping(uint64 => uint64)) public actual; // keadaan Core sekarang
    mapping(address => mapping(uint64 => uint64)) public visible; // yang dijawab precompile
    mapping(address => mapping(uint64 => uint64)) public hold; // bagian saldo yang sedang terkunci
    mapping(address => bool) public accountExists;
    Action[] public actions; // semua aksi yang pernah dikirim
    uint256 public nextAction; // aksi pertama yang belum dijalankan
    Transfer[] toCore; // EVM ke Core
    Transfer[] toEvm; // Core ke EVM, sudah keluar dari Core, tiba di nextBlock() berikutnya

    uint256 public height;
    uint64 public oracle = 700_000; // 70,0000
    uint64 public bid = 69_990_000; // 69,990
    uint64 public ask = 70_010_000; // 70,010

    // Sakelar
    uint256 public delay; // aksi menunggu sekian blok tambahan
    uint256 public failNext; // sekian aksi berikutnya ditolak diam-diam
    uint256 public fillBps = 10_000; // bagian order yang terisi
    mapping(uint160 => bool) public broken; // precompile yang gagal

    constructor() {
        bytes memory code_ = address(new Gate(this)).code;
        uint160[4] memory reads = [uint160(0x801), 0x807, 0x80e, 0x810];
        for (uint256 i; i < 4; i++) vm.etch(address(reads[i]), code_);
        vm.etch(WRITER, code_);
        vm.etch(BRIDGE, code_);
        vm.deal(BRIDGE, 1e9 ether);
    }

    function activate(address a) external {
        accountExists[a] = true;
    }

    function setDelay(uint256 n) external {
        delay = n;
    }

    function setFailNext(uint256 n) external {
        failNext = n;
    }

    function setFillBps(uint256 n) external {
        fillBps = n;
    }

    function setBroken(uint160 p, bool r) external {
        broken[p] = r;
    }

    function setPrices(uint64 o, uint64 b, uint64 a) external {
        (oracle, bid, ask) = (o, b, a);
    }

    /// Kiriman dari orang lain, atau (dengan angka lebih kecil) saldo receh yang disapu.
    function setBalance(address a, uint64 token, uint64 n) external {
        actual[a][token] = visible[a][token] = n;
    }

    function setHold(address a, uint64 token, uint64 n) external {
        hold[a][token] = n;
    }

    function actionCount() external view returns (uint256) {
        return actions.length;
    }

    /// Uang milik `a` yang sudah pergi dari satu sisi dan belum tiba di sisi lain, 8 desimal.
    function inTransit(address a) external view returns (uint256 n) {
        for (uint256 i; i < toCore.length; i++) if (toCore[i].owner == a) n += toCore[i].amount;
        for (uint256 i; i < toEvm.length; i++) if (toEvm[i].owner == a) n += toEvm[i].amount;
    }

    function read(uint160 p, bytes calldata d) external view returns (bool, bytes memory) {
        if (broken[p]) return (false, "");
        if (p == 0x801) {
            (address a, uint64 t) = abi.decode(d, (address, uint64));
            return (true, abi.encode(visible[a][t], hold[a][t], uint64(0)));
        }
        if (p == 0x807) return abi.decode(d, (uint32)) == 159 ? (true, abi.encode(oracle)) : (false, bytes(""));
        if (p == 0x80e) return abi.decode(d, (uint32)) == 10107 ? (true, abi.encode(bid, ask)) : (false, bytes(""));
        return (true, abi.encode(accountExists[abi.decode(d, (address))]));
    }

    function receiveCall(address gate, address from, uint256 value_, bytes calldata d) external {
        require(msg.sender == gate && (gate == WRITER || gate == BRIDGE));
        if (gate == BRIDGE) {
            if (value_ >= 1e10) toCore.push(Transfer(from, uint64(value_ / 1e10)));
            return;
        }
        bool fails = failNext > 0;
        if (fails) failNext--;
        // sendRawAction(bytes): selector, offset, panjang, isi
        actions.push(Action(from, abi.decode(d[4:], (bytes)), height + 1 + delay, fails));
    }

    /// Menutup blok EVM sekarang dan membuka blok berikutnya, satu detik kemudian.
    function nextBlock() external {
        height++;
        vm.roll(block.number + 1);
        vm.warp(block.timestamp + 1);
        Transfer[] memory arriving = toEvm;
        delete toEvm;
        for (uint256 i; i < toCore.length; i++) actual[toCore[i].owner][HYPE] += toCore[i].amount;
        address[] memory touched = new address[](toCore.length);
        for (uint256 i; i < toCore.length; i++) touched[i] = toCore[i].owner;
        delete toCore;
        for (; nextAction < actions.length && actions[nextAction].height <= height; nextAction++) {
            Action memory a = actions[nextAction];
            if (!a.fails && accountExists[a.from]) _execute(a.from, a.data);
            _snapshot(a.from);
        }
        for (uint256 i; i < touched.length; i++) _snapshot(touched[i]);
        for (uint256 i; i < arriving.length; i++) {
            vm.prank(BRIDGE);
            // Di mainnet: batas 30.000 dikurangi 21.000 biaya dasar. 6.700 + 2.300 bonus kiriman HYPE = 9.000.
            (bool ok,) = arriving[i].owner.call{value: uint256(arriving[i].amount) * 1e10, gas: 6_700}("");
            require(ok, "HYPE ditolak penerima");
        }
    }

    function _snapshot(address a) internal {
        visible[a][HYPE] = actual[a][HYPE];
        visible[a][USDC] = actual[a][USDC];
    }

    function _execute(address a, bytes memory d) internal {
        (uint8 version, uint24 id, bytes memory body) = this.split(d);
        if (version != 1) return;
        if (id == 13) {
            (address to,, uint32 sourceDex, uint32 destinationDex, uint64 token, uint64 n) =
                abi.decode(body, (address, address, uint32, uint32, uint64, uint64));
            bool valid =
                to == BRIDGE && token == HYPE && sourceDex == type(uint32).max && destinationDex == type(uint32).max;
            if (!valid || n == 0 || n > actual[a][HYPE]) return;
            actual[a][HYPE] -= n;
            toEvm.push(Transfer(a, n));
        } else if (id == 1) {
            (uint32 asset, bool isBuy, uint64 px, uint64 sz,, uint8 tif,) =
                abi.decode(body, (uint32, bool, uint64, uint64, bool, uint8, uint128));
            if (asset != 10107 || tif != 3 || sz == 0 || sz % 1e6 != 0 || !validPx(px)) return;
            if (uint256(px) * sz < 10e16) return; // minimum 10 USDC
            uint64 filled = uint64(sz * fillBps / 10_000 / 1e6 * 1e6);
            if (isBuy) {
                uint256 cost = uint256(filled) * (uint256(ask) * 100) / 1e8;
                if (px < ask * 100 || cost > actual[a][USDC]) return;
                actual[a][USDC] -= uint64(cost);
                actual[a][HYPE] += uint64(uint256(filled) * 9993 / 10_000); // taker 0,07%, dipotong dari HYPE
            } else {
                if (px > bid * 100 || filled > actual[a][HYPE]) return;
                actual[a][HYPE] -= filled;
                actual[a][USDC] += uint64(uint256(filled) * (uint256(bid) * 100) / 1e8 * 9993 / 10_000);
            }
        }
    }

    /// Paling banyak 6 desimal dan 5 angka penting. Bilangan bulat selalu boleh.
    function validPx(uint256 px) public pure returns (bool) {
        uint256 tick = 100;
        while (px / tick >= 100_000) tick *= 10;
        return px % tick == 0 || px % 1e8 == 0;
    }

    function split(bytes calldata d) external pure returns (uint8, uint24, bytes memory) {
        return (uint8(d[0]), uint24(bytes3(d[1:4])), d[4:]);
    }
}
