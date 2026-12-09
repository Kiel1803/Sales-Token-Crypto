import { NextResponse } from 'next/server'
import { readFileSync } from 'fs'
import { join } from 'path'

const ADMIN_PATH = join(process.cwd(), 'data', 'admin.json')

// In-memory rate limiter — resets on server restart
// Key: IP address, Value: { count, firstAttempt }
const failMap = new Map<string, { count: number; firstAttempt: number }>()
const MAX_ATTEMPTS  = 10          // max gagal dalam window
const WINDOW_MS     = 15 * 60000  // 15 menit
const LOCKOUT_MS    = 15 * 60000  // lockout 15 menit setelah exceed

/** Cek password saja — tidak mengubah data apapun */
export async function POST(request: Request) {
  try {
    // Rate limiting per IP
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
              || request.headers.get('x-real-ip')
              || 'unknown'

    const now    = Date.now()
    const record = failMap.get(ip)

    if (record) {
      // Reset jika window sudah lewat
      if (now - record.firstAttempt > WINDOW_MS) {
        failMap.delete(ip)
      } else if (record.count >= MAX_ATTEMPTS) {
        const remaining = Math.ceil((record.firstAttempt + LOCKOUT_MS - now) / 60000)
        return NextResponse.json(
          { error: `Terlalu banyak percobaan. Coba lagi dalam ${remaining} menit.` },
          { status: 429 }
        )
      }
    }

    const { password } = await request.json()
    const admin = JSON.parse(readFileSync(ADMIN_PATH, 'utf-8'))

    if (password !== admin.password) {
      // Catat gagal
      const r = failMap.get(ip) || { count: 0, firstAttempt: now }
      failMap.set(ip, { count: r.count + 1, firstAttempt: r.firstAttempt })
      return NextResponse.json({ error: 'Password salah' }, { status: 401 })
    }

    // Sukses — hapus record
    failMap.delete(ip)
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
