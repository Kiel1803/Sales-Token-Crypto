import { NextResponse } from 'next/server'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

const PRODUCT_PATH = join(process.cwd(), 'data', 'product.json')
const ADMIN_PATH = join(process.cwd(), 'data', 'admin.json')

export async function GET() {
  try {
    const data = JSON.parse(readFileSync(PRODUCT_PATH, 'utf-8'))
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: 'Failed to read product' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { _password, ...productData } = body

    // Validate password
    const admin = JSON.parse(readFileSync(ADMIN_PATH, 'utf-8'))
    if (_password !== admin.password) {
      return NextResponse.json({ error: 'Password salah' }, { status: 401 })
    }

    // Strip any underscore-prefixed keys that may have leaked in
    const cleanData = Object.fromEntries(
      Object.entries(productData).filter(([k]) => !k.startsWith('_'))
    )

    writeFileSync(PRODUCT_PATH, JSON.stringify(cleanData, null, 2))
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Gagal menyimpan produk' }, { status: 500 })
  }
}

// Change admin password
export async function PATCH(request: Request) {
  try {
    const { currentPassword, newPassword } = await request.json()
    const admin = JSON.parse(readFileSync(ADMIN_PATH, 'utf-8'))

    if (currentPassword !== admin.password) {
      return NextResponse.json({ error: 'Password lama salah' }, { status: 401 })
    }
    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json({ error: 'Password baru minimal 6 karakter' }, { status: 400 })
    }

    writeFileSync(ADMIN_PATH, JSON.stringify({ password: newPassword }, null, 2))
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Gagal mengubah password' }, { status: 500 })
  }
}
