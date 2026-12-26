// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

/// Pool dari lab 1. Sekarang siapa pun bisa mengisinya, dan bagiannya dicatat sebagai share ERC-20.
contract ClubPool is ERC20 {
    using SafeERC20 for IERC20;

    uint256 public constant LOCKED_SHARES = 1000;
    address public constant LOCK = address(0xdead);

    IERC20 public immutable hype;
    IERC20 public immutable club;

    uint256 public hypeReserve;
    uint256 public clubReserve;

    error UnknownToken(IERC20 token);
    error TooLittleOut(uint256 amountOut, uint256 minAmountOut);
    error Expired(uint256 deadline);
    error TooMuchClub(uint256 clubIn, uint256 maxClubIn);
    error TooFewShares(uint256 shares, uint256 minShares);

    constructor(IERC20 hype_, IERC20 club_) ERC20("CLUB Pool Share", "CPS") {
        hype = hype_;
        club = club_;
    }

    /// Aturan 1 dan 2.
    function addLiquidity(uint256 hypeIn, uint256 maxClubIn, uint256 minShares) external returns (uint256 shares) {
        uint256 supply = totalSupply();
        uint256 clubIn;
        if (supply == 0) {
            clubIn = maxClubIn;
            shares = Math.sqrt(hypeIn * clubIn) - LOCKED_SHARES;
            _mint(LOCK, LOCKED_SHARES);
        } else {
            clubIn = Math.mulDiv(hypeIn, clubReserve, hypeReserve, Math.Rounding.Ceil);
            if (clubIn > maxClubIn) revert TooMuchClub(clubIn, maxClubIn);
            shares = Math.min(hypeIn * supply / hypeReserve, clubIn * supply / clubReserve);
        }
        if (shares < minShares) revert TooFewShares(shares, minShares);

        hypeReserve += hypeIn;
        clubReserve += clubIn;
        _mint(msg.sender, shares);
        hype.safeTransferFrom(msg.sender, address(this), hypeIn);
        club.safeTransferFrom(msg.sender, address(this), clubIn);
    }

    /// Aturan 3.
    function removeLiquidity(uint256 shares, uint256 minHypeOut, uint256 minClubOut)
        external
        returns (uint256 hypeOut, uint256 clubOut)
    {
        uint256 supply = totalSupply();
        hypeOut = shares * hypeReserve / supply;
        clubOut = shares * clubReserve / supply;
        if (hypeOut < minHypeOut) revert TooLittleOut(hypeOut, minHypeOut);
        if (clubOut < minClubOut) revert TooLittleOut(clubOut, minClubOut);

        hypeReserve -= hypeOut;
        clubReserve -= clubOut;
        _burn(msg.sender, shares);
        hype.safeTransfer(msg.sender, hypeOut);
        club.safeTransfer(msg.sender, clubOut);
    }

    /// Dari lab 1.
    function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut) public pure returns (uint256) {
        uint256 amountInAfterFee = amountIn * 997;
        return (amountInAfterFee * reserveOut) / (reserveIn * 1000 + amountInAfterFee);
    }

    /// Dari lab 1.
    function swap(IERC20 tokenIn, uint256 amountIn, uint256 minAmountOut, uint256 deadline)
        external
        returns (uint256 amountOut)
    {
        if (block.timestamp > deadline) revert Expired(deadline);

        IERC20 tokenOut;
        if (tokenIn == hype) {
            tokenOut = club;
            amountOut = getAmountOut(amountIn, hypeReserve, clubReserve);
            hypeReserve += amountIn;
            clubReserve -= amountOut;
        } else if (tokenIn == club) {
            tokenOut = hype;
            amountOut = getAmountOut(amountIn, clubReserve, hypeReserve);
            clubReserve += amountIn;
            hypeReserve -= amountOut;
        } else {
            revert UnknownToken(tokenIn);
        }
        if (amountOut < minAmountOut) revert TooLittleOut(amountOut, minAmountOut);

        tokenIn.safeTransferFrom(msg.sender, address(this), amountIn);
        tokenOut.safeTransfer(msg.sender, amountOut);
    }
}
