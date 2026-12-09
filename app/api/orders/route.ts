import { NextResponse } from 'next/server'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { createTripayTransaction, getTripayChannels, isTripayConfigured } from '../../lib/tripay'

const ORDERS_PATH   = join(process.cwd(), 'data', 'orders.json')
const ADMIN_PATH    = join(process.cwd(), 'data', 'admin.json')
const PRODUCT_PATH  = join(process.cwd(), 'data', 'product.json')

const VALID_STATUSES = ['pending', 'confirmed', 'sent', 'expired'] as const
const WALLET_RE      = /^0x[0-9a-fA-F]{40}$/

function readOrders() {
  try { return JSON.parse(readFileSync(ORDERS_PATH, 'utf-8')) } catch { return [] }
}
function saveOrders(orders: any[]) {
  writeFileSync(ORDERS_PATH, JSON.stringify(orders, null, 2))
}
function checkAuth(password: string) {
  const admin = JSON.parse(readFileSync(ADMIN_PATH, 'utf-8'))
  return password === admin.password
}

/** GET — daftar semua order (butuh password) */
export async function GET(request: Request) {
  const pw = request.headers.get('x-admin-password') || ''
  if (!checkAuth(pw)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(readOrders())
}

/** POST — buat order baru (dari checkout, tanpa auth) */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, phone, walletAddress, quantity } = body

    // Validasi field wajib dan panjang string
    if (!name || !phone || !walletAddress || !quantity) {
      return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
    }
    if (typeof name !== 'string' || name.trim().length === 0 || name.length > 100) {
      return NextResponse.json({ error: 'Nama tidak valid' }, { status: 400 })
    }
    if (typeof phone !== 'string' || phone.trim().length === 0 || phone.length > 30) {
      return NextResponse.json({ error: 'Nomor telepon tidak valid' }, { status: 400 })
    }

    // Validasi format wallet address (harus tepat 42 karakter hex)
    if (typeof walletAddress !== 'string' || !WALLET_RE.test(walletAddress)) {
      return NextResponse.json({ error: 'Wallet address tidak valid (harus format 0x + 40 hex)' }, { status: 400 })
    }

    const qty = Number(quantity)
    if (!Number.isInteger(qty) || qty < 1 || qty > 9999) {
      return NextResponse.json({ error: 'Jumlah tidak valid' }, { status: 400 })
    }

    // Hitung total di server — jangan percaya nilai dari frontend
    const product = JSON.parse(readFileSync(PRODUCT_PATH, 'utf-8'))
    const serverTotal = Number(product.price) * qty

    const orderId     = Math.random().toString(36).substring(2, 8).toUpperCase()
    const productName = (product.name || 'SHILTZ').slice(0, 100)

    // Buat transaksi Tripay untuk setiap channel yang dikonfigurasi
    let tripayTransactions: any[] = []
    if (isTripayConfigured()) {
      const channels = getTripayChannels()
      const results = await Promise.allSettled(
        channels.map((ch) =>
          createTripayTransaction({
            method:        ch,
            merchantRef:   `${orderId}-${ch}`,
            amount:        serverTotal,
            customerName:  name.trim().slice(0, 100),
            customerPhone: phone.trim().slice(0, 30),
            productName,
            quantity:      qty,
          })
        )
      )
      tripayTransactions = results
        .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
        .map((r) => r.value)

      // Jika semua channel gagal, kembalikan error
      if (tripayTransactions.length === 0) {
        const firstErr = results.find((r) => r.status === 'rejected') as PromiseRejectedResult
        return NextResponse.json(
          { error: `Gagal membuat transaksi pembayaran: ${firstErr?.reason?.message || 'Tripay error'}` },
          { status: 500 }
        )
      }
    }

    const orders = readOrders()
    const order = {
      id: orderId,
      name: name.trim().slice(0, 100),
      phone: phone.trim().slice(0, 30),
      walletAddress,
      quantity: qty,
      total: serverTotal,
      productName,
      status: 'pending',
      txHash: null,
      tripayTransactions,              // array of { channel, label, ref, qrisUrl?, payCode?, expiredAt }
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    orders.unshift(order)
    saveOrders(orders)

    // Return payment data ke frontend
    return NextResponse.json({
      id: order.id,
      total: serverTotal,
      tripayTransactions,
    })
  } catch {
    return NextResponse.json({ error: 'Gagal membuat order' }, { status: 500 })
  }
}

/** PATCH — update status order (admin only) */
export async function PATCH(request: Request) {
  try {
    const { id, status, txHash, password } = await request.json()
    if (!checkAuth(password)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Validasi status hanya boleh nilai yang diizinkan
    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Status tidak valid' }, { status: 400 })
    }

    const orders = readOrders()
    const idx = orders.findIndex((o: any) => o.id === id)
    if (idx === -1) return NextResponse.json({ error: 'Order tidak ditemukan' }, { status: 404 })

    orders[idx].status    = status
    orders[idx].updatedAt = new Date().toISOString()
    if (txHash && typeof txHash === 'string') orders[idx].txHash = txHash.slice(0, 100)

    saveOrders(orders)
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Gagal update order' }, { status: 500 })
  }
}
