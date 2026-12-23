'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@supabase/supabase-js'

const PIN = '121807030405'

type LogType = 'trade' | 'autobuy' | 'general' | 'chat'
type Tab = 'trade' | 'autobuy' | 'general'

interface LogEntry {
  id: number
  type: LogType
  message: string
  created_at: string
}

const TAB_LABEL: Record<Tab, string> = {
  trade:   'Log Trade',
  autobuy: 'Log Auto Buy',
  general: 'General',
}

function timeOnly(iso: string) {
  return new Date(iso).toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  }) + ' WIB'
}

function matchesTab(logType: string, tab: Tab) {
  if (tab === 'general') return true
  return logType === tab
}

// ─── Parsers ────────────────────────────────────────────────────────────────

function parseTrade(msg: string) {
  if (!msg.includes('[TRADE]')) return null
  const side   = msg.match(/side=(buy|sell)/)?.[1] as 'buy' | 'sell' | undefined
  const oneusd = msg.match(/oneusd=([\d.]+)/)?.[1]
  const token  = msg.match(/token=([\d,]+)/)?.[1]
  const price  = msg.match(/price=([\d.]+)/)?.[1]
  const isBot  = msg.includes('| bot')
  if (!side) return null
  return { side, oneusd: oneusd || '?', token: token || '?', price: price || '?', isBot }
}

function parsePending(msg: string) {
  if (!msg.includes('[PENDING]')) return null
  if (msg.includes('Detected')) {
    const amount = msg.match(/~([\d.]+) ONEUSD/)?.[1]
    return { kind: 'detected' as const, amount: amount || '?' }
  }
  if (msg.includes('Confirmed')) {
    const amount = msg.match(/~([\d.]+) ONEUSD/)?.[1]
    return { kind: 'confirmed' as const, amount: amount || '?' }
  }
  return null
}

function parseAutobuy(msg: string) {
  const isW1Buy  = msg.includes('Auto-buy W1 KR berhasil')
  const isW2Buy  = msg.includes('Auto-buy W2 KR berhasil')
  const isW1Fail = msg.includes('Auto-buy W1 KR gagal')
  const isW2Fail = msg.includes('Auto-buy W2 KR gagal')
  const isSell   = msg.includes('Auto-sell W1 KR:')
  const isSellFail = msg.includes('Auto-sell W1 KR gagal')

  if (isW1Buy || isW2Buy) {
    const wallet = isW1Buy ? 'W1' : 'W2'
    const hash   = msg.split('berhasil:')[1]?.trim()
    return { kind: 'buy_ok' as const, wallet, hash }
  }
  if (isW1Fail || isW2Fail) {
    const wallet = isW1Fail ? 'W1' : 'W2'
    const reason = msg.split('gagal:')[1]?.trim()
    return { kind: 'buy_fail' as const, wallet, reason }
  }
  if (isSell) {
    const buy   = msg.match(/buy ([\d.]+) ONEUSD/)?.[1]
    const jual  = msg.match(/jual ([\d.]+) SHILTZx/)?.[1]
    return { kind: 'sell_ok' as const, buy, jual }
  }
  if (isSellFail) {
    const reason = msg.split('gagal:')[1]?.trim()
    return { kind: 'sell_fail' as const, reason }
  }
  return null
}

// ─── Card components ─────────────────────────────────────────────────────────

function TradeCard({ log }: { log: LogEntry }) {
  const trade   = parseTrade(log.message)
  const pending = parseTrade(log.message) ? null : parsePending(log.message)

  if (trade) {
    const isBuy = trade.side === 'buy'
    return (
      <div className={`rounded-xl border p-3 ${isBuy ? 'border-green-800/60 bg-green-950/20' : 'border-red-800/60 bg-red-950/20'}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${isBuy ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
              {isBuy ? 'BUY' : 'SELL'}
            </span>
            {trade.isBot && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-900/60 text-yellow-400 border border-yellow-700/50">BOT</span>
            )}
          </div>
          <span className="text-gray-500 text-xs">{timeOnly(log.created_at)}</span>
        </div>
        {isBuy ? (
          <p className="text-sm text-white">
            Beli <span className="text-green-400 font-semibold">{trade.oneusd} ONEUSD</span>
            <span className="text-gray-500 mx-1">→</span>
            <span className="text-cyan-400 font-semibold">{trade.token} SHILTZx</span>
          </p>
        ) : (
          <p className="text-sm text-white">
            Jual <span className="text-cyan-400 font-semibold">{trade.token} SHILTZx</span>
            <span className="text-gray-500 mx-1">→</span>
            <span className="text-green-400 font-semibold">{trade.oneusd} ONEUSD</span>
          </p>
        )}
        <p className="text-xs text-gray-600 mt-1">Price: {trade.price} ONEUSD</p>
      </div>
    )
  }

  const pend = parsePending(log.message)
  if (pend) {
    const isConfirmed = pend.kind === 'confirmed'
    return (
      <div className="rounded-xl border border-orange-800/50 bg-orange-950/20 p-3">
        <div className="flex items-center justify-between mb-1">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${isConfirmed ? 'bg-orange-600 text-white' : 'bg-orange-900 text-orange-300'}`}>
            {isConfirmed ? 'PENDING CONFIRMED' : 'PENDING DETECT'}
          </span>
          <span className="text-gray-500 text-xs">{timeOnly(log.created_at)}</span>
        </div>
        <p className="text-sm text-white mt-1">
          Sell terdeteksi: <span className="text-orange-400 font-semibold">~{pend.amount} ONEUSD</span>
        </p>
      </div>
    )
  }

  return <RawCard log={log} />
}

function AutobuyCard({ log }: { log: LogEntry }) {
  const ab = parseAutobuy(log.message)

  if (ab?.kind === 'buy_ok') {
    return (
      <div className="rounded-xl border border-green-800/60 bg-green-950/20 p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-green-600 text-white">AUTO BUY {ab.wallet} ✓</span>
          <span className="text-gray-500 text-xs">{timeOnly(log.created_at)}</span>
        </div>
        <p className="text-sm text-gray-300 font-mono break-all">{ab.hash}</p>
      </div>
    )
  }

  if (ab?.kind === 'buy_fail') {
    return (
      <div className="rounded-xl border border-red-800/60 bg-red-950/20 p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-600 text-white">AUTO BUY {ab.wallet} GAGAL</span>
          <span className="text-gray-500 text-xs">{timeOnly(log.created_at)}</span>
        </div>
        <p className="text-sm text-red-300">{ab.reason}</p>
      </div>
    )
  }

  if (ab?.kind === 'sell_ok') {
    return (
      <div className="rounded-xl border border-blue-800/60 bg-blue-950/20 p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-600 text-white">AUTO SELL W1 ✓</span>
          <span className="text-gray-500 text-xs">{timeOnly(log.created_at)}</span>
        </div>
        <p className="text-sm text-white">
          Trigger buy <span className="text-blue-400 font-semibold">{ab.buy} ONEUSD</span>
          <span className="text-gray-500 mx-1">→</span>
          jual <span className="text-cyan-400 font-semibold">{ab.jual} SHILTZx</span>
        </p>
      </div>
    )
  }

  if (ab?.kind === 'sell_fail') {
    return (
      <div className="rounded-xl border border-red-800/60 bg-red-950/20 p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-600 text-white">AUTO SELL GAGAL</span>
          <span className="text-gray-500 text-xs">{timeOnly(log.created_at)}</span>
        </div>
        <p className="text-sm text-red-300">{ab.reason}</p>
      </div>
    )
  }

  return <RawCard log={log} />
}

function ChatCard({ log }: { log: LogEntry }) {
  return (
    <div className="rounded-xl border border-yellow-800/50 bg-yellow-950/20 p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-yellow-400">Catatan</span>
        <span className="text-gray-500 text-xs">{timeOnly(log.created_at)}</span>
      </div>
      <p className="text-sm text-yellow-200">{log.message}</p>
    </div>
  )
}

function RawCard({ log }: { log: LogEntry }) {
  const colorMap: Record<string, string> = {
    trade:   'text-cyan-300',
    autobuy: 'text-green-300',
    general: 'text-gray-300',
    chat:    'text-yellow-300',
  }
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/40 p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-600">{log.type}</span>
        <span className="text-gray-600 text-xs">{timeOnly(log.created_at)}</span>
      </div>
      <p className={`text-xs leading-relaxed break-all font-mono ${colorMap[log.type] || 'text-gray-300'}`}>
        {log.message}
      </p>
    </div>
  )
}

function LogCard({ log, tab }: { log: LogEntry; tab: Tab }) {
  if (log.type === 'chat') return <ChatCard log={log} />
  if (log.type === 'trade')   return <TradeCard log={log} />
  if (log.type === 'autobuy') return <AutobuyCard log={log} />
  return <RawCard log={log} />
}

// ─── Main page ───────────────────────────────────────────────────────────────

export default function LogTradePage() {
  const [pin, setPin]           = useState('')
  const [authed, setAuthed]     = useState(false)
  const [pinError, setPinError] = useState('')
  const [tab, setTab]           = useState<Tab>('trade')
  const [logs, setLogs]         = useState<LogEntry[]>([])
  const [loading, setLoading]   = useState(false)
  const [chat, setChat]         = useState('')
  const [sending, setSending]   = useState(false)
  const [autoScroll, setAutoScroll] = useState(true)
  const [connected, setConnected]   = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const tabRef    = useRef<Tab>(tab)
  tabRef.current  = tab

  useEffect(() => {
    if (sessionStorage.getItem('logtrade_auth') === '1') setAuthed(true)
  }, [])

  function handlePin(e: React.FormEvent) {
    e.preventDefault()
    if (pin === PIN) { sessionStorage.setItem('logtrade_auth', '1'); setAuthed(true) }
    else { setPinError('PIN salah'); setPin('') }
  }

  async function fetchLogs(currentTab: Tab) {
    const qs  = currentTab === 'general' ? '' : `?type=${currentTab}`
    const res  = await fetch(`/api/logs${qs}`)
    const data = await res.json()
    if (data.logs) setLogs(data.logs)
  }

  useEffect(() => {
    if (!authed) return
    setLoading(true)
    fetchLogs(tab).finally(() => setLoading(false))

    const url     = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!url || !anonKey) return
    const sb = createClient(url, anonKey)

    const channel = sb
      .channel('bot_logs_realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bot_logs' }, (payload) => {
        const newLog = payload.new as LogEntry
        if (matchesTab(newLog.type, tabRef.current)) {
          setLogs(prev => [newLog, ...prev])
        }
      })
      .subscribe((status) => setConnected(status === 'SUBSCRIBED'))

    return () => { sb.removeChannel(channel); setConnected(false) }
  }, [authed, tab])

  useEffect(() => {
    if (autoScroll && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [logs, autoScroll])

  async function sendChat(e: React.FormEvent) {
    e.preventDefault()
    if (!chat.trim()) return
    setSending(true)
    await fetch('/api/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: chat }),
    })
    setChat('')
    setSending(false)
  }

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <form onSubmit={handlePin} className="bg-gray-900 border border-gray-700 rounded-2xl p-8 w-80 flex flex-col gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-white mb-1">Log Trade</div>
            <div className="text-gray-400 text-sm">Masukkan PIN untuk akses</div>
          </div>
          <input
            type="password"
            value={pin}
            onChange={e => { setPin(e.target.value); setPinError('') }}
            placeholder="PIN"
            className="bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white text-center text-xl tracking-widest focus:outline-none focus:border-cyan-500"
            autoFocus
          />
          {pinError && <p className="text-red-400 text-sm text-center">{pinError}</p>}
          <button type="submit" className="bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-lg py-3 transition-colors">
            Masuk
          </button>
        </form>
      </div>
    )
  }

  const reversedLogs = [...logs].reverse()

  return (
    <div className="min-h-screen bg-gray-950 text-white flex">
      {/* Sidebar */}
      <aside className="w-52 bg-gray-900 border-r border-gray-800 flex flex-col shrink-0">
        <div className="p-4 border-b border-gray-800">
          <div className="text-cyan-400 font-bold text-lg">Log Trade</div>
          <div className="text-gray-500 text-xs mt-0.5">bot-kr monitor</div>
        </div>
        <nav className="flex-1 p-2 flex flex-col gap-1 mt-2">
          {(['trade', 'autobuy', 'general'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                tab === t
                  ? 'bg-cyan-900/50 text-cyan-300 border border-cyan-700/50'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`}
            >
              {TAB_LABEL[t]}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-gray-800">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className={`w-2 h-2 rounded-full inline-block ${connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            {connected ? 'Live' : 'Connecting...'}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="border-b border-gray-800 px-5 py-3 flex items-center justify-between bg-gray-900/50 shrink-0">
          <div className="text-sm font-semibold text-white">{TAB_LABEL[tab]}</div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer select-none">
              <input type="checkbox" checked={autoScroll} onChange={e => setAutoScroll(e.target.checked)} className="accent-cyan-500" />
              Auto scroll
            </label>
            <span className="text-xs text-gray-500">{logs.length} entri</span>
          </div>
        </div>

        {/* Log list */}
        <div
          className="flex-1 overflow-y-auto p-4 flex flex-col gap-2"
          style={{ maxHeight: tab === 'general' ? 'calc(100vh - 160px)' : 'calc(100vh - 100px)' }}
        >
          {loading && logs.length === 0 && (
            <div className="text-gray-500 text-sm text-center mt-10">Memuat log...</div>
          )}
          {!loading && logs.length === 0 && (
            <div className="text-gray-600 text-sm text-center mt-10">Belum ada log.</div>
          )}
          {reversedLogs.map(log => (
            <LogCard key={log.id} log={log} tab={tab} />
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Chat input (General only) */}
        {tab === 'general' && (
          <form onSubmit={sendChat} className="border-t border-gray-800 p-3 flex gap-2 bg-gray-900/50 shrink-0">
            <input
              type="text"
              value={chat}
              onChange={e => setChat(e.target.value)}
              placeholder="Ketik catatan..."
              className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={sending || !chat.trim()}
              className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white text-sm font-semibold px-4 rounded-lg transition-colors"
            >
              {sending ? '...' : 'Kirim'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
