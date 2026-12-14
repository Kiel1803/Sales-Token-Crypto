import { NextResponse } from 'next/server'
import { supabase, checkAuth } from '../../lib/supabase'
import { createTripayTransaction, getTripayChannels, isTripayConfigured } from '../../lib/tripay'

const VALID_STATUSES = ['pending', 'confirmed', 'sent', 'expired'] as const
const WALLET_RE      = /^0x[0-9a-fA-F]{40}$/

export async function GET(request: Request) {
  const pw = request.headers.get('x-admin-password') || ''
  if (!(await checkAuth(pw))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('createdAt', { ascending: false })
  if (error) return NextResponse.json({ error: 'Gagal membaca orders' }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, phone, walletAddress, quantity } = body

    if (!name || !phone || !walletAddress || !quantity) {
      return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
    }
    if (typeof name !== 'string' || name.trim().length === 0 || name.length > 100) {
      return NextResponse.json({ error: 'Nama tidak valid' }, { status: 400 })
    }
    if (typeof phone !== 'string' || phone.trim().length === 0 || phone.length > 30) {
      return NextResponse.json({ error: 'Nomor telepon tidak valid' }, { status: 400 })
    }
    if (typeof walletAddress !== 'string' || !WALLET_RE.test(walletAddress)) {
      return NextResponse.json({ error: 'Wallet address tidak valid (harus format 0x + 40 hex)' }, { status: 400 })
    }

    const qty = Number(quantity)
    if (!Number.isInteger(qty) || qty < 1 || qty > 9999) {
      return NextResponse.json({ error: 'Jumlah tidak valid' }, { status: 400 })
    }

    const { data: product } = await supabase.from('product').select('price, name').eq('id', 1).single()
    if (!product) return NextResponse.json({ error: 'Produk tidak ditemukan' }, { status: 500 })

    const serverTotal = Number(product.price) * qty
    const orderId     = Math.random().toString(36).substring(2, 8).toUpperCase()
    const productName = (product.name || 'SHILTZ').slice(0, 100)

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

      if (tripayTransactions.length === 0) {
        const firstErr = results.find((r) => r.status === 'rejected') as PromiseRejectedResult
        return NextResponse.json(
          { error: `Gagal membuat transaksi pembayaran: ${firstErr?.reason?.message || 'Tripay error'}` },
          { status: 500 }
        )
      }
    }

    const now   = new Date().toISOString()
    const order = {
      id:                 orderId,
      name:               name.trim().slice(0, 100),
      phone:              phone.trim().slice(0, 30),
      walletAddress,
      quantity:           qty,
      total:              serverTotal,
      productName,
      status:             'pending',
      txHash:             null,
      tripayTransactions,
      createdAt:          now,
      updatedAt:          now,
    }

    const { error } = await supabase.from('orders').insert(order)
    if (error) throw error

    return NextResponse.json({ id: orderId, total: serverTotal, tripayTransactions })
  } catch {
    return NextResponse.json({ error: 'Gagal membuat order' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, status, txHash, password } = await request.json()
    if (!(await checkAuth(password))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Status tidak valid' }, { status: 400 })
    }

    const update: any = { status, updatedAt: new Date().toISOString() }
    if (txHash && typeof txHash === 'string') update.txHash = txHash.slice(0, 100)

    const { error } = await supabase.from('orders').update(update).eq('id', id)
    if (error) return NextResponse.json({ error: 'Order tidak ditemukan' }, { status: 404 })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Gagal update order' }, { status: 500 })
  }
}
