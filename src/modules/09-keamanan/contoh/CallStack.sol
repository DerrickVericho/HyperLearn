// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Kontrak contoh untuk visual. Ketiga bank hanya berbeda di letak kunci dan letak satu baris.
abstract contract Bank {
    mapping(address => uint256) public balanceOf;
    bool public locked;

    modifier nonReentrant() {
        require(!locked, "locked");
        locked = true;
        _;
        locked = false;
    }

    function deposit() external payable {
        balanceOf[msg.sender] += msg.value;
    }

    function withdrawAll() external virtual;
    function transfer(address to, uint256 amount) external virtual;

    function _withdrawThenRecord() internal {
        uint256 amount = balanceOf[msg.sender];
        require(amount > 0, "nothing to withdraw");
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "HYPE transfer failed");
        balanceOf[msg.sender] = 0;
    }

    function _transfer(address to, uint256 amount) internal {
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
    }
}

/// Kunci hanya di withdrawAll.
contract BankOneLock is Bank {
    function withdrawAll() external override nonReentrant {
        _withdrawThenRecord();
    }

    function transfer(address to, uint256 amount) external override {
        _transfer(to, amount);
    }
}

/// Kunci di kedua fungsi yang menulis.
contract BankTwoLocks is Bank {
    function withdrawAll() external override nonReentrant {
        _withdrawThenRecord();
    }

    function transfer(address to, uint256 amount) external override nonReentrant {
        _transfer(to, amount);
    }
}

/// Kunci di kedua fungsi, dan catatan diubah sebelum HYPE dikirim.
contract BankRecordFirst is Bank {
    function withdrawAll() external override nonReentrant {
        uint256 amount = balanceOf[msg.sender];
        require(amount > 0, "nothing to withdraw");
        balanceOf[msg.sender] = 0;
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "HYPE transfer failed");
    }

    function transfer(address to, uint256 amount) external override nonReentrant {
        _transfer(to, amount);
    }
}

/// Kontrak lain yang mempercayai angka milik bank: anggota harus menyimpan minimal 2 HYPE.
contract Club {
    Bank public immutable bank;
    mapping(address => bool) public isMember;

    constructor(Bank bank_) {
        bank = bank_;
    }

    function join() external {
        require(bank.balanceOf(msg.sender) >= 2 ether, "save 2 HYPE first");
        isMember[msg.sender] = true;
    }
}

/// Kontrak Budi. Saat HYPE tiba, ia mencoba tiga pintu berurutan.
contract BudiContract {
    Bank private immutable bank;
    Club private immutable club;
    address private immutable partner;
    bool[3] public opened; // withdrawAll, transfer, join

    constructor(Bank bank_, Club club_, address partner_) {
        bank = bank_;
        club = club_;
        partner = partner_;
    }

    function start() external payable {
        bank.deposit{value: msg.value}();
        bank.withdrawAll();
    }

    receive() external payable {
        try bank.withdrawAll() {
            opened[0] = true;
        } catch {}
        try club.join() {
            opened[2] = true;
        } catch {}
        try bank.transfer(partner, msg.value) {
            opened[1] = true;
        } catch {}
    }
}
