import {
  createPublicClient,
  createWalletClient,
  http,
  parseUnits,
  parseGwei,
} from 'viem'
import { privateKeyToAccount } from 'viem/accounts'

// ─── OneChain config (sama seperti bot-kr) ───────────────────────────────────
export const ONECHAIN = {
  id: 612055,
  name: 'OneChain',
  nativeCurrency: { name: 'CROSS', symbol: 'CROSS', decimals: 18 },
  rpcUrls: { default: { http: ['https://mainnet.crosstoken.io:22001/'] } },
} as const

export const SHILTZX  = '0x4dc25a8ef0d3c58ed0a7fc21f470e9a2d02a1de0' as `0x${string}`
export const DECIMALS  = 18

export const ERC20_ABI = [
  {
    name: 'balanceOf',
    type: 'function' as const,
    stateMutability: 'view' as const,
    inputs:  [{ name: 'account', type: 'address' as const }],
    outputs: [{ type: 'uint256' as const }],
  },
  {
    name: 'transfer',
    type: 'function' as const,
    stateMutability: 'nonpayable' as const,
    inputs:  [{ name: 'to', type: 'address' as const }, { name: 'amount', type: 'uint256' as const }],
    outputs: [{ type: 'bool' as const }],
  },
]

export function getPublicClient() {
  return createPublicClient({ chain: ONECHAIN, transport: http() })
}

/** Baca SHILTZx balance dari wallet, kembalikan dalam unit token (floor ke 1 desimal) */
export async function getShiltzBalance(sellerAddress: `0x${string}`): Promise<number> {
  const client = getPublicClient()
  const raw = await client.readContract({
    address: SHILTZX,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [sellerAddress],
  }) as bigint
  return Math.floor(Number(raw) / 1e17) / 10
}

/**
 * Transfer SHILTZx dari seller wallet ke buyer address.
 * Ini adalah ERC20 transfer biasa — bukan swap.
 * @param toAddress  wallet address buyer
 * @param amount     jumlah token (dalam unit, bukan wei)
 * @param privateKey private key seller (dari env)
 */
export async function transferShiltz(
  toAddress: `0x${string}`,
  amount: number,
  privateKey: `0x${string}`,
) {
  const account      = privateKeyToAccount(privateKey)
  const publicClient = getPublicClient()
  const walletClient = createWalletClient({ chain: ONECHAIN, transport: http(), account })

  const amountWei = parseUnits(amount.toFixed(1), DECIMALS)

  const txHash = await walletClient.writeContract({
    address: SHILTZX,
    abi: ERC20_ABI,
    functionName: 'transfer',
    args: [toAddress, amountWei],
    gas: 100000n,
    gasPrice: parseGwei('9'),
  })

  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash })

  return {
    txHash,
    status: receipt.status,
    explorerLink: `https://explorer.onechain.nexus/612055/tx/${txHash}`,
  }
}
