// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Dompet yang disiapkan sesudah deploy, seperti kontrak di belakang proxy.
contract SavingsWallet {
    address public owner;

    error NotOwner(address caller);

    function initialize(address owner_) external {
        owner = owner_;
    }

    function withdrawAll() external {
        if (msg.sender != owner) revert NotOwner(msg.sender);
        (bool ok,) = msg.sender.call{value: address(this).balance}("");
        require(ok, "HYPE transfer failed");
    }

    receive() external payable {}
}
