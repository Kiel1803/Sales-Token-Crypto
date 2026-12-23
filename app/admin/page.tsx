'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Product } from '../context/CartContext'

// ─── Login Screen ─────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }: { onLogin: (pw: string) => void }) {
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [show, setShow] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw }),
      })
      if (!res.ok) {
        setError('Password salah')
      } else {
        onLogin(pw)
      }
    } catch {
      setError('Gagal konek ke server')
    }
    setLoading(false)
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 cyber-grid"
      style={{ background: 'radial-gradient(ellipse 60% 50% at 50% 30%, rgba(8,145,178,0.1) 0%, #030712 70%)' }}
    >
      <div
        className="w-full max-w-sm rounded-2xl p-8 space-y-6"
        style={{ background: 'rgba(15,23,42,0.85)', border: '1px solid rgba(0,212,255,0.2)', backdropFilter: 'blur(20px)', boxShadow: '0 0 60px rgba(0,212,255,0.08)' }}
      >
        <div className="text-center space-y-2">
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg,#0891b2,#00d4ff)', boxShadow: '0 0 20px rgba(0,212,255,0.4)' }}
          >
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-2xl font-black text-white">Admin Panel</h1>
          <p className="text-slate-500 text-sm">Masukkan password untuk lanjut</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              value={pw}
              onChange={(e) => { setPw(e.target.value); setError('') }}
              placeholder="Password admin"
              className="input-cyber w-full px-4 py-3 rounded-xl text-sm pr-10"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShow(!show)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
            >
              {show ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>

          {error && (
            <p className="text-red-400 text-xs flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !pw}
            className="btn-cyber w-full text-white font-bold py-3 rounded-xl cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Memeriksa...' : 'Masuk'}
          </button>
        </form>

        <div className="text-center">
          <Link href="/" className="text-slate-600 hover:text-slate-400 text-xs transition-colors">
            ← Kembali ke toko
          </Link>
        </div>
      </div>
    </div>
  )
}

// ─── Field component ──────────────────────────────────────────────────────────
function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm text-slate-300 font-medium">{label}</label>
      {hint && <p className="text-xs text-slate-600">{hint}</p>}
      {children}
    </div>
  )
}

// ─── Admin Dashboard ──────────────────────────────────────────────────────────
function AdminDashboard({ password, onLogout }: { password: string; onLogout: () => void }) {
  const [product, setProduct] = useState<Product | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [activeSection, setActiveSection] = useState<'product' | 'payment' | 'security' | 'orders'>('product')

  // Password change state
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' })
  const [pwMsg, setPwMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Orders state
  const [orders, setOrders] = useState<any[]>([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [transferring, setTransferring] = useState<string | null>(null)
  const [orderMsg, setOrderMsg] = useState<{ id: string; type: 'success' | 'error'; text: string } | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch('/api/product')
      .then((r) => r.json())
      .then((data) => {
        const merged: Product = { name: '', tagline: '', price: 0, originalPrice: 0, description: '', image: null, va: { bca: '', bri: '', mandiri: '', merchantName: '' }, ...data }
        merged.va = { bca: '', bri: '', mandiri: '', merchantName: '', ...(data.va || {}) }
        setProduct(merged)
        if (data.image) setImagePreview(data.image)
      })
  }, [])

  const fetchOrders = () => {
    setOrdersLoading(true)
    fetch('/api/orders', { headers: { 'x-admin-password': password } })
      .then((r) => r.json())
      .then((data) => Array.isArray(data) && setOrders(data))
      .catch(() => {})
      .finally(() => setOrdersLoading(false))
  }

  const handleConfirmOrder = async (orderId: string) => {
    try {
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, status: 'confirmed', password }),
      })
      if (!res.ok) throw new Error('Gagal konfirmasi')
      setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: 'confirmed' } : o))
    } catch (err: any) {
      setOrderMsg({ id: orderId, type: 'error', text: err.message })
    }
  }

  const handleTransfer = async (orderId: string) => {
    setTransferring(orderId)
    setOrderMsg(null)
    try {
      const res = await fetch('/api/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Transfer gagal')
      setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: 'sent', txHash: data.txHash } : o))
      setOrderMsg({ id: orderId, type: 'success', text: `Token terkirim! TX: ${data.txHash?.slice(0, 10)}...` })
    } catch (err: any) {
      setOrderMsg({ id: orderId, type: 'error', text: err.message })
    }
    setTransferring(null)
  }

  const updateField = (key: keyof Product, value: any) => {
    setProduct((prev) => prev ? { ...prev, [key]: value } : prev)
  }

  const updateVA = (key: string, value: string) => {
    setProduct((prev) => prev ? { ...prev, va: { ...prev.va, [key]: value } } : prev)
  }

  const handleImageFile = async (file: File) => {
    setUploadingImage(true)
    const form = new FormData()
    form.append('image', file)
    form.append('password', password)

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setImagePreview(data.url)
      updateField('image', data.url)
    } catch (err: any) {
      setSaveMsg({ type: 'error', text: err.message || 'Upload gagal' })
    }
    setUploadingImage(false)
  }

  const handleSave = async () => {
    if (!product) return
    setSaving(true)
    setSaveMsg(null)
    try {
      const res = await fetch('/api/product', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...product, _password: password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSaveMsg({ type: 'success', text: 'Perubahan berhasil disimpan!' })
    } catch (err: any) {
      setSaveMsg({ type: 'error', text: err.message || 'Gagal menyimpan' })
    }
    setSaving(false)
    setTimeout(() => setSaveMsg(null), 4000)
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (pwForm.next !== pwForm.confirm) {
      setPwMsg({ type: 'error', text: 'Password baru tidak cocok' })
      return
    }
    setPwMsg(null)
    try {
      const res = await fetch('/api/product', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: pwForm.current, newPassword: pwForm.next }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setPwMsg({ type: 'success', text: 'Password berhasil diubah. Silakan login ulang.' })
      setTimeout(() => onLogout(), 2000)
    } catch (err: any) {
      setPwMsg({ type: 'error', text: err.message })
    }
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#030712' }}>
        <div className="text-center space-y-3">
          <svg className="w-8 h-8 text-cyan-400 mx-auto animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <p className="text-slate-500 text-sm">Memuat data produk...</p>
        </div>
      </div>
    )
  }

  const sections = [
    { id: 'product', label: 'Produk', icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' },
    { id: 'payment', label: 'Pembayaran', icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z' },
    { id: 'orders', label: 'Orders', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
    { id: 'security', label: 'Keamanan', icon: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' },
  ] as const

  return (
    <div className="min-h-screen" style={{ background: '#030712' }}>
      {/* Header */}
      <header
        className="sticky top-0 z-40 h-16 flex items-center px-4"
        style={{ background: 'rgba(3,7,18,0.95)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(0,212,255,0.12)' }}
      >
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#0891b2,#00d4ff)', boxShadow: '0 0 12px rgba(0,212,255,0.4)' }}
            >
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <p className="text-white font-bold text-sm">Admin Panel</p>
              <p className="text-slate-600 text-xs">Shiltz Store</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-cyan-400 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              Lihat Toko
            </Link>
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-red-400 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar nav */}
          <div className="lg:col-span-1">
            <nav className="space-y-1">
              {sections.map((s) => (
                <button
                  key={s.id}
                  onClick={() => { setActiveSection(s.id); if (s.id === 'orders') fetchOrders() }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-left transition-all"
                  style={{
                    background: activeSection === s.id ? 'rgba(0,212,255,0.1)' : 'transparent',
                    border: activeSection === s.id ? '1px solid rgba(0,212,255,0.3)' : '1px solid transparent',
                    color: activeSection === s.id ? '#00d4ff' : '#94a3b8',
                  }}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={s.icon} />
                  </svg>
                  {s.label}
                </button>
              ))}
            </nav>

            {/* Quick preview */}
            <div
              className="mt-6 rounded-xl p-4 space-y-3"
              style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(0,212,255,0.12)' }}
            >
              <p className="text-xs text-slate-500 uppercase tracking-widest">Preview</p>
              <div
                className="w-full aspect-square rounded-lg flex items-center justify-center overflow-hidden"
                style={{ background: 'rgba(0,212,255,0.05)', border: '1px solid rgba(0,212,255,0.15)' }}
              >
                {imagePreview ? (
                  <img src={imagePreview} alt="product" className="w-full h-full object-cover rounded-lg" />
                ) : (
                  <svg className="w-10 h-10 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                )}
              </div>
              <div>
                <p className="text-white font-bold text-sm">{product.name || '—'}</p>
                <p className="text-cyan-400 text-sm font-bold">Rp {(product.price || 0).toLocaleString('id-ID')}</p>
              </div>
            </div>
          </div>

          {/* Main content */}
          <div className="lg:col-span-3 space-y-5">

            {/* ── Produk Section ── */}
            {activeSection === 'product' && (
              <div
                className="rounded-2xl p-6 space-y-5"
                style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(0,212,255,0.15)', backdropFilter: 'blur(20px)' }}
              >
                <h2 className="text-white font-bold text-lg">Informasi Produk</h2>

                <Field label="Nama Produk">
                  <input
                    type="text"
                    value={product.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    className="input-cyber w-full px-4 py-3 rounded-xl text-sm font-bold tracking-wide"
                    placeholder="Nama produk"
                  />
                </Field>

                <Field label="Tagline">
                  <input
                    type="text"
                    value={product.tagline}
                    onChange={(e) => updateField('tagline', e.target.value)}
                    className="input-cyber w-full px-4 py-3 rounded-xl text-sm"
                    placeholder="Slogan singkat produk"
                  />
                </Field>

                <Field label="Deskripsi">
                  <textarea
                    value={product.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    rows={3}
                    className="input-cyber w-full px-4 py-3 rounded-xl text-sm resize-none"
                    placeholder="Deskripsi produk..."
                  />
                </Field>

                <div className="grid grid-cols-2 gap-4">
                  <Field label="Harga Jual" hint="Harga setelah diskon">
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">Rp</span>
                      <input
                        type="number"
                        value={product.price}
                        onChange={(e) => updateField('price', Number(e.target.value))}
                        className="input-cyber w-full pl-9 pr-4 py-3 rounded-xl text-sm"
                        min={0}
                      />
                    </div>
                  </Field>

                  <Field label="Harga Coret" hint="Harga sebelum diskon">
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">Rp</span>
                      <input
                        type="number"
                        value={product.originalPrice}
                        onChange={(e) => updateField('originalPrice', Number(e.target.value))}
                        className="input-cyber w-full pl-9 pr-4 py-3 rounded-xl text-sm"
                        min={0}
                      />
                    </div>
                  </Field>
                </div>

                {/* Discount preview */}
                {product.price > 0 && product.originalPrice > product.price && (
                  <div
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
                    style={{ background: 'rgba(74,222,128,0.07)', border: '1px solid rgba(74,222,128,0.2)' }}
                  >
                    <svg className="w-3.5 h-3.5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-green-400">
                      Diskon {Math.round((1 - product.price / product.originalPrice) * 100)}% — hemat Rp {(product.originalPrice - product.price).toLocaleString('id-ID')}
                    </span>
                  </div>
                )}

                {/* Image upload */}
                <Field label="Gambar Produk" hint="JPG, PNG, WebP — maks. 5MB">
                  <div
                    className="relative rounded-xl overflow-hidden cursor-pointer group transition-all"
                    style={{ border: '2px dashed rgba(0,212,255,0.25)', minHeight: 140 }}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      const file = e.dataTransfer.files[0]
                      if (file) handleImageFile(file)
                    }}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageFile(f) }}
                    />

                    {uploadingImage ? (
                      <div className="flex flex-col items-center justify-center h-36 gap-2">
                        <svg className="w-6 h-6 text-cyan-400 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        <p className="text-slate-400 text-xs">Mengupload...</p>
                      </div>
                    ) : imagePreview ? (
                      <div className="relative">
                        <img src={imagePreview} alt="preview" className="w-full h-40 object-cover" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <p className="text-white text-sm font-semibold">Klik untuk ganti</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-36 gap-2">
                        <svg className="w-8 h-8 text-slate-600 group-hover:text-cyan-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <p className="text-slate-500 text-xs group-hover:text-slate-400 transition-colors">
                          Klik atau drag & drop gambar
                        </p>
                      </div>
                    )}
                  </div>

                  {imagePreview && (
                    <button
                      type="button"
                      onClick={() => { setImagePreview(null); updateField('image', null) }}
                      className="text-xs text-red-400 hover:text-red-300 mt-2 transition-colors"
                    >
                      Hapus gambar
                    </button>
                  )}
                </Field>
              </div>
            )}

            {/* ── Payment Section ── */}
            {activeSection === 'payment' && (
              <div
                className="rounded-2xl p-6 space-y-5"
                style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(0,212,255,0.15)', backdropFilter: 'blur(20px)' }}
              >
                <h2 className="text-white font-bold text-lg">Informasi Pembayaran</h2>
                <p className="text-slate-500 text-sm">Isi nomor VA / rekening untuk ditampilkan ke pembeli. Kosongkan jika tidak digunakan.</p>

                <Field label="Nama Merchant / Atas Nama">
                  <input
                    type="text"
                    value={product.va.merchantName}
                    onChange={(e) => updateVA('merchantName', e.target.value)}
                    className="input-cyber w-full px-4 py-3 rounded-xl text-sm"
                    placeholder="Contoh: PT SHILTZ TEKNOLOGI"
                  />
                </Field>

                <div className="space-y-4">
                  {[
                    { key: 'bca', label: 'BCA', placeholder: 'Nomor VA / rekening BCA' },
                    { key: 'bri', label: 'BRI', placeholder: 'Nomor VA / rekening BRI' },
                    { key: 'mandiri', label: 'Mandiri', placeholder: 'Nomor VA / rekening Mandiri' },
                  ].map((bank) => (
                    <div key={bank.key} className="flex items-center gap-3">
                      <div
                        className="w-16 h-10 rounded-lg flex items-center justify-center shrink-0 text-xs font-black"
                        style={{ background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)', color: '#00d4ff' }}
                      >
                        {bank.label}
                      </div>
                      <input
                        type="text"
                        value={(product.va as any)[bank.key]}
                        onChange={(e) => updateVA(bank.key, e.target.value)}
                        className="input-cyber flex-1 px-4 py-3 rounded-xl text-sm font-mono"
                        placeholder={bank.placeholder}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Orders Section ── */}
            {activeSection === 'orders' && (
              <div
                className="rounded-2xl p-6 space-y-5"
                style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(0,212,255,0.15)', backdropFilter: 'blur(20px)' }}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-white font-bold text-lg">Daftar Order</h2>
                  <button
                    onClick={fetchOrders}
                    className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-400 transition-colors"
                  >
                    <svg className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Refresh
                  </button>
                </div>

                {ordersLoading ? (
                  <div className="text-center py-8">
                    <svg className="w-6 h-6 text-cyan-400 mx-auto animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </div>
                ) : orders.length === 0 ? (
                  <p className="text-slate-500 text-sm text-center py-8">Belum ada order.</p>
                ) : (
                  <div className="space-y-3">
                    {orders.map((order) => {
                      const statusColor = order.status === 'sent' ? '#4ade80' : order.status === 'confirmed' ? '#00d4ff' : order.status === 'transferring' ? '#a78bfa' : '#fbbf24'
                      const statusLabel = order.status === 'sent' ? 'Terkirim' : order.status === 'confirmed' ? 'Dikonfirmasi' : order.status === 'transferring' ? 'Mengirim...' : 'Pending'
                      return (
                        <div
                          key={order.id}
                          className="rounded-xl p-4 space-y-3"
                          style={{ background: 'rgba(10,18,35,0.8)', border: '1px solid rgba(0,212,255,0.12)' }}
                        >
                          {/* Order header */}
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-cyan-400 font-mono font-bold text-sm">#{order.id}</span>
                                <span
                                  className="text-xs font-semibold px-2 py-0.5 rounded-full"
                                  style={{ background: `${statusColor}18`, color: statusColor, border: `1px solid ${statusColor}40` }}
                                >
                                  {statusLabel}
                                </span>
                              </div>
                              <p className="text-white font-semibold text-sm mt-1">{order.name}</p>
                              <p className="text-slate-500 text-xs">{order.phone}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-cyan-400 font-bold text-sm">Rp {Number(order.total).toLocaleString('id-ID')}</p>
                              <p className="text-slate-500 text-xs">{order.quantity}x {order.productName}</p>
                            </div>
                          </div>

                          {/* Wallet */}
                          <div
                            className="px-3 py-2 rounded-lg"
                            style={{ background: 'rgba(0,212,255,0.04)', border: '1px solid rgba(0,212,255,0.1)' }}
                          >
                            <p className="text-xs text-slate-500 mb-0.5">Wallet Address</p>
                            <p className="text-slate-300 font-mono text-xs break-all">{order.walletAddress}</p>
                          </div>

                          {/* TX Hash */}
                          {order.txHash && (
                            <div
                              className="px-3 py-2 rounded-lg"
                              style={{ background: 'rgba(74,222,128,0.04)', border: '1px solid rgba(74,222,128,0.15)' }}
                            >
                              <p className="text-xs text-slate-500 mb-0.5">TX Hash</p>
                              <p className="text-green-400 font-mono text-xs break-all">{order.txHash}</p>
                            </div>
                          )}

                          {/* Message */}
                          {orderMsg?.id === order.id && (
                            <p className={`text-xs ${orderMsg?.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                              {orderMsg?.text}
                            </p>
                          )}

                          {/* Actions */}
                          <div className="flex gap-2">
                            {order.status === 'pending' && (
                              <button
                                onClick={() => handleConfirmOrder(order.id)}
                                className="flex-1 py-2 rounded-lg text-xs font-semibold transition-all"
                                style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.3)', color: '#fbbf24' }}
                              >
                                Konfirmasi Bayar
                              </button>
                            )}
                            {order.status === 'transferring' && (
                              <div
                                className="flex-1 py-2 rounded-lg text-xs font-semibold text-center"
                                style={{ background: 'rgba(167,139,250,0.07)', border: '1px solid rgba(167,139,250,0.2)', color: '#a78bfa' }}
                              >
                                Sedang mengirim token...
                              </div>
                            )}
                            {order.status === 'confirmed' && (
                              <button
                                onClick={() => handleTransfer(order.id)}
                                disabled={transferring === order.id}
                                className="flex-1 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-60"
                                style={{ background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.3)', color: '#00d4ff' }}
                              >
                                {transferring === order.id ? 'Mengirim Token...' : 'Kirim Token'}
                              </button>
                            )}
                            {order.status === 'sent' && (
                              <div
                                className="flex-1 py-2 rounded-lg text-xs font-semibold text-center"
                                style={{ background: 'rgba(74,222,128,0.07)', border: '1px solid rgba(74,222,128,0.2)', color: '#4ade80' }}
                              >
                                ✓ Token Terkirim
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ── Security Section ── */}
            {activeSection === 'security' && (
              <div
                className="rounded-2xl p-6 space-y-5"
                style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(0,212,255,0.15)', backdropFilter: 'blur(20px)' }}
              >
                <h2 className="text-white font-bold text-lg">Ubah Password</h2>

                <form onSubmit={handleChangePassword} className="space-y-4">
                  <Field label="Password Saat Ini">
                    <input
                      type="password"
                      value={pwForm.current}
                      onChange={(e) => setPwForm((p) => ({ ...p, current: e.target.value }))}
                      className="input-cyber w-full px-4 py-3 rounded-xl text-sm"
                      placeholder="••••••••"
                    />
                  </Field>
                  <Field label="Password Baru">
                    <input
                      type="password"
                      value={pwForm.next}
                      onChange={(e) => setPwForm((p) => ({ ...p, next: e.target.value }))}
                      className="input-cyber w-full px-4 py-3 rounded-xl text-sm"
                      placeholder="Minimal 6 karakter"
                    />
                  </Field>
                  <Field label="Konfirmasi Password Baru">
                    <input
                      type="password"
                      value={pwForm.confirm}
                      onChange={(e) => setPwForm((p) => ({ ...p, confirm: e.target.value }))}
                      className="input-cyber w-full px-4 py-3 rounded-xl text-sm"
                      placeholder="Ulangi password baru"
                    />
                  </Field>

                  {pwMsg && (
                    <p className={`text-xs flex items-center gap-1.5 ${pwMsg.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                      {pwMsg.text}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="btn-cyber text-white font-bold px-6 py-3 rounded-xl cursor-pointer text-sm"
                  >
                    Ubah Password
                  </button>
                </form>
              </div>
            )}

            {/* Save button (product & payment sections only) */}
            {activeSection !== 'security' && activeSection !== 'orders' && (
              <div className="flex items-center gap-4">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="btn-cyber text-white font-bold px-8 py-3 rounded-xl cursor-pointer disabled:opacity-60 text-sm"
                >
                  {saving ? (
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Menyimpan...
                    </span>
                  ) : (
                    'Simpan Perubahan'
                  )}
                </button>

                {saveMsg && (
                  <p className={`text-sm flex items-center gap-1.5 ${saveMsg.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                    {saveMsg.type === 'success' ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    )}
                    {saveMsg.text}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function AdminPage() {
  const [password, setPassword] = useState<string | null>(null)

  if (!password) return <LoginScreen onLogin={setPassword} />
  return <AdminDashboard password={password} onLogout={() => setPassword(null)} />
}
