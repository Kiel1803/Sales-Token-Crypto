import { NextResponse } from 'next/server'
import { supabase, checkAuth } from '../../lib/supabase'
import { transferShiltz } from '../../lib/chain'

const WALLET_RE = /^0x[0-9a-fA-F]{40}$/

export async function POST(request: Request) {
  try {
    const { orderId, password } = await request.json()
    if (!(await checkAuth(password))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const pk = process.env.SELLER_PRIVATE_KEY as `0x${string}` | undefined
    if (!pk) {
      return NextResponse.json({ error: 'SELLER_PRIVATE_KEY belum diset di .env.local' }, { status: 500 })
    }

    const { data: order, error: fetchErr } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single()
    if (fetchErr || !order) return NextResponse.json({ error: 'Order tidak ditemukan' }, { status: 404 })

    if (order.status === 'sent') {
      return NextResponse.json({ error: 'Token sudah pernah dikirim' }, { status: 400 })
    }
    if (order.status === 'transferring') {
      return NextResponse.json({ error: 'Transfer sedang diproses, harap tunggu' }, { status: 400 })
    }
    if (order.status === 'pending') {
      return NextResponse.json({ error: 'Order belum dikonfirmasi pembayarannya' }, { status: 400 })
    }

    const walletAddress = order.walletAddress as string
    if (!WALLET_RE.test(walletAddress)) {
      return NextResponse.json({ error: 'Wallet address di order tidak valid' }, { status: 400 })
    }

    const quantity = Number(order.quantity)
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return NextResponse.json({ error: 'Jumlah token tidak valid' }, { status: 400 })
    }

    // Tandai transferring dulu — cegah double-send
    await supabase.from('orders').update({ status: 'transferring', updatedAt: new Date().toISOString() }).eq('id', orderId)

    let result
    try {
      result = await transferShiltz(walletAddress as `0x${string}`, quantity, pk)
    } catch (transferErr: any) {
      // Rollback ke confirmed
      await supabase.from('orders').update({ status: 'confirmed', updatedAt: new Date().toISOString() }).eq('id', orderId)
      return NextResponse.json({ error: `Transfer gagal: ${transferErr.message}` }, { status: 500 })
    }

    if (result.status !== 'success') {
      await supabase.from('orders').update({ status: 'confirmed', updatedAt: new Date().toISOString() }).eq('id', orderId)
      return NextResponse.json({ error: `Transaksi gagal: ${result.txHash}` }, { status: 500 })
    }

    await supabase.from('orders').update({
      status:    'sent',
      txHash:    result.txHash,
      updatedAt: new Date().toISOString(),
    }).eq('id', orderId)

    return NextResponse.json({ ok: true, txHash: result.txHash, explorerLink: result.explorerLink })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Transfer gagal' }, { status: 500 })
  }
}
