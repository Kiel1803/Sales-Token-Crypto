import { NextResponse } from 'next/server'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { transferShiltz } from '../../lib/chain'

const ADMIN_PATH  = join(process.cwd(), 'data', 'admin.json')
const ORDERS_PATH = join(process.cwd(), 'data', 'orders.json')
const WALLET_RE   = /^0x[0-9a-fA-F]{40}$/

function checkAuth(password: string) {
  const admin = JSON.parse(readFileSync(ADMIN_PATH, 'utf-8'))
  return password === admin.password
}

/**
 * POST /api/transfer
 * Body: { orderId, password }
 * Kirim SHILTZx dari wallet seller ke wallet buyer.
 */
export async function POST(request: Request) {
  try {
    const { orderId, password } = await request.json()
    if (!checkAuth(password)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const pk = process.env.SELLER_PRIVATE_KEY as `0x${string}` | undefined
    if (!pk) {
      return NextResponse.json({ error: 'SELLER_PRIVATE_KEY belum diset di .env.local' }, { status: 500 })
    }

    // Cari order — baca fresh dari file setiap kali untuk cegah race condition
    let orders = JSON.parse(readFileSync(ORDERS_PATH, 'utf-8'))
    let idx    = orders.findIndex((o: any) => o.id === orderId)
    if (idx === -1) return NextResponse.json({ error: 'Order tidak ditemukan' }, { status: 404 })

    const order = orders[idx]

    // Blokir jika sudah dikirim atau sedang dalam proses (race condition guard)
    if (order.status === 'sent') {
      return NextResponse.json({ error: 'Token sudah pernah dikirim' }, { status: 400 })
    }
    if (order.status === 'transferring') {
      return NextResponse.json({ error: 'Transfer sedang diproses, harap tunggu' }, { status: 400 })
    }
    if (order.status === 'pending') {
      return NextResponse.json({ error: 'Order belum dikonfirmasi pembayarannya' }, { status: 400 })
    }

    // Validasi wallet address format sebelum kirim ke blockchain
    const walletAddress = order.walletAddress as string
    if (!WALLET_RE.test(walletAddress)) {
      return NextResponse.json({ error: 'Wallet address di order tidak valid' }, { status: 400 })
    }

    const quantity = Number(order.quantity)
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return NextResponse.json({ error: 'Jumlah token tidak valid' }, { status: 400 })
    }

    // Tandai sebagai 'transferring' dulu — cegah double-send jika ada request bersamaan
    orders[idx].status    = 'transferring'
    orders[idx].updatedAt = new Date().toISOString()
    writeFileSync(ORDERS_PATH, JSON.stringify(orders, null, 2))

    // Kirim token
    let result
    try {
      result = await transferShiltz(walletAddress as `0x${string}`, quantity, pk)
    } catch (transferErr: any) {
      // Rollback ke 'confirmed' jika transfer gagal
      orders = JSON.parse(readFileSync(ORDERS_PATH, 'utf-8'))
      idx    = orders.findIndex((o: any) => o.id === orderId)
      if (idx !== -1) {
        orders[idx].status    = 'confirmed'
        orders[idx].updatedAt = new Date().toISOString()
        writeFileSync(ORDERS_PATH, JSON.stringify(orders, null, 2))
      }
      return NextResponse.json({ error: `Transfer gagal: ${transferErr.message}` }, { status: 500 })
    }

    if (result.status !== 'success') {
      // Rollback ke 'confirmed'
      orders = JSON.parse(readFileSync(ORDERS_PATH, 'utf-8'))
      idx    = orders.findIndex((o: any) => o.id === orderId)
      if (idx !== -1) {
        orders[idx].status    = 'confirmed'
        orders[idx].updatedAt = new Date().toISOString()
        writeFileSync(ORDERS_PATH, JSON.stringify(orders, null, 2))
      }
      return NextResponse.json({ error: `Transaksi gagal: ${result.txHash}` }, { status: 500 })
    }

    // Update order status ke 'sent'
    orders = JSON.parse(readFileSync(ORDERS_PATH, 'utf-8'))
    idx    = orders.findIndex((o: any) => o.id === orderId)
    orders[idx].status    = 'sent'
    orders[idx].txHash    = result.txHash
    orders[idx].updatedAt = new Date().toISOString()
    writeFileSync(ORDERS_PATH, JSON.stringify(orders, null, 2))

    return NextResponse.json({
      ok: true,
      txHash: result.txHash,
      explorerLink: result.explorerLink,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Transfer gagal' }, { status: 500 })
  }
}
