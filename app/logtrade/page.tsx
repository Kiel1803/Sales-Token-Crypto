'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@supabase/supabase-js'

const PIN = '121807030405'
const EXPLORER = 'https://explorer.onechain.nexus/612055/tx/'

const supabaseClient = typeof window !== 'undefined'
  && process.env.NEXT_PUBLIC_SUPABASE_URL
  && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  : null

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

function fullTime(iso: string) {
  return new Date(iso).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  }).replace(/\./g, ':') + ' WIB'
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
  const wallet = msg.match(/wallet=([^\s|]+)/)?.[1]
  const tx     = msg.match(/tx=(0x[0-9a-fA-F]+)/)?.[1]
  const isBot  = msg.includes('| bot')
  if (!side) return null
  return { side, oneusd: oneusd || '?', token: token || '?', price: price || '?', wallet: wallet || '?', tx: tx || '', isBot }
}

function parseAutobuy(msg: string) {
  // New format
  if (msg.includes('AUTO BUY W1 KR |') && !msg.includes('GAGAL')) {
    const oneusd = msg.match(/ONEUSD: ([\d.]+)/)?.[1]
    const pct    = msg.match(/\(([\d.]+%[^)]+)\)/)?.[1]
    const status = msg.match(/Status: (\w+)/)?.[1]
    const tx     = msg.match(/TX: (0x[0-9a-fA-F]+)/)?.[1]
    return { kind: 'buy_ok' as const, wallet: 'W1', oneusd, pct, status, tx }
  }
  if (msg.includes('AUTO BUY W2 KR |') && !msg.includes('GAGAL')) {
    const oneusd = msg.match(/ONEUSD: ([\d.]+)/)?.[1]
    const pct    = msg.match(/\(([\d.]+%[^)]+)\)/)?.[1]
    const status = msg.match(/Status: (\w+)/)?.[1]
    const tx     = msg.match(/TX: (0x[0-9a-fA-F]+)/)?.[1]
    return { kind: 'buy_ok' as const, wallet: 'W2', oneusd, pct, status, tx }
  }
  if (msg.includes('AUTO BUY W1 KR GAGAL')) {
    const detail = msg.split('GAGAL |')[1]?.trim()
    return { kind: 'buy_fail' as const, wallet: 'W1', detail }
  }
  if (msg.includes('AUTO BUY W2 KR GAGAL')) {
    const detail = msg.split('GAGAL |')[1]?.trim()
    return { kind: 'buy_fail' as const, wallet: 'W2', detail }
  }
  if (msg.includes('AUTO SELL W1 KR |') && !msg.includes('GAGAL')) {
    const buy  = msg.match(/Trigger buy: ([\d.]+) ONEUSD/)?.[1]
    const jual = msg.match(/Jual: ([\d.]+) SHILTZx/)?.[1]
    return { kind: 'sell_ok' as const, wallet: 'W1', buy, jual }
  }
  if (msg.includes('AUTO SELL W1 KR GAGAL')) {
    const detail = msg.split('GAGAL |')[1]?.trim()
    return { kind: 'sell_fail' as const, wallet: 'W1', detail }
  }
  return null
}

// ─── Cards ───────────────────────────────────────────────────────────────────

function TradeCard({ log }: { log: LogEntry }) {
  const trade = parseTrade(log.message)
  if (!trade) return null

  const isBuy = trade.side === 'buy'

  return (
    <div className={`rounded-2xl border p-4 ${isBuy ? 'border-green-700/60 bg-green-950/25' : 'border-red-700/60 bg-red-950/25'}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <span className={`font-bold text-sm flex items-center gap-1.5 ${isBuy ? 'text-green-400' : 'text-red-400'}`}>
          <span>{isBuy ? '🟢' : '🔴'}</span>
          {isBuy ? 'BUY' : 'SELL'} SHILTZx
        </span>
        {trade.isBot && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-900/50 text-yellow-400 border border-yellow-700/50">BOT</span>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col gap-1.5 text-sm">
        <div className="flex items-center gap-2">
          <span>💰</span>
          <span className="text-gray-400">ONEUSD:</span>
          <span className="text-white font-semibold">{trade.oneusd}</span>
        </div>
        <div className="flex items-center gap-2">
          <span>🪙</span>
          <span className="text-gray-400">Token:</span>
          <span className="text-white font-semibold">{trade.token}</span>
        </div>
        <div className="flex items-center gap-2">
          <span>📈</span>
          <span className="text-gray-400">Price:</span>
          <span className="text-white">{trade.price} ONEUSD</span>
        </div>
        <div className="flex items-center gap-2">
          <span>👛</span>
          <span className="text-gray-400">Wallet:</span>
          <code className={`text-xs ${isBuy ? 'text-green-400' : 'text-red-400'}`}>{trade.wallet}</code>
        </div>
        <div className="flex items-center gap-2">
          <span>🕐</span>
          <span className="text-gray-300 text-xs">{fullTime(log.created_at)}</span>
        </div>
        {trade.tx && (
          <div className="flex items-center gap-2 mt-1">
            <span>🔗</span>
            <a
              href={`${EXPLORER}${trade.tx}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`text-sm font-semibold underline underline-offset-2 ${isBuy ? 'text-green-400 hover:text-green-300' : 'text-red-400 hover:text-red-300'}`}
            >
              Lihat TX
            </a>
          </div>
        )}
      </div>
    </div>
  )
}

function AutobuyCard({ log }: { log: LogEntry }) {
  const ab = parseAutobuy(log.message)
  if (!ab) return <RawCard log={log} />

  if (ab.kind === 'buy_ok') return (
    <div className="rounded-2xl border border-green-700/60 bg-green-950/25 p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-green-400 font-bold text-sm">🤖 AUTO BUY {ab.wallet} ✓</span>
        <span className="text-gray-500 text-xs">{timeOnly(log.created_at)}</span>
      </div>
      <div className="flex flex-col gap-1.5 text-sm">
        {ab.oneusd && (
          <div className="flex items-center gap-2">
            <span>💰</span>
            <span className="text-gray-400">ONEUSD:</span>
            <span className="text-white font-semibold">{ab.oneusd}</span>
            {ab.pct && <span className="text-gray-500 text-xs">({ab.pct})</span>}
          </div>
        )}
        {ab.status && (
          <div className="flex items-center gap-2">
            <span>✅</span>
            <span className="text-gray-400">Status:</span>
            <span className="text-green-400 font-semibold">{ab.status}</span>
          </div>
        )}
        {ab.tx && (
          <div className="flex items-center gap-2 mt-1">
            <span>🔗</span>
            <a href={`${EXPLORER}${ab.tx}`} target="_blank" rel="noopener noreferrer"
              className="text-green-400 hover:text-green-300 text-sm font-semibold underline underline-offset-2">
              Lihat TX
            </a>
          </div>
        )}
      </div>
    </div>
  )

  if (ab.kind === 'buy_fail') return (
    <div className="rounded-2xl border border-red-700/60 bg-red-950/25 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-red-400 font-bold text-sm">🤖 AUTO BUY {ab.wallet} GAGAL</span>
        <span className="text-gray-500 text-xs">{timeOnly(log.created_at)}</span>
      </div>
      <p className="text-xs text-red-300">{ab.detail}</p>
    </div>
  )

  if (ab.kind === 'sell_ok') return (
    <div className="rounded-2xl border border-blue-700/60 bg-blue-950/25 p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-blue-400 font-bold text-sm">🤖 AUTO SELL {ab.wallet} ✓</span>
        <span className="text-gray-500 text-xs">{timeOnly(log.created_at)}</span>
      </div>
      <div className="flex flex-col gap-1.5 text-sm">
        <div className="flex items-center gap-2">
          <span>🔴</span>
          <span className="text-gray-400">Trigger buy:</span>
          <span className="text-blue-400 font-semibold">{ab.buy} ONEUSD</span>
        </div>
        <div className="flex items-center gap-2">
          <span>🪙</span>
          <span className="text-gray-400">Jual:</span>
          <span className="text-cyan-400 font-semibold">{ab.jual} SHILTZx</span>
        </div>
      </div>
    </div>
  )

  if (ab.kind === 'sell_fail') return (
    <div className="rounded-2xl border border-red-700/60 bg-red-950/25 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-red-400 font-bold text-sm">🤖 AUTO SELL GAGAL</span>
        <span className="text-gray-500 text-xs">{timeOnly(log.created_at)}</span>
      </div>
      <p className="text-xs text-red-300">{ab.detail}</p>
    </div>
  )

  return <RawCard log={log} />
}

function ChatCard({ log }: { log: LogEntry }) {
  return (
    <div className="rounded-2xl border border-yellow-800/50 bg-yellow-950/20 p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-yellow-400">💬 Catatan</span>
        <span className="text-gray-500 text-xs">{timeOnly(log.created_at)}</span>
      </div>
      <p className="text-sm text-yellow-200">{log.message}</p>
    </div>
  )
}

function RawCard({ log }: { log: LogEntry }) {
  return (
    <div className="rounded-2xl border border-gray-800 bg-gray-900/40 p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-600 uppercase">{log.type}</span>
        <span className="text-gray-600 text-xs">{timeOnly(log.created_at)}</span>
      </div>
      <p className="text-xs leading-relaxed break-all font-mono text-gray-400">{log.message}</p>
    </div>
  )
}

function LogCard({ log, tab }: { log: LogEntry; tab: Tab }) {
  if (log.type === 'chat')    return <ChatCard log={log} />
  if (log.type === 'trade')   return <TradeCard log={log} />
  if (log.type === 'autobuy') return <AutobuyCard log={log} />
  return <RawCard log={log} />
}

// ─── Main ────────────────────────────────────────────────────────────────────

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

    if (!supabaseClient) return
    const sb = supabaseClient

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

  // For trade tab, only show parseable [TRADE] entries
  const displayLogs = tab === 'trade'
    ? [...logs].reverse().filter(l => parseTrade(l.message))
    : [...logs].reverse()

  return (
    <div className="h-screen overflow-hidden bg-gray-950 text-white flex flex-col md:flex-row">
      {/* Sidebar — desktop only */}
      <aside className="hidden md:flex w-52 bg-gray-900 border-r border-gray-800 flex-col shrink-0 h-full">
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
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Header */}
        <div className="border-b border-gray-800 px-4 py-3 flex items-center justify-between bg-gray-900/50 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-white">{TAB_LABEL[tab]}</span>
            <span className={`w-2 h-2 rounded-full inline-block md:hidden ${connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
          </div>
          <div className="flex items-center gap-3">
            <label className="hidden sm:flex items-center gap-2 text-xs text-gray-400 cursor-pointer select-none">
              <input type="checkbox" checked={autoScroll} onChange={e => setAutoScroll(e.target.checked)} className="accent-cyan-500" />
              Auto scroll
            </label>
            <span className="text-xs text-gray-500">{displayLogs.length} entri</span>
          </div>
        </div>

        {/* Log list */}
        <div className="flex-1 overflow-y-auto p-3 md:p-4 flex flex-col gap-3 pb-20 md:pb-4 min-h-0">
          {loading && displayLogs.length === 0 && (
            <div className="text-gray-500 text-sm text-center mt-10">Memuat log...</div>
          )}
          {!loading && displayLogs.length === 0 && (
            <div className="text-gray-600 text-sm text-center mt-10">Belum ada log.</div>
          )}
          {displayLogs.map(log => (
            <LogCard key={log.id} log={log} tab={tab} />
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Chat input (General only) */}
        {tab === 'general' && (
          <form onSubmit={sendChat} className="border-t border-gray-800 p-3 flex gap-2 bg-gray-900/50 shrink-0 fixed md:static bottom-14 md:bottom-auto left-0 right-0 z-10">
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

      {/* Bottom nav — mobile only */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 flex z-20">
        {(['trade', 'autobuy', 'general'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-3 text-xs font-medium transition-colors ${
              tab === t ? 'text-cyan-400 border-t-2 border-cyan-500' : 'text-gray-500'
            }`}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </nav>
    </div>
  )
}
