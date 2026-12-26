// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Fungsi HypeJar yang bisa dipanggil tesmu.
interface IHypeJar {
    function deposit() external payable;
    function depositSplit(address friend, uint256 bps) external payable;
    function withdraw(uint256 amount) external;
    function lock(uint256 duration) external;
    function balanceOf(address saver) external view returns (uint256);
    function unlockAtOf(address saver) external view returns (uint256);
}

interface Vm {
    function warp(uint256 timestamp) external; // mengubah block.timestamp
}

/// Kali ini kontrakmu adalah tesnya. Penabungnya kontrak ini sendiri: address(this).
contract JarTest {
    Vm constant vm = Vm(0x7109709ECfa91a80626fF3989D68f67F5b1DD12D);
    address constant BUDI = address(0xB0D1);
    IHypeJar jar;

    /// Dijalankan sebelum setiap tes, dengan HypeJar yang masih kosong.
    function setUp(IHypeJar jar_) external {
        jar = jar_;
    }

    /// Supaya kontrak ini bisa menerima HYPE dari withdraw().
    receive() external payable {}

    /// Contoh yang sudah jadi.
    function test_DepositIsRecorded() external {
        jar.deposit{value: 2 ether}();
        require(jar.balanceOf(address(this)) == 2 ether, "saldo harus 2 HYPE");
    }

    /// Tugas 1: tepat pada unlockAt, withdraw harus berhasil.
    function test_WithdrawAtUnlockTime() external {
        jar.deposit{value: 2 ether}();
        jar.lock(1 days);
        vm.warp(jar.unlockAtOf(address(this)));
        uint256 before = address(this).balance;
        jar.withdraw(2 ether);
        require(address(this).balance == before + 2 ether, "HYPE harus kembali");
    }

    /// Tugas 2: satu detik sebelum unlockAt, withdraw harus gagal.
    function test_RevertWhen_OneSecondEarly() external {
        jar.deposit{value: 2 ether}();
        jar.lock(1 days);
        vm.warp(jar.unlockAtOf(address(this)) - 1);
        bool succeeded;
        try jar.withdraw(2 ether) {
            succeeded = true;
        } catch {}
        require(!succeeded, "withdraw harus gagal sebelum unlockAt");
    }

    /// Tugas 3: berapa pun amount dan bps, tidak ada wei yang hilang.
    /// amount selalu 1 wei sampai 1 HYPE, dan bps selalu 0 sampai 10_000.
    function check_SplitKeepsEveryWei(uint256 amount, uint256 bps) external {
        jar.depositSplit{value: amount}(BUDI, bps);
        require(jar.balanceOf(address(this)) + jar.balanceOf(BUDI) == amount, "ada wei yang hilang");
    }
}
