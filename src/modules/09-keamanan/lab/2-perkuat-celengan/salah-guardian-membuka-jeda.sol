// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuardTransient} from "@openzeppelin/contracts/utils/ReentrancyGuardTransient.sol";

/// Celengan untuk satu token. Bekerja untuk token biasa dan orang jujur. Buat kelima aturannya berlaku.
contract TokenJar is Ownable, Pausable, ReentrancyGuardTransient {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;
    address public guardian;

    uint256 public totalSaved;
    mapping(address saver => uint256) public balanceOf;

    error NotGuardian(address caller);
    error TouchesSavings(uint256 available, uint256 requested);

    constructor(IERC20 token_, address guardian_) Ownable(msg.sender) {
        token = token_;
        guardian = guardian_;
    }

    // Aturan 1: owner mengganti guardian dan membuka jeda. Guardian dan owner boleh menjeda.
    function setGuardian(address guardian_) external onlyOwner {
        guardian = guardian_;
    }

    function pause() external {
        if (msg.sender != guardian && msg.sender != owner()) revert NotGuardian(msg.sender);
        _pause();
    }

    function unpause() external {
        if (msg.sender != guardian && msg.sender != owner()) revert NotGuardian(msg.sender);
        _unpause();
    }

    // Aturan 2: jeda menutup setoran, tidak pernah menutup penarikan.
    // Aturan 3: yang dicatat adalah token yang benar-benar tiba.
    // Aturan 4: catatan tetap benar walaupun token memanggil kode lain di tengah transfer.
    function deposit(uint256 amount) external whenNotPaused nonReentrant {
        uint256 before = token.balanceOf(address(this));
        token.safeTransferFrom(msg.sender, address(this), amount);
        uint256 received = token.balanceOf(address(this)) - before;
        balanceOf[msg.sender] += received;
        totalSaved += received;
    }

    function withdraw(uint256 amount) external nonReentrant {
        uint256 saved = balanceOf[msg.sender];
        require(amount <= saved, "not enough saved");
        balanceOf[msg.sender] = saved - amount;
        totalSaved -= amount;
        token.safeTransfer(msg.sender, amount);
    }

    // Aturan 5: owner boleh mengambil token yang salah kirim, tetapi tidak pernah milik penabung.
    // Kalau melebihi yang boleh diambil, tolak dengan TouchesSavings(yang boleh diambil, yang diminta).
    function rescue(IERC20 stuck, address to, uint256 amount) external onlyOwner {
        uint256 available = stuck.balanceOf(address(this));
        if (address(stuck) == address(token)) available -= totalSaved;
        if (amount > available) revert TouchesSavings(available, amount);
        stuck.safeTransfer(to, amount);
    }
}
