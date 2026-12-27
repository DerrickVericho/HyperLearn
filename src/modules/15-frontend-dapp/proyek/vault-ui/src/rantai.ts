import { createPublicClient, http, parseAbi } from 'viem';
import { foundry } from 'viem/chains';

export const rantai = foundry; // chain ID 31337
export const TOKEN = '0x5FbDB2315678afecb367f032d93F642f64180aa3';
export const VAULT = '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512';

export const publik = createPublicClient({ chain: rantai, transport: http('http://127.0.0.1:8545'), pollingInterval: 1_000 });

export const tokenAbi = parseAbi([
  'function decimals() view returns (uint8)',
  'function balanceOf(address owner) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 value) returns (bool)',
  'error ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed)',
  'error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)',
]);

export const vaultAbi = parseAbi([
  'function balanceOf(address owner) view returns (uint256)',
  'function previewDeposit(uint256 assets) view returns (uint256)',
  'function previewRedeem(uint256 shares) view returns (uint256)',
  'function depositWithMin(uint256 assets, address receiver, uint256 minShares) returns (uint256)',
  'error TooFewShares(uint256 shares, uint256 minShares)',
  // Error dari token ikut lewat vault, jadi harus dikenal di sini juga.
  'error ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed)',
  'error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)',
]);
