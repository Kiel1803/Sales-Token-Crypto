import { NextResponse } from 'next/server'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { verifyCallbackSignature } from '../../../lib/tripay'

const ORDERS_PATH = join(process.cwd(), 'data', 'orders.json')

/**
 * POST /api/tripay/callback
 * Tripay mengirim notifikasi ke sini setiap kali status transaksi berubah.
 * Harus return { success: true } agar Tripay tidak retry.
 */
export async function POST(request: Request) {
  try {
    const rawBody  = await request.text()
    const incoming = request.headers.get('x-callback-signature') || ''

    // Verifikasi signature — tolak jika tidak valid
    if (!verifyCallbackSignature(rawBody, incoming)) {
      console.error('[Tripay Callback] Invalid signature')
      return NextResponse.json({ success: false, message: 'Invalid signature' }, { status: 400 })
    }

    const payload = JSON.parse(rawBody)
    const { merchant_ref, status } = payload

    if (!merchant_ref) {
      return NextResponse.json({ success: false, message: 'Missing merchant_ref' }, { status: 400 })
    }

    // merchant_ref format: "ORDERID-CHANNEL" (misal "ABC123-QRIS2") atau cukup "ORDERID"
    const orderId = merchant_ref.includes('-') ? merchant_ref.split('-')[0] : merchant_ref

    const orders = JSON.parse(readFileSync(ORDERS_PATH, 'utf-8'))
    const idx    = orders.findIndex((o: any) => o.id === orderId)

    if (idx === -1) {
      // Order tidak ditemukan — tetap return success agar Tripay tidak retry
      console.warn(`[Tripay Callback] Order ${orderId} not found`)
      return NextResponse.json({ success: true })
    }

    const order = orders[idx]

    if (status === 'PAID') {
      // Hanya update jika masih pending — cegah overwrite status yang sudah lebih jauh
      if (order.status === 'pending') {
        orders[idx].status    = 'confirmed'
        orders[idx].updatedAt = new Date().toISOString()
        orders[idx].paidAt    = new Date().toISOString()
        writeFileSync(ORDERS_PATH, JSON.stringify(orders, null, 2))
        console.log(`[Tripay Callback] Order ${orderId} confirmed (PAID)`)
      }
    } else if (status === 'EXPIRED' || status === 'FAILED') {
      if (order.status === 'pending') {
        orders[idx].status    = 'expired'
        orders[idx].updatedAt = new Date().toISOString()
        writeFileSync(ORDERS_PATH, JSON.stringify(orders, null, 2))
        console.log(`[Tripay Callback] Order ${orderId} ${status.toLowerCase()}`)
      }
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('[Tripay Callback] Error:', err.message)
    return NextResponse.json({ success: false, message: err.message }, { status: 500 })
  }
}
