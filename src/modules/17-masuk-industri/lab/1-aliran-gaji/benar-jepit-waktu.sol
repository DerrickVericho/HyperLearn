// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// Gaji yang mengalir per detik. Satu kontrak memegang uang semua aliran.
contract PayStream {
    using SafeERC20 for IERC20;

    struct Stream {
        address funder;
        address worker;
        uint256 total;
        uint256 paid;
        uint64 start;
        uint64 stop;
    }

    IERC20 public immutable token;
    Stream[] public streams;

    event Opened(uint256 indexed id, address indexed funder, address indexed worker, uint256 total);
    event Claimed(uint256 indexed id, uint256 amount);
    event Cancelled(uint256 indexed id, uint256 refund);

    error NotFunder(address caller);
    error BadPeriod(uint64 start, uint64 stop);

    constructor(IERC20 token_) {
        token = token_;
    }

    function open(address worker, uint256 total, uint64 start, uint64 stop) external returns (uint256 id) {
        if (stop <= start) revert BadPeriod(start, stop);
        id = streams.length;
        streams.push(Stream(msg.sender, worker, total, 0, start, stop));
        token.safeTransferFrom(msg.sender, address(this), total);
        emit Opened(id, msg.sender, worker, total);
    }

    /// Hak pekerja sejak awal aliran, termasuk yang sudah diambil.
    function earned(uint256 id) public view returns (uint256) {
        Stream storage s = streams[id];
        uint256 t = block.timestamp < s.stop ? block.timestamp : s.stop;
        if (t <= s.start) return 0;
        return (s.total * (t - s.start)) / (s.stop - s.start);
    }

    /// Siapa pun boleh memanggil. Uangnya selalu ke pekerja.
    function claim(uint256 id) external {
        Stream storage s = streams[id];
        uint256 amount = earned(id) - s.paid;
        s.paid += amount;
        token.safeTransfer(s.worker, amount);
        emit Claimed(id, amount);
    }

    /// Pemberi dana menghentikan aliran dan mengambil sisanya.
    function cancel(uint256 id) external {
        Stream storage s = streams[id];
        if (msg.sender != s.funder) revert NotFunder(msg.sender);
        uint256 worked = earned(id);
        uint256 refund = s.total - worked;
        s.total = worked;
        if (block.timestamp <= s.start) {
            s.total = 0;
        } else if (block.timestamp < s.stop) {
            s.stop = uint64(block.timestamp);
        }
        token.safeTransfer(s.funder, refund);
        emit Cancelled(id, refund);
    }
}
