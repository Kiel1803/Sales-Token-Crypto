import { NextResponse } from 'next/server'
import { supabase, checkAuth } from '../../lib/supabase'

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('product')
      .select('id, name, price, originalPrice, description, tagline, image, wallet')
      .eq('id', 1)
      .single()
    if (error) return NextResponse.json({ error: `Supabase error: ${error.message}` }, { status: 500 })
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ error: `Failed to read product: ${e?.message || e}` }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { _password, ...productData } = body

    if (!(await checkAuth(_password))) {
      return NextResponse.json({ error: 'Password salah' }, { status: 401 })
    }

    const cleanData = Object.fromEntries(
      Object.entries(productData).filter(([k]) => !k.startsWith('_'))
    )

    const { error } = await supabase.from('product').update(cleanData).eq('id', 1)
    if (error) return NextResponse.json({ error: `Supabase: ${error.message}` }, { status: 500 })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: `Gagal menyimpan produk: ${e?.message}` }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const { currentPassword, newPassword } = await request.json()

    if (!(await checkAuth(currentPassword))) {
      return NextResponse.json({ error: 'Password lama salah' }, { status: 401 })
    }
    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json({ error: 'Password baru minimal 6 karakter' }, { status: 400 })
    }

    const { error } = await supabase
      .from('product')
      .update({ admin_password: newPassword })
      .eq('id', 1)
    if (error) throw error
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Gagal mengubah password' }, { status: 500 })
  }
}
