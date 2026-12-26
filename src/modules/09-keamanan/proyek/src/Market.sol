// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IPriceFeed, IShop} from "./Interfaces.sol";

/// Everything around the vault. Out of scope: assume it works as written.
contract ClubToken is ERC20 {
    constructor() ERC20("Club", "CLUB") {
        _mint(msg.sender, 1_000_000 ether);
    }
}

/// Trades CLUB and HYPE from its own stock. The more you buy, the more expensive it gets.
contract Shop is IShop {
    IERC20 public immutable club;

    constructor(IERC20 club_) payable {
        club = club_;
    }

    /// CLUB per 1 HYPE, 18 decimals: simply the ratio of what is in stock.
    function price() external view returns (uint256) {
        return club.balanceOf(address(this)) * 1e18 / address(this).balance;
    }

    function sellHype() external payable returns (uint256 clubOut) {
        clubOut = club.balanceOf(address(this)) * msg.value / address(this).balance;
        club.transfer(msg.sender, clubOut);
    }

    function sellClub(uint256 clubIn) external returns (uint256 hypeOut) {
        hypeOut = address(this).balance * clubIn / (club.balanceOf(address(this)) + clubIn);
        club.transferFrom(msg.sender, address(this), clubIn);
        (bool ok,) = msg.sender.call{value: hypeOut}("");
        require(ok, "HYPE transfer failed");
    }
}

contract PriceFeed is IPriceFeed, Ownable {
    uint256 private _price;
    uint256 private _updatedAt;

    constructor(uint256 price_) Ownable(msg.sender) {
        post(price_);
    }

    function post(uint256 price_) public onlyOwner {
        _price = price_;
        _updatedAt = block.timestamp;
    }

    function latest() external view returns (uint256, uint256) {
        return (_price, _updatedAt);
    }
}
