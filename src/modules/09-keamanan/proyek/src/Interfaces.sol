// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// A shop where anyone can trade CLUB for HYPE.
interface IShop {
    /// CLUB per 1 HYPE, 18 decimals.
    function price() external view returns (uint256);
}

/// A price posted by the team every few minutes.
interface IPriceFeed {
    /// CLUB per 1 HYPE, 18 decimals, and when it was posted.
    function latest() external view returns (uint256 price, uint256 updatedAt);
}
