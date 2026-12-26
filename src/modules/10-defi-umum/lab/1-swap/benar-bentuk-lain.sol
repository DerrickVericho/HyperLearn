// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// Pool dua token: HYPE (versi ERC-20) dan CLUB.
contract ClubPool {
    using SafeERC20 for IERC20;

    IERC20 public immutable hype;
    IERC20 public immutable club;

    uint256 public hypeReserve;
    uint256 public clubReserve;

    error AlreadyOpen();
    error UnknownToken(IERC20 token);
    error TooLittleOut(uint256 amountOut, uint256 minAmountOut);
    error Expired(uint256 deadline);

    constructor(IERC20 hype_, IERC20 club_) {
        hype = hype_;
        club = club_;
    }

    /// Isi awal, sekali saja. Di lab 2 fungsi ini diganti addLiquidity.
    function open(uint256 hypeIn, uint256 clubIn) external {
        if (hypeReserve != 0) revert AlreadyOpen();
        hypeReserve = hypeIn;
        clubReserve = clubIn;
        hype.safeTransferFrom(msg.sender, address(this), hypeIn);
        club.safeTransferFrom(msg.sender, address(this), clubIn);
    }

    /// Aturan 1.
    function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut) public pure returns (uint256) {
        // k dibagi cadangan baru, dibulatkan ke atas, lalu dikurangkan dari cadangan lama.
        uint256 newReserveIn = reserveIn * 1000 + amountIn * 997;
        uint256 newReserveOut = (reserveIn * 1000 * reserveOut + newReserveIn - 1) / newReserveIn;
        return reserveOut - newReserveOut;
    }

    /// Aturan 2, 3, dan 4.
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
