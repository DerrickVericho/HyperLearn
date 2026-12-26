// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IWHYPE} from "../../src/HypeJar.sol";

/// A savings jar for HYPE. Every number in the books is backed by HYPE held here.
contract JarF {
    struct Jar {
        uint256 balance;
        uint256 unlockAt;
        bool registered;
    }

    uint256 public constant BPS = 10_000;
    uint256 public constant MAX_LOCK = 365 days;
    IWHYPE public immutable whype;

    uint256 public totalSaved;
    address[] public savers;
    mapping(address saver => Jar) private _jars;

    event Deposited(address indexed saver, uint256 amount);
    event Withdrawn(address indexed saver, uint256 amount);
    event Locked(address indexed saver, uint256 unlockAt);

    error ZeroAmount();
    error InvalidBps(uint256 bps);
    error InsufficientBalance(uint256 available, uint256 requested);
    error StillLocked(uint256 unlockAt);
    error LockTooLong(uint256 maximum, uint256 requested);
    error TransferFailed(address to, uint256 amount);

    constructor(IWHYPE whype_) {
        whype = whype_;
    }

    receive() external payable {
        deposit();
    }

    /// Saves the HYPE sent with this call.
    function deposit() public payable {
        if (msg.value == 0) revert ZeroAmount();
        _credit(msg.sender, msg.value);
    }

    /// Saves `bps` of the HYPE sent for `friend`, and the rest for the caller.
    function depositSplit(address friend, uint256 bps) external payable {
        if (msg.value == 0) revert ZeroAmount();
        if (bps > BPS) revert InvalidBps(bps);
        uint256 share = msg.value * bps / BPS;
        _credit(friend, share);
        _credit(msg.sender, msg.value - share);
    }

    function withdraw(uint256 amount) external {
        _debit(msg.sender, amount);
        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) revert TransferFailed(msg.sender, amount);
    }

    /// Withdraws as WHYPE, for callers that cannot receive HYPE.
    function withdrawAsWhype(uint256 amount) external {
        Jar storage jar = _jars[msg.sender];
        if (amount == 0) revert ZeroAmount();
        if (block.timestamp < jar.unlockAt) revert StillLocked(jar.unlockAt);
        if (amount > jar.balance) revert InsufficientBalance(jar.balance, amount);
        jar.balance -= amount;
        emit Withdrawn(msg.sender, amount);
        whype.deposit{value: amount}();
        if (!whype.transfer(msg.sender, amount)) revert TransferFailed(msg.sender, amount);
    }

    /// Locks the caller's jar for `duration` seconds from now. Can be extended, never shortened.
    function lock(uint256 duration) external {
        if (duration > MAX_LOCK) revert LockTooLong(MAX_LOCK, duration);
        Jar storage jar = _jars[msg.sender];
        uint256 newUnlockAt = block.timestamp + duration;
        if (newUnlockAt < jar.unlockAt) revert StillLocked(jar.unlockAt);
        jar.unlockAt = newUnlockAt;
        emit Locked(msg.sender, newUnlockAt);
    }

    function balanceOf(address saver) external view returns (uint256) {
        return _jars[saver].balance;
    }

    /// Unix seconds. 0 means never locked.
    function unlockAtOf(address saver) external view returns (uint256) {
        return _jars[saver].unlockAt;
    }

    /// How many different addresses have ever saved here.
    function saverCount() external view returns (uint256) {
        return savers.length;
    }

    function _credit(address saver, uint256 amount) internal {
        if (amount == 0) return;
        Jar storage jar = _jars[saver];
        if (!jar.registered) {
            jar.registered = true;
            savers.push(saver);
        }
        jar.balance += amount;
        totalSaved += amount;
        emit Deposited(saver, amount);
    }

    function _debit(address saver, uint256 amount) internal {
        if (amount == 0) revert ZeroAmount();
        Jar storage jar = _jars[saver];
        if (block.timestamp < jar.unlockAt) revert StillLocked(jar.unlockAt);
        if (amount > jar.balance) revert InsufficientBalance(jar.balance, amount);
        jar.balance -= amount;
        totalSaved -= amount;
        emit Withdrawn(saver, amount);
    }
}
