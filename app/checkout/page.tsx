'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCart } from '../context/CartContext'

type Step = 'form' | 'payment' | 'success'

interface FormData {
  name: string
  phone: string
  walletAddress: string
}


// ─── QR Scanner Modal ─────────────────────────────────────────────────────────
function QrScannerModal({ onScan, onClose }: { onScan: (v: string) => void; onClose: () => void }) {
  const [cameraError, setCameraError] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let scanner: any = null
    let unmounted   = false

    const cleanup = async () => {
      try {
        if (scanner?.isScanning) await scanner.stop()
        scanner?.clear()
      } catch {}
    }

    const init = async () => {
      try {
        const { Html5Qrcode } = await import('html5-qrcode')

        // Bersihkan container dulu — cegah double-mount di React StrictMode dev
        const el = document.getElementById('qr-reader-box')
        if (el) el.innerHTML = ''

        // Enumerate kamera, filter virtual (OBS, Snap, dll)
        const VIRTUAL_RE = /virtual|obs|snap camera|droidcam|ivcam|manycam/i
        const all        = await Html5Qrcode.getCameras()
        if (!all?.length) {
          if (!unmounted) setCameraError('Tidak ada kamera yang ditemukan.')
          return
        }
        const real = all.filter((c: any) => !VIRTUAL_RE.test(c.label))
        const pool = real.length > 0 ? real : all

        // Prefer back-facing; fallback ke kamera pertama yang real
        const cam =
          pool.find((c: any) => /back|rear|environment/i.test(c.label)) ||
          pool[0]

        if (unmounted) return

        scanner = new Html5Qrcode('qr-reader-box', { verbose: false } as any)

        // Coba start dengan camera ID; jika gagal fallback ke facingMode
        try {
          await scanner.start(
            cam.id,
            { fps: 10, qrbox: { width: 240, height: 240 } },
            (text: string) => { onScan(text.trim()); onClose() },
            () => {}
          )
        } catch {
          await scanner.start(
            { facingMode: 'environment' },
            { fps: 10, qrbox: { width: 240, height: 240 } },
            (text: string) => { onScan(text.trim()); onClose() },
            () => {}
          )
        }

        if (!unmounted) setReady(true)
      } catch {
        if (!unmounted) setCameraError('Tidak bisa akses kamera. Pastikan izin kamera sudah diaktifkan di browser.')
      }
    }

    init()

    return () => {
      unmounted = true
      cleanup()
    }
  }, [onScan, onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.88)', backdropFilter: 'blur(8px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden"
        style={{ background: 'rgba(10,18,35,0.98)', border: '1px solid rgba(0,212,255,0.35)', boxShadow: '0 0 60px rgba(0,212,255,0.15)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid rgba(0,212,255,0.12)' }}>
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
            </svg>
            <span className="text-white font-bold text-sm">Scan Wallet Address</span>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            style={{ background: 'rgba(255,255,255,0.05)' }}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Camera area */}
        <div className="p-4">
          {cameraError ? (
            <div className="text-center py-8 space-y-3">
              <svg className="w-12 h-12 text-red-400 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <p className="text-red-400 text-sm">{cameraError}</p>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-cyan-400 text-xs underline transition-colors"
              >
                Tutup dan isi manual
              </button>
            </div>
          ) : (
            <div className="relative">
              {/* Scanner container — html5-qrcode will inject video here */}
              <div
                id="qr-reader-box"
                className="rounded-xl overflow-hidden"
                style={{ minHeight: 280 }}
              />
              {/* Scan frame overlay */}
              {!ready && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl" style={{ background: 'rgba(3,7,18,0.6)' }}>
                  <div className="text-center space-y-2">
                    <svg className="w-8 h-8 text-cyan-400 mx-auto animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <p className="text-slate-400 text-xs">Menyalakan kamera...</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <p className="text-slate-500 text-xs text-center px-4 pb-4">
          Arahkan ke QR code wallet address kamu
        </p>
      </div>
    </div>
  )
}

// ─── QRIS + VA Payment Step (Tripay) ──────────────────────────────────────────
interface TripayTx {
  channel: string
  label: string
  ref: string
  qrisUrl?: string
  payCode?: string
  expiredAt: number
}

function QrisPaymentStep({
  total,
  orderId,
  tripayTransactions,
  onConfirm,
}: {
  total: number
  orderId: string
  tripayTransactions: TripayTx[]
  onConfirm: () => void
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState(0)

  const copy = (key: string, value: string) => {
    navigator.clipboard.writeText(value)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  const qrisTx   = tripayTransactions.find((t) => t.qrisUrl)
  const vaTxList = tripayTransactions.filter((t) => t.payCode)

  const tabs = [
    ...(qrisTx ? [{ id: 'qris', label: 'QRIS' }] : []),
    ...(vaTxList.length > 0 ? [{ id: 'va', label: 'Transfer Bank / VA' }] : []),
  ]

  return (
    <div className="max-w-md mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <div
          className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center"
          style={{ background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.3)' }}
        >
          <svg className="w-8 h-8 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
          </svg>
        </div>
        <h2 className="text-2xl font-black text-white">Pembayaran</h2>
        <p className="text-slate-400 text-sm mt-1">
          Order ID: <span className="text-cyan-400 font-mono">#{orderId}</span>
        </p>
      </div>

      {/* Total */}
      <div
        className="w-full px-5 py-3 rounded-xl text-center"
        style={{ background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)' }}
      >
        <p className="text-xs text-slate-500 mb-0.5">Total Pembayaran</p>
        <p className="text-cyan-400 font-black text-2xl" style={{ textShadow: '0 0 15px rgba(0,212,255,0.4)' }}>
          Rp {total.toLocaleString('id-ID')}
        </p>
      </div>

      {/* Tabs (jika ada QRIS + VA) */}
      {tabs.length > 1 && (
        <div
          className="flex rounded-xl overflow-hidden"
          style={{ border: '1px solid rgba(0,212,255,0.2)' }}
        >
          {tabs.map((tab, i) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(i)}
              className="flex-1 py-2.5 text-sm font-semibold transition-all"
              style={{
                background: activeTab === i ? 'rgba(0,212,255,0.15)' : 'transparent',
                color: activeTab === i ? '#00d4ff' : '#64748b',
                borderRight: i < tabs.length - 1 ? '1px solid rgba(0,212,255,0.2)' : 'none',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* QRIS Tab */}
      {tabs[activeTab]?.id === 'qris' && qrisTx && (
        <div className="flex flex-col items-center gap-4">
          <div
            className="p-3 rounded-2xl"
            style={{ background: '#fff', border: '2px solid rgba(0,212,255,0.4)', boxShadow: '0 0 30px rgba(0,212,255,0.2)' }}
          >
            <img
              src={qrisTx.qrisUrl}
              alt="QRIS"
              className="w-56 h-56 object-contain"
            />
          </div>

          <div className="flex flex-wrap gap-2 justify-center">
            {['GoPay', 'OVO', 'Dana', 'ShopeePay', 'LinkAja', 'BCA', 'Mandiri'].map((w) => (
              <span
                key={w}
                className="px-2.5 py-1 rounded-full text-xs text-slate-400"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
              >
                {w}
              </span>
            ))}
          </div>

          {qrisTx.expiredAt && (
            <p className="text-slate-500 text-xs">
              Berlaku hingga: <span className="text-slate-400">{new Date(qrisTx.expiredAt * 1000).toLocaleString('id-ID')}</span>
            </p>
          )}
        </div>
      )}

      {/* VA Tab */}
      {tabs[activeTab]?.id === 'va' && vaTxList.length > 0 && (
        <div
          className="rounded-2xl overflow-hidden"
          style={{ border: '1px solid rgba(0,212,255,0.15)' }}
        >
          {vaTxList.map((tx, i) => (
            <div
              key={tx.ref}
              className="flex items-center justify-between px-4 py-3"
              style={{
                background: 'rgba(15,23,42,0.6)',
                borderBottom: i < vaTxList.length - 1 ? '1px solid rgba(0,212,255,0.08)' : 'none',
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-16 h-8 rounded-md flex items-center justify-center text-xs font-black shrink-0"
                  style={{ background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)', color: '#00d4ff' }}
                >
                  {tx.label}
                </div>
                <span className="text-white font-mono font-bold text-sm tracking-wide">{tx.payCode}</span>
              </div>
              <button
                type="button"
                onClick={() => copy(tx.ref, tx.payCode!)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0"
                style={{
                  background: copiedKey === tx.ref ? 'rgba(0,212,255,0.2)' : 'rgba(0,212,255,0.08)',
                  border: '1px solid rgba(0,212,255,0.3)',
                  color: copiedKey === tx.ref ? '#00d4ff' : '#94a3b8',
                }}
              >
                {copiedKey === tx.ref ? (
                  <><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>Tersalin</>
                ) : (
                  <><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>Salin</>
                )}
              </button>
            </div>
          ))}
          <div
            className="px-4 py-2.5 flex justify-between items-center"
            style={{ background: 'rgba(0,212,255,0.05)', borderTop: '1px solid rgba(0,212,255,0.1)' }}
          >
            <span className="text-slate-500 text-xs">Jumlah Transfer</span>
            <span className="text-cyan-400 font-black text-sm">Rp {total.toLocaleString('id-ID')}</span>
          </div>
        </div>
      )}

      {/* Warning */}
      <div
        className="rounded-xl p-4 flex gap-3"
        style={{ background: 'rgba(251,191,36,0.07)', border: '1px solid rgba(251,191,36,0.2)' }}
      >
        <svg className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <p className="text-yellow-400/80 text-xs leading-relaxed">
          Pembayaran akan dikonfirmasi otomatis. Token dikirim ke wallet kamu setelah admin memverifikasi.
        </p>
      </div>

      <button
        onClick={onConfirm}
        className="btn-cyber w-full text-white font-black text-base py-4 rounded-xl cursor-pointer"
      >
        Saya Sudah Bayar ✓
      </button>
    </div>
  )
}

// ─── Success ──────────────────────────────────────────────────────────────────
function SuccessStep({ name, orderId, walletAddress }: { name: string; orderId: string; walletAddress: string }) {
  const router = useRouter()
  const [countdown, setCountdown] = useState(10)

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          router.push('/')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [router])

  return (
    <div className="max-w-md mx-auto text-center space-y-6">
      <div
        className="w-20 h-20 rounded-full mx-auto flex items-center justify-center pulse-glow"
        style={{
          background: 'linear-gradient(135deg,rgba(0,212,255,0.2),rgba(8,145,178,0.4))',
          border: '2px solid rgba(0,212,255,0.5)',
        }}
      >
        <svg className="w-10 h-10 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      </div>

      <div>
        <h2 className="text-3xl font-black text-white mb-2">Pembayaran Dikonfirmasi!</h2>
        <p className="text-slate-400">
          Terima kasih, <span className="text-cyan-400 font-semibold">{name}</span>!<br />
          Token sedang diproses ke wallet kamu.
        </p>
      </div>

      <div
        className="rounded-xl p-5 text-left space-y-3"
        style={{ background: 'rgba(0,212,255,0.05)', border: '1px solid rgba(0,212,255,0.15)' }}
      >
        <p className="text-xs text-slate-500 uppercase tracking-widest">Detail Pesanan</p>
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">ID Pesanan</span>
          <span className="text-cyan-400 font-mono font-bold">#{orderId}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Status</span>
          <span className="text-green-400 font-semibold">Pembayaran Diterima</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Pengiriman Token</span>
          <span className="text-white">1×24 Jam</span>
        </div>
        <div className="pt-2 border-t" style={{ borderColor: 'rgba(0,212,255,0.1)' }}>
          <span className="text-slate-400 text-xs block mb-1">Wallet Address</span>
          <span className="text-slate-300 font-mono text-xs break-all">{walletAddress}</span>
        </div>
      </div>

      <p className="text-slate-500 text-sm">
        Tim kami akan menghubungi kamu via WhatsApp setelah token terkirim.
      </p>

      <button
        onClick={() => router.push('/')}
        className="btn-cyber w-full text-white font-bold py-4 rounded-xl cursor-pointer"
      >
        Kembali ke Beranda ({countdown})
      </button>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function CheckoutPage() {
  const { product, quantity, setQuantity, total, stock } = useCart()
  const [step, setStep] = useState<Step>('form')
  const [form, setForm] = useState<FormData>({ name: '', phone: '', walletAddress: '' })
  const [errors, setErrors] = useState<Partial<FormData>>({})
  const [orderId, setOrderId] = useState('')
  const [tripayTransactions, setTripayTransactions] = useState<TripayTx[]>([])
  const [showScanner, setShowScanner] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Local string state untuk input qty — format dengan koma setiap 3 digit (1000 → "1,000")
  const fmtQty = (n: number) => n > 0 ? n.toLocaleString('en-US') : ''
  const [qtyInput, setQtyInput] = useState(fmtQty(quantity))
  useEffect(() => { setQtyInput(fmtQty(quantity)) }, [quantity])

  // Hold-to-repeat untuk tombol +/-
  const holdRef  = useRef<{ timeout: ReturnType<typeof setTimeout> | null; interval: ReturnType<typeof setInterval> | null }>({ timeout: null, interval: null })
  const latestQty   = useRef(quantity)
  const latestStock = useRef(stock)
  useEffect(() => { latestQty.current = quantity }, [quantity])
  useEffect(() => { latestStock.current = stock }, [stock])

  const stopHold = () => {
    if (holdRef.current.timeout)  clearTimeout(holdRef.current.timeout)
    if (holdRef.current.interval) clearInterval(holdRef.current.interval)
  }

  const startHold = (delta: 1 | -1) => {
    const step = () => {
      const max  = latestStock.current !== null ? latestStock.current : 99
      const next = Math.max(1, Math.min(max, latestQty.current + delta))
      setQuantity(next)
    }
    step()
    holdRef.current.timeout = setTimeout(() => {
      holdRef.current.interval = setInterval(step, 80)
    }, 400)
  }

  const validate = (): boolean => {
    const e: Partial<FormData> = {}
    if (!form.name.trim()) e.name = 'Nama wajib diisi'
    if (!form.phone.trim()) e.phone = 'Nomor telepon wajib diisi'
    else if (!/^[\d\s+\-()]{8,15}$/.test(form.phone)) e.phone = 'Format nomor tidak valid'
    if (!form.walletAddress.trim()) e.walletAddress = 'Wallet address wajib diisi'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          walletAddress: form.walletAddress,
          quantity,
          total,
          productName: product.name,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal membuat order')
      setOrderId(data.id)
      setTripayTransactions(data.tripayTransactions || [])
      // Simpan ke localStorage untuk order history
      try {
        const orderRecord = {
          id: data.id,
          productName: product.name,
          quantity,
          total: data.total,
          walletAddress: form.walletAddress,
          createdAt: new Date().toISOString(),
        }
        const prev = JSON.parse(localStorage.getItem('order_history') || '[]')
        localStorage.setItem('order_history', JSON.stringify([orderRecord, ...prev].slice(0, 20)))
      } catch {}
      setStep('payment')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err: any) {
      const msg: string = err.message || 'Gagal membuat order, coba lagi'
      if (msg.toLowerCase().includes('wallet')) {
        setErrors({ walletAddress: msg })
      } else if (msg.toLowerCase().includes('telepon') || msg.toLowerCase().includes('phone')) {
        setErrors({ phone: msg })
      } else {
        setErrors({ name: msg })
      }
    }
    setSubmitting(false)
  }

  const setField = (key: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const handleScanResult = (address: string) => {
    setField('walletAddress', address)
    setShowScanner(false)
  }

  return (
    <div
      className="min-h-screen cyber-grid"
      style={{ background: 'radial-gradient(ellipse 80% 50% at 50% 0%, rgba(8,145,178,0.08) 0%, #030712 60%)' }}
    >
      {/* QR Scanner Modal */}
      {showScanner && (
        <QrScannerModal onScan={handleScanResult} onClose={() => setShowScanner(false)} />
      )}

      {/* Header */}
      <header
        className="sticky top-0 z-40 h-16 flex items-center px-4"
        style={{ background: 'rgba(3,7,18,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(0,212,255,0.1)' }}
      >
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
          {step !== 'success' ? (
            <button
              onClick={() => step === 'payment' ? setStep('form') : window.history.back()}
              className="flex items-center gap-2 group"
            >
              <svg className="w-4 h-4 text-slate-400 group-hover:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span className="text-slate-400 group-hover:text-cyan-400 text-sm transition-colors">Kembali</span>
            </button>
          ) : <div />}

          <div className="flex items-center gap-2">
            <img src="/kiel_store.png" alt="Shiltz Store" className="w-7 h-7 object-contain" />
            <span
              className="font-bold tracking-widest text-sm"
              style={{
                background: 'linear-gradient(90deg, #fff 0%, #00d4ff 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 0 6px rgba(0,212,255,0.5))',
              }}
            >SHILTZ STORE</span>
          </div>

          {/* Step dots */}
          <div className="flex items-center gap-1.5">
            {(['form', 'payment', 'success'] as Step[]).map((s, i) => {
              const steps: Step[] = ['form', 'payment', 'success']
              const current = steps.indexOf(step)
              const idx = steps.indexOf(s)
              return (
                <div
                  key={s}
                  className="rounded-full transition-all"
                  style={{
                    width: step === s ? 20 : 7,
                    height: 7,
                    background: step === s ? '#00d4ff' : idx < current ? 'rgba(0,212,255,0.4)' : 'rgba(100,116,139,0.3)',
                    boxShadow: step === s ? '0 0 8px rgba(0,212,255,0.8)' : 'none',
                  }}
                />
              )
            })}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* ── Step: Form ── */}
        {step === 'form' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Form column */}
            <div className="lg:col-span-2">
              <div className="mb-6">
                <h1 className="text-3xl font-black text-white">Checkout</h1>
                <p className="text-slate-400 text-sm mt-1">Lengkapi data penerima</p>
              </div>

              <form onSubmit={handleSubmit} noValidate>
                <div
                  className="rounded-2xl p-6 space-y-5"
                  style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(0,212,255,0.15)', backdropFilter: 'blur(20px)' }}
                >
                  {/* Nama */}
                  <div>
                    <label className="block text-sm text-slate-400 mb-1.5">
                      Nama Lengkap <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setField('name', e.target.value)}
                      placeholder="Contoh: Budi Santoso"
                      className="input-cyber w-full px-4 py-3 rounded-xl text-sm"
                    />
                    {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
                  </div>

                  {/* No Telepon */}
                  <div>
                    <label className="block text-sm text-slate-400 mb-1.5">
                      Nomor Telepon / WhatsApp <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setField('phone', e.target.value)}
                      placeholder="Contoh: 08123456789"
                      className="input-cyber w-full px-4 py-3 rounded-xl text-sm"
                    />
                    {errors.phone && <p className="text-red-400 text-xs mt-1">{errors.phone}</p>}
                  </div>

                  {/* Wallet Address */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm text-slate-400">
                        Wallet Address <span className="text-slate-600 text-xs">(alamat pengiriman token)</span>{' '}
                        <span className="text-red-400">*</span>
                      </label>
                      {/* Scan QR Button */}
                      <button
                        type="button"
                        onClick={() => setShowScanner(true)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                        style={{
                          background: 'rgba(0,212,255,0.08)',
                          border: '1px solid rgba(0,212,255,0.3)',
                          color: '#00d4ff',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(0,212,255,0.15)'
                          e.currentTarget.style.boxShadow = '0 0 12px rgba(0,212,255,0.25)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(0,212,255,0.08)'
                          e.currentTarget.style.boxShadow = 'none'
                        }}
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                        </svg>
                        Scan QR
                      </button>
                    </div>
                    <input
                      type="text"
                      value={form.walletAddress}
                      onChange={(e) => setField('walletAddress', e.target.value)}
                      onBlur={() => {
                        const val = form.walletAddress.trim()
                        if (!val) return
                        const WALLET_RE = /^0x[0-9a-fA-F]{40}$/
                        if (!WALLET_RE.test(val)) {
                          setErrors((prev) => ({ ...prev, walletAddress: 'Format wallet address tidak valid (harus 0x + 40 karakter hex)' }))
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                      }}
                      placeholder="0x742d35Cc6634C0532925a3b8D4C9C3... atau scan QR"
                      className="input-cyber w-full px-4 py-3 rounded-xl text-sm font-mono"
                    />
                    {errors.walletAddress && <p className="text-red-400 text-xs mt-1">{errors.walletAddress}</p>}
                    {/^0x[0-9a-fA-F]{40}$/.test(form.walletAddress) && !errors.walletAddress && (
                      <p className="text-cyan-500 text-xs mt-1 flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                        Wallet address terdeteksi
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || stock === 0}
                  className="btn-cyber w-full text-white font-black text-lg py-5 rounded-2xl cursor-pointer mt-5 disabled:opacity-60"
                >
                  {submitting ? 'Memproses...' : stock === 0 ? 'Stok Habis' : 'Lanjut ke Pembayaran →'}
                </button>
              </form>
            </div>

            {/* Summary sidebar */}
            <div className="lg:col-span-1">
              <div
                className="rounded-2xl p-6 space-y-5 sticky top-24"
                style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(0,212,255,0.2)', backdropFilter: 'blur(20px)' }}
              >
                <h3 className="text-white font-bold">Ringkasan</h3>

                <div
                  className="flex gap-4 p-4 rounded-xl"
                  style={{ background: 'rgba(0,212,255,0.05)', border: '1px solid rgba(0,212,255,0.12)' }}
                >
                  <div
                    className="w-14 h-14 rounded-xl shrink-0 overflow-hidden"
                    style={{ border: '1px solid rgba(0,212,255,0.3)' }}
                  >
                    {product.image ? (
                      <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center"
                        style={{ background: 'linear-gradient(135deg,rgba(8,145,178,0.4),rgba(0,212,255,0.2))' }}
                      >
                        <svg className="w-6 h-6 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-white font-semibold text-sm">{product.name}</p>
                    <p className="text-slate-500 text-xs mt-0.5">{product.tagline}</p>
                    <p className="text-cyan-400 font-bold text-sm mt-1">Rp {product.price.toLocaleString('id-ID')}</p>
                  </div>
                </div>

                {/* Quantity */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-slate-400 text-sm">Jumlah</p>
                    {stock !== null && (
                      <span className="text-xs" style={{ color: stock <= 5 ? '#f87171' : '#64748b' }}>
                        Stok: {stock}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={quantity <= 1}
                      onMouseDown={() => startHold(-1)}
                      onMouseUp={stopHold}
                      onMouseLeave={stopHold}
                      onTouchStart={(e) => { e.preventDefault(); startHold(-1) }}
                      onTouchEnd={stopHold}
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold disabled:opacity-30 shrink-0 select-none"
                      style={{ background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.3)' }}
                    >−</button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={qtyInput}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/,/g, '').replace(/\D/g, '')
                        setQtyInput(raw === '' ? '' : Number(raw).toLocaleString('en-US'))
                        const v = parseInt(raw)
                        if (!isNaN(v) && v >= 1) setQuantity(v)
                      }}
                      onBlur={() => {
                        const raw = qtyInput.replace(/,/g, '')
                        const v = parseInt(raw)
                        if (isNaN(v) || v < 1) setQtyInput(fmtQty(quantity))
                      }}
                      className="input-cyber w-16 text-center font-bold text-base rounded-lg py-2 px-1"
                    />
                    <button
                      type="button"
                      disabled={stock !== null ? quantity >= stock : quantity >= 99}
                      onMouseDown={() => startHold(1)}
                      onMouseUp={stopHold}
                      onMouseLeave={stopHold}
                      onTouchStart={(e) => { e.preventDefault(); startHold(1) }}
                      onTouchEnd={stopHold}
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold disabled:opacity-30 shrink-0 select-none"
                      style={{ background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.3)' }}
                    >+</button>
                  </div>
                </div>

                <div className="space-y-2 text-sm border-t pt-4" style={{ borderColor: 'rgba(0,212,255,0.1)' }}>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Subtotal ({quantity}x)</span>
                    <span className="text-white">Rp {total.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Metode Bayar</span>
                    <span className="text-cyan-400 font-semibold">QRIS</span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t" style={{ borderColor: 'rgba(0,212,255,0.1)' }}>
                  <span className="text-white font-bold">Total</span>
                  <span className="text-2xl font-black" style={{ color: '#00d4ff', textShadow: '0 0 15px rgba(0,212,255,0.4)' }}>
                    Rp {total.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Step: Payment ── */}
        {step === 'payment' && (
          <div className="py-4">
            <QrisPaymentStep
              total={total}
              orderId={orderId}
              tripayTransactions={tripayTransactions}
              onConfirm={() => {
                setStep('success')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            />
          </div>
        )}

        {/* ── Step: Success ── */}
        {step === 'success' && (
          <div className="py-4">
            <SuccessStep name={form.name} orderId={orderId} walletAddress={form.walletAddress} />
          </div>
        )}
      </main>
    </div>
  )
}
