// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuardTransient} from "@openzeppelin/contracts/utils/ReentrancyGuardTransient.sol";
import {IPriceFeed, IShop} from "./Interfaces.sol";

/// Members save CLUB together and hold shares. See README.md for the rules.
contract ClubVault is Ownable, Pausable, ReentrancyGuardTransient {
    using SafeERC20 for IERC20;

    uint256 public constant MAX_PRICE_AGE = 1 hours;

    IERC20 public immutable club;
    IShop public immutable shop;
    IPriceFeed public immutable feed;

    uint256 public totalShares;
    mapping(address member => uint256) public sharesOf;
    mapping(address member => mapping(address operator => bool)) public isOperator;

    event Deposited(address indexed member, uint256 assets, uint256 shares);
    event Redeemed(address indexed member, address indexed receiver, uint256 assets, uint256 shares);
    event CashedOut(address indexed member, uint256 hypeAmount, uint256 shares);
    event SharesMoved(address indexed from, address indexed to, uint256 shares);
    event OperatorSet(address indexed member, address indexed operator, bool approved);
    event YieldAdded(uint256 assets);

    error ZeroShares();
    error InsufficientShares(uint256 available, uint256 requested);
    error NotOperator(address caller);
    error StalePrice(uint256 updatedAt);
    error HypeTransferFailed();

    constructor(IERC20 club_, IShop shop_, IPriceFeed feed_) Ownable(msg.sender) {
        club = club_;
        shop = shop_;
        feed = feed_;
    }

    /// The team fills the HYPE reserve here.
    receive() external payable {}

    // ------------------------------------------------------------ members

    function deposit(uint256 assets) external whenNotPaused nonReentrant returns (uint256 shares) {
        if (totalShares == 0) {
            // Kept forever, so one share can never become expensive.
            totalShares = 1e6;
            shares = assets - 1e6;
        } else {
            shares = assets * totalShares / totalAssets();
        }
        if (shares == 0) revert ZeroShares();
        club.safeTransferFrom(msg.sender, address(this), assets);
        sharesOf[msg.sender] += shares;
        totalShares += shares;
        emit Deposited(msg.sender, assets, shares);
    }

    /// Burns shares of `member` and sends the CLUB to `receiver`.
    function redeem(uint256 shares, address receiver, address member) external nonReentrant returns (uint256 assets) {
        // An operator may redeem for a member.
        if (msg.sender != member && !isOperator[member][msg.sender]) revert NotOperator(msg.sender);
        uint256 held = sharesOf[member];
        if (shares > held) revert InsufficientShares(held, shares);
        assets = convertToAssets(shares);
        sharesOf[member] = held - shares;
        totalShares -= shares;
        club.safeTransfer(receiver, assets);
        emit Redeemed(member, receiver, assets, shares);
    }

    /// Sells shares for HYPE from the reserve. The CLUB behind them goes to the team.
    function cashOut(uint256 shares) external whenNotPaused nonReentrant returns (uint256 hypeAmount) {
        uint256 held = sharesOf[msg.sender];
        if (shares > held) revert InsufficientShares(held, shares);
        uint256 assets = convertToAssets(shares);
        (uint256 price, uint256 updatedAt) = feed.latest();
        if (block.timestamp > updatedAt + MAX_PRICE_AGE) revert StalePrice(updatedAt);
        hypeAmount = assets * 1e18 / price;
        sharesOf[msg.sender] = held - shares;
        totalShares -= shares;
        club.safeTransfer(owner(), assets);
        (bool ok,) = msg.sender.call{value: hypeAmount}("");
        if (!ok) revert HypeTransferFailed();
        emit CashedOut(msg.sender, hypeAmount, shares);
    }

    /// Gives shares to someone else. No CLUB or HYPE leaves the vault here.
    function moveShares(address to, uint256 shares) external {
        uint256 held = sharesOf[msg.sender];
        if (shares > held) revert InsufficientShares(held, shares);
        sharesOf[msg.sender] = held - shares;
        sharesOf[to] += shares;
        emit SharesMoved(msg.sender, to, shares);
    }

    /// Lets `operator` redeem for the caller, or takes that right back.
    function setOperator(address operator, bool approved) external {
        isOperator[msg.sender][operator] = approved;
        emit OperatorSet(msg.sender, operator, approved);
    }

    // ------------------------------------------------------------ team

    /// Shared by all current members.
    function addYield(uint256 assets) external onlyOwner {
        club.safeTransferFrom(msg.sender, address(this), assets);
        emit YieldAdded(assets);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    // ------------------------------------------------------------ views

    function totalAssets() public view returns (uint256) {
        return club.balanceOf(address(this));
    }

    /// Rounded down, in favour of the members who stay.
    function convertToAssets(uint256 shares) public view returns (uint256) {
        return totalShares == 0 ? shares : shares * totalAssets() / totalShares;
    }

    /// For the website.
    function valueInHype(address member) external view returns (uint256) {
        (uint256 price,) = feed.latest();
        return convertToAssets(sharesOf[member]) * 1e18 / price;
    }
}
