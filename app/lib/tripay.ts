import crypto from 'crypto'

const BASE_URL = process.env.TRIPAY_MODE === 'production'
  ? 'https://tripay.co.id/api'
  : 'https://tripay.co.id/api-sandbox'

function makeSignature(merchantCode: string, merchantRef: string, amount: number, privateKey: string) {
  return crypto.createHmac('sha256', privateKey)
    .update(merchantCode + merchantRef + amount)
    .digest('hex')
}

export interface TripayTransaction {
  channel: string
  label: string
  ref: string
  qrisUrl?: string
  payCode?: string
  expiredAt: number
}

/**
 * Buat satu transaksi Tripay untuk satu channel (misal QRIS2, BRIVA, BCAVA).
 * merchantRef harus unik — gunakan format: orderId-CHANNEL
 */
export async function createTripayTransaction(opts: {
  method: string
  merchantRef: string
  amount: number
  customerName: string
  customerPhone: string
  productName: string
  quantity: number
}): Promise<TripayTransaction> {
  const merchantCode = process.env.TRIPAY_MERCHANT_CODE!
  const apiKey       = process.env.TRIPAY_API_KEY!
  const privateKey   = process.env.TRIPAY_PRIVATE_KEY!

  const sig = makeSignature(merchantCode, opts.merchantRef, opts.amount, privateKey)

  const res = await fetch(`${BASE_URL}/transaction/create`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      method:         opts.method,
      merchant_ref:   opts.merchantRef,
      amount:         Math.round(opts.amount),
      customer_name:  opts.customerName,
      customer_email: 'noreply@store.com',
      customer_phone: opts.customerPhone,
      order_items: [{
        name:     opts.productName,
        price:    Math.round(opts.amount / opts.quantity),
        quantity: opts.quantity,
      }],
      signature: sig,
    }),
  })

  const json = await res.json()
  if (!json.success) throw new Error(json.message || `Tripay error on ${opts.method}`)

  const d = json.data
  const CHANNEL_LABELS: Record<string, string> = {
    QRIS2:     'QRIS',
    QRIS:      'QRIS',
    BRIVA:     'BRI',
    BCAVA:     'BCA',
    MANDIRIVA: 'Mandiri',
    PERMATAVA: 'Permata',
    CIMBVA:    'CIMB',
    SMSVA:     'Sinarmas',
  }

  return {
    channel:   opts.method,
    label:     CHANNEL_LABELS[opts.method] ?? opts.method,
    ref:       d.reference,
    qrisUrl:   d.qr_url ?? undefined,
    payCode:   d.pay_code ?? undefined,
    expiredAt: d.expired_time,
  }
}

/**
 * Verifikasi signature dari Tripay callback.
 * Tripay mengirim header X-Callback-Signature berisi HMAC-SHA256 dari raw request body.
 */
export function verifyCallbackSignature(rawBody: string, incoming: string): boolean {
  const privateKey = process.env.TRIPAY_PRIVATE_KEY!
  const expected   = crypto.createHmac('sha256', privateKey).update(rawBody).digest('hex')
  return expected === incoming
}

/** Cek apakah Tripay sudah dikonfigurasi (env vars tersedia) */
export function isTripayConfigured(): boolean {
  return !!(process.env.TRIPAY_API_KEY && process.env.TRIPAY_PRIVATE_KEY && process.env.TRIPAY_MERCHANT_CODE)
}

/**
 * Channels yang akan dibuat per order.
 * Default: QRIS2
 * Override via env TRIPAY_CHANNELS=QRIS2,BRIVA,BCAVA,MANDIRIVA
 */
export function getTripayChannels(): string[] {
  const raw = process.env.TRIPAY_CHANNELS || 'QRIS2'
  return raw.split(',').map((c) => c.trim()).filter(Boolean)
}
