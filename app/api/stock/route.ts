import { NextResponse } from 'next/server'
import { privateKeyToAccount } from 'viem/accounts'
import { getShiltzBalance } from '../../lib/chain'

/** GET /api/stock — kembalikan stok SHILTZx (live dari blockchain) */
export async function GET() {
  const pk = process.env.SELLER_PRIVATE_KEY as `0x${string}` | undefined
  if (!pk) {
    return NextResponse.json({ stock: null, error: 'SELLER_PRIVATE_KEY belum diset' })
  }
  try {
    const account = privateKeyToAccount(pk)
    const balance = await getShiltzBalance(account.address)
    const stock   = Math.floor(balance) // whole tokens saja
    return NextResponse.json({ stock, balance, address: account.address })
  } catch (e: any) {
    return NextResponse.json({ stock: null, error: e.message }, { status: 500 })
  }
}
