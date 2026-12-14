import { NextResponse } from 'next/server'
import { supabase } from '../../lib/supabase'

const failMap = new Map<string, { count: number; firstAttempt: number }>()
const MAX_ATTEMPTS = 10
const WINDOW_MS    = 15 * 60000
const LOCKOUT_MS   = 15 * 60000

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
              || request.headers.get('x-real-ip')
              || 'unknown'

    const now    = Date.now()
    const record = failMap.get(ip)

    if (record) {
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

    const { data, error: sbError } = await supabase
      .from('product')
      .select('admin_password')
      .eq('id', 1)
      .single()

    if (sbError || !data) {
      return NextResponse.json({ error: `DB error: ${sbError?.message || 'no data'}` }, { status: 500 })
    }

    if (password !== data.admin_password) {
      const r = failMap.get(ip) || { count: 0, firstAttempt: now }
      failMap.set(ip, { count: r.count + 1, firstAttempt: r.firstAttempt })
      return NextResponse.json({ error: 'Password salah' }, { status: 401 })
    }

    failMap.delete(ip)
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
