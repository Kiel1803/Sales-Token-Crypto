'use client'

import { useState, useEffect, useRef } from 'react'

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

const TYPE_COLOR: Record<string, string> = {
  trade:   'text-cyan-400',
  autobuy: 'text-green-400',
  general: 'text-gray-300',
  chat:    'text-yellow-300',
}

const TYPE_BADGE: Record<string, string> = {
  trade:   'bg-cyan-900/60 text-cyan-300 border border-cyan-700',
  autobuy: 'bg-green-900/60 text-green-300 border border-green-700',
  general: 'bg-gray-800 text-gray-400 border border-gray-600',
  chat:    'bg-yellow-900/60 text-yellow-300 border border-yellow-700',
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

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
  const bottomRef = useRef<HTMLDivElement>(null)
  const listRef   = useRef<HTMLDivElement>(null)

  function handlePin(e: React.FormEvent) {
    e.preventDefault()
    if (pin === PIN) {
      setAuthed(true)
    } else {
      setPinError('PIN salah')
      setPin('')
    }
  }

  async function fetchLogs() {
    const type = tab === 'general' ? '' : `?type=${tab}`
    const res  = await fetch(`/api/logs${type ? type : ''}`)
    const data = await res.json()
    if (data.logs) setLogs(data.logs)
  }

  useEffect(() => {
    if (!authed) return
    setLoading(true)
    fetchLogs().finally(() => setLoading(false))
    const id = setInterval(fetchLogs, 3000)
    return () => clearInterval(id)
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
    await fetchLogs()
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
          <button
            type="submit"
            className="bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-lg py-3 transition-colors"
          >
            Masuk
          </button>
        </form>
      </div>
    )
  }

  const reversedLogs = [...logs].reverse()

  return (
    <div className="min-h-screen bg-gray-950 text-white flex" style={{ fontFamily: 'monospace' }}>
      {/* Sidebar */}
      <aside className="w-52 bg-gray-900 border-r border-gray-800 flex flex-col">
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
            <span className="w-2 h-2 rounded-full bg-green-500 inline-block animate-pulse" />
            Live (3s)
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-800 px-5 py-3 flex items-center justify-between bg-gray-900/50">
          <div className="text-sm font-semibold text-white">{TAB_LABEL[tab]}</div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={e => setAutoScroll(e.target.checked)}
                className="accent-cyan-500"
              />
              Auto scroll
            </label>
            <span className="text-xs text-gray-500">{logs.length} entri</span>
          </div>
        </div>

        {/* Log list */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto p-4 flex flex-col gap-1"
          style={{ maxHeight: tab === 'general' ? 'calc(100vh - 160px)' : 'calc(100vh - 100px)' }}
        >
          {loading && logs.length === 0 && (
            <div className="text-gray-500 text-sm text-center mt-10">Memuat log...</div>
          )}
          {!loading && logs.length === 0 && (
            <div className="text-gray-600 text-sm text-center mt-10">Belum ada log.</div>
          )}
          {reversedLogs.map(log => (
            <div
              key={log.id}
              className="flex gap-3 items-start rounded px-2 py-1.5 hover:bg-gray-900/50 transition-colors group"
            >
              <span className="text-gray-600 text-xs whitespace-nowrap pt-0.5 w-36 shrink-0">
                {formatTime(log.created_at)}
              </span>
              <span className={`text-xs px-1.5 py-0.5 rounded font-mono shrink-0 ${TYPE_BADGE[log.type]}`}>
                {log.type}
              </span>
              <span className={`text-xs leading-relaxed break-all ${TYPE_COLOR[log.type]}`}>
                {log.message}
              </span>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Chat input (General only) */}
        {tab === 'general' && (
          <form
            onSubmit={sendChat}
            className="border-t border-gray-800 p-3 flex gap-2 bg-gray-900/50"
          >
            <input
              type="text"
              value={chat}
              onChange={e => setChat(e.target.value)}
              placeholder="Ketik pesan / catatan..."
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
