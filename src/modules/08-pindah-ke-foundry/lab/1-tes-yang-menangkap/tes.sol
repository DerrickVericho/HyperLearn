// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IHypeJar, JarTest} from "./Lab.sol";

/// HypeJar yang benar. Dua titik yang dirusak dibuat virtual.
contract Benar is IHypeJar {
    mapping(address => uint256) public balanceOf;
    mapping(address => uint256) public unlockAtOf;

    function deposit() external payable {
        balanceOf[msg.sender] += msg.value;
    }

    function depositSplit(address friend, uint256 bps) external payable {
        uint256 share = msg.value * bps / 10_000;
        balanceOf[friend] += share;
        balanceOf[msg.sender] += _rest(msg.value, share, bps);
    }

    function withdraw(uint256 amount) external {
        require(!_locked(unlockAtOf[msg.sender]), "masih terkunci");
        require(balanceOf[msg.sender] >= amount, "saldo celengan tidak cukup. Sudah setor dulu?");
        balanceOf[msg.sender] -= amount;
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "kirim gagal");
    }

    function lock(uint256 duration) external {
        unlockAtOf[msg.sender] = block.timestamp + duration;
    }

    function _locked(uint256 unlockAt) internal view virtual returns (bool) {
        return block.timestamp < unlockAt;
    }

    function _rest(uint256 amount, uint256 share, uint256) internal pure virtual returns (uint256) {
        return amount - share;
    }
}

contract TerkunciSatuDetikLebihLama is Benar {
    function _locked(uint256 unlockAt) internal view override returns (bool) {
        return block.timestamp <= unlockAt;
    }
}

contract TerbukaSatuDetikLebihCepat is Benar {
    function _locked(uint256 unlockAt) internal view override returns (bool) {
        return block.timestamp + 1 < unlockAt;
    }
}

contract MembulatkanDuaKali is Benar {
    function _rest(uint256 amount, uint256, uint256 bps) internal pure override returns (uint256) {
        return amount * (10_000 - bps) / 10_000;
    }
}

contract TesLab {
    uint256 constant KALI = 16;

    error Hasil(bool lulus, bytes sebab);

    function test_1_Tugas1LulusDiKontrakBenar() external {
        _siapkan(new Benar()).test_WithdrawAtUnlockTime();
    }

    function test_2_Tugas1MenangkapKunciYangTelatSatuDetik() external {
        JarTest t = _siapkan(new TerkunciSatuDetikLebihLama());
        try t.test_WithdrawAtUnlockTime() {
            revert("tesmu lulus, padahal kontrak ini masih terkunci tepat pada unlockAt");
        } catch {}
    }

    function test_3_Tugas2LulusDiKontrakBenar() external {
        _siapkan(new Benar()).test_RevertWhen_OneSecondEarly();
    }

    function test_4_Tugas2MenangkapKunciYangTerbukaTerlaluCepat() external {
        JarTest t = _siapkan(new TerbukaSatuDetikLebihCepat());
        try t.test_RevertWhen_OneSecondEarly() {
            revert("tesmu lulus, padahal kontrak ini terbuka satu detik lebih cepat");
        } catch {}
    }

    function test_5_Tugas3BenarUntukSemuaMasukan() external {
        JarTest t = _siapkan(new Benar());
        for (uint256 i = 0; i < KALI; i++) {
            (bool lulus, bytes memory sebab) = _coba(t, i);
            if (!lulus) {
                assembly {
                    revert(add(sebab, 32), mload(sebab))
                }
            }
        }
    }

    function test_6_Tugas3MenangkapWeiYangHilang() external {
        JarTest t = _siapkan(new MembulatkanDuaKali());
        for (uint256 i = 0; i < KALI; i++) {
            (bool lulus,) = _coba(t, i);
            if (!lulus) return; // tertangkap
        }
        revert("16 masukan dicoba di kontrak yang menghilangkan wei, dan tesmu selalu lulus");
    }

    /// Selalu revert, supaya setiap masukan mulai dari HypeJar yang kosong.
    function sekali(JarTest t, uint256 amount, uint256 bps) external {
        try t.check_SplitKeepsEveryWei(amount, bps) {
            revert Hasil(true, "");
        } catch (bytes memory sebab) {
            revert Hasil(false, sebab);
        }
    }

    function bacaHasil(bytes calldata isi) external pure returns (bool, bytes memory) {
        return abi.decode(isi[4:], (bool, bytes));
    }

    function _coba(JarTest t, uint256 i) internal returns (bool lulus, bytes memory sebab) {
        (uint256 amount, uint256 bps) = _masukan(i);
        try this.sekali(t, amount, bps) {}
        catch (bytes memory isi) {
            (lulus, sebab) = this.bacaHasil(isi);
        }
    }

    /// Peran forge: angka acak, didahului nilai tepi.
    function _masukan(uint256 i) internal pure returns (uint256 amount, uint256 bps) {
        if (i == 0) return (1, 0);
        if (i == 1) return (1 ether, 10_000);
        amount = uint256(keccak256(abi.encode("amount", i))) % 1 ether + 1;
        bps = uint256(keccak256(abi.encode("bps", i))) % 10_001;
    }

    function _siapkan(Benar jar) internal returns (JarTest t) {
        t = new JarTest();
        (bool ok,) = address(t).call{value: 5 ether}("");
        require(ok, "JarTest harus bisa menerima HYPE");
        t.setUp(jar);
    }
}
