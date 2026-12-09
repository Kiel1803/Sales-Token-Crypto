import { NextResponse } from 'next/server'
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { join } from 'path'
import { readFileSync } from 'fs'

const ADMIN_PATH = join(process.cwd(), 'data', 'admin.json')

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const file = formData.get('image') as File
    const password = formData.get('password') as string

    // Auth check
    const admin = JSON.parse(readFileSync(ADMIN_PATH, 'utf-8'))
    if (password !== admin.password) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Format file tidak didukung. Gunakan JPG, PNG, WebP, atau GIF.' }, { status: 400 })
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ukuran file maksimal 5MB' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    // Validasi magic bytes — MIME type dari client bisa di-spoof
    const h = buffer
    const isJpeg  = h[0] === 0xFF && h[1] === 0xD8 && h[2] === 0xFF
    const isPng   = h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4E && h[3] === 0x47
    const isWebp  = h[0] === 0x52 && h[1] === 0x49 && h[2] === 0x46 && h[3] === 0x46 &&
                    h[8] === 0x57 && h[9] === 0x45 && h[10] === 0x42 && h[11] === 0x50
    const isGif   = h[0] === 0x47 && h[1] === 0x49 && h[2] === 0x46
    if (!isJpeg && !isPng && !isWebp && !isGif) {
      return NextResponse.json({ error: 'Konten file tidak sesuai dengan tipe gambar' }, { status: 400 })
    }

    // Tentukan ekstensi dari magic bytes, bukan dari MIME yang dikirim client
    const ext = isJpeg ? 'jpg' : isPng ? 'png' : isWebp ? 'webp' : 'gif'
    const filename = `product-image.${ext}`

    const imagesDir = join(process.cwd(), 'public', 'images')
    if (!existsSync(imagesDir)) mkdirSync(imagesDir, { recursive: true })

    writeFileSync(join(imagesDir, filename), buffer)

    return NextResponse.json({ url: `/images/${filename}?t=${Date.now()}` })
  } catch {
    return NextResponse.json({ error: 'Upload gagal' }, { status: 500 })
  }
}
