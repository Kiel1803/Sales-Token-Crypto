import { NextResponse } from 'next/server'
import { supabase } from '../../lib/supabase'

const BOT_KEY = process.env.BOT_LOG_KEY || ''

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const type  = searchParams.get('type')
  const limit = parseInt(searchParams.get('limit') || '300')

  let query = supabase
    .from('bot_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (type === 'trade') {
    query = query.eq('type', 'trade')
  } else if (type === 'autobuy') {
    query = query.eq('type', 'autobuy')
  }
  // general or null → fetch all

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ logs: data || [] })
}

export async function POST(request: Request) {
  const body = await request.json()
  const botKey = request.headers.get('x-bot-key')

  // Request dari bot (pakai secret key)
  if (BOT_KEY && botKey === BOT_KEY) {
    const { type, message } = body
    if (!message?.trim()) return NextResponse.json({ error: 'Message kosong' }, { status: 400 })
    const validTypes = ['trade', 'autobuy', 'general']
    const logType = validTypes.includes(type) ? type : 'general'
    const { error } = await supabase.from('bot_logs').insert({ type: logType, message: message.trim() })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  // Request dari panel (chat message)
  const { message } = body
  if (!message?.trim()) return NextResponse.json({ error: 'Message kosong' }, { status: 400 })
  const { error } = await supabase.from('bot_logs').insert({ type: 'chat', message: message.trim() })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
