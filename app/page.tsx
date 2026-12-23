'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useCart } from './context/CartContext'

function goToCheckout() {
  window.location.href = '/checkout'
}

// ─── Navbar ───────────────────────────────────────────────────────────────────
function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: scrolled ? 'rgba(3, 7, 18, 0.9)' : 'transparent',
        backdropFilter: scrolled ? 'blur(20px)' : 'none',
        borderBottom: scrolled ? '1px solid rgba(0,212,255,0.12)' : '1px solid transparent',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <img src="/kiel_store.png" alt="Shiltz Store" className="w-10 h-10 object-contain" />
          <span
            className="font-bold tracking-widest text-sm"
            style={{
              background: 'linear-gradient(90deg, #fff 0%, #00d4ff 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textShadow: 'none',
              filter: 'drop-shadow(0 0 6px rgba(0,212,255,0.5))',
            }}
          >SHILTZ STORE</span>
        </div>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-8">
          <a href="#testimonials" className="text-sm text-slate-400 hover:text-cyan-400 transition-colors tracking-wide">
            Testimoni
          </a>
        </nav>

        <button onClick={goToCheckout} className="btn-cyber text-white font-semibold text-sm px-5 py-2 rounded-lg cursor-pointer">
          Beli Sekarang
        </button>

        {/* Mobile hamburger */}
        <button
          className="md:hidden text-slate-400 hover:text-cyan-400 p-1 -ml-14"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          {menuOpen ? (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {menuOpen && (
        <div
          className="md:hidden px-4 pb-4 pt-2"
          style={{ background: 'rgba(3,7,18,0.95)', borderBottom: '1px solid rgba(0,212,255,0.15)' }}
        >
          <a
            href="#testimonials"
            onClick={() => setMenuOpen(false)}
            className="block py-3 text-slate-400 hover:text-cyan-400 text-sm border-b border-slate-800/50"
          >
            Testimoni
          </a>
          <button onClick={() => { setMenuOpen(false); goToCheckout() }} className="btn-cyber w-full text-white font-semibold text-sm py-3 rounded-lg mt-3 cursor-pointer">
            Beli Sekarang
          </button>
        </div>
      )}
    </header>
  )
}

// ─── Product Mockup ────────────────────────────────────────────────────────────
function ProductMockup() {
  return (
    <div className="relative w-72 h-72 sm:w-80 sm:h-80 mx-auto">
      <div className="absolute inset-0 rounded-full spin-slow" style={{ border: '1px dashed rgba(0,212,255,0.25)' }} />
      <div className="absolute inset-6 rounded-full spin-reverse" style={{ border: '1px solid rgba(0,212,255,0.15)' }} />
      <div
        className="absolute inset-0 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(0,212,255,0.08) 0%, transparent 70%)' }}
      />
      <div
        className="absolute inset-12 rounded-2xl float scan-effect flex flex-col items-center justify-center"
        style={{
          background: 'linear-gradient(135deg, rgba(15,23,42,0.9) 0%, rgba(8,145,178,0.15) 100%)',
          border: '1px solid rgba(0,212,255,0.4)',
          boxShadow: '0 0 40px rgba(0,212,255,0.2), inset 0 0 40px rgba(0,212,255,0.05)',
        }}
      >
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center mb-3"
          style={{ background: 'linear-gradient(135deg,#0891b2,#00d4ff)', boxShadow: '0 0 20px rgba(0,212,255,0.6)' }}
        >
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <span className="text-cyan-400 font-bold text-xs tracking-widest">SHILTZ</span>
        <div className="flex gap-1 mt-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="w-1 h-4 rounded-full"
              style={{
                background: 'rgba(0,212,255,0.6)',
                animation: `pulse-glow 1.5s ease-in-out ${i * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
      </div>

      {[{ top: '20%', left: '5%' }, { top: '70%', right: '5%' }, { bottom: '20%', left: '15%' }].map((style, i) => (
        <div
          key={i}
          className="absolute w-2 h-2 rounded-full"
          style={{ ...style, background: '#00d4ff', boxShadow: '0 0 10px rgba(0,212,255,0.8)', opacity: 0.7 }}
        />
      ))}
    </div>
  )
}

// ─── Hero Section ─────────────────────────────────────────────────────────────
function HeroSection() {
  const { product } = useCart()

  return (
    <section
      className="relative min-h-screen flex items-center justify-center cyber-grid overflow-hidden pt-16"
      style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(8,145,178,0.12) 0%, #030712 70%)' }}
    >
      {/* Particle dots */}
      {[
        { top: '15%', left: '8%', size: 4 }, { top: '40%', left: '3%', size: 3 },
        { top: '70%', left: '12%', size: 5 }, { top: '20%', right: '10%', size: 3 },
        { top: '55%', right: '5%', size: 4 }, { top: '80%', right: '15%', size: 3 },
      ].map((p, i) => (
        <div
          key={i}
          className="absolute rounded-full hidden lg:block"
          style={{
            top: p.top, left: (p as any).left, right: (p as any).right,
            width: p.size, height: p.size,
            background: 'rgba(0,212,255,0.6)',
            boxShadow: '0 0 8px rgba(0,212,255,0.8)',
            animation: `float ${4 + i * 0.5}s ease-in-out ${i * 0.3}s infinite`,
          }}
        />
      ))}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center py-20">
          {/* Text */}
          <div className="text-center lg:text-left space-y-6">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium tracking-widest fade-in-up"
              style={{ background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.3)', color: '#00d4ff' }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 pulse-glow" />
              CEPAT AMAN TERPERCAYA
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight fade-in-up delay-1">
              <span className="text-white">SHILTZ</span>
              <br />
              <span className="gradient-text glow-cyan">CRYSTAL</span>
            </h1>

            <p className="text-slate-400 text-lg leading-relaxed max-w-lg mx-auto lg:mx-0 fade-in-up delay-2">
              {product.description}
            </p>

            {/* Price */}
            {(() => {
              const hasDiscount = product.originalPrice > 0 && product.originalPrice > product.price
              const discountPct = hasDiscount ? Math.round((1 - product.price / product.originalPrice) * 100) : 0
              return (
                <div className="flex items-center gap-4 justify-center lg:justify-start fade-in-up delay-3">
                  <div>
                    {hasDiscount && (
                      <p className="text-xs text-slate-500 line-through">
                        Rp {product.originalPrice.toLocaleString('id-ID')}
                      </p>
                    )}
                    <p className="text-3xl font-black" style={{ color: '#00d4ff', textShadow: '0 0 20px rgba(0,212,255,0.5)' }}>
                      Rp {product.price.toLocaleString('id-ID')}
                    </p>
                  </div>
                  {hasDiscount && (
                    <div
                      className="px-3 py-1.5 rounded-full text-xs font-bold text-white"
                      style={{ background: 'linear-gradient(135deg,#dc2626,#f97316)' }}
                    >
                      HEMAT {discountPct}%
                    </div>
                  )}
                </div>
              )
            })()}

            {/* CTA */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start fade-in-up delay-4">
              <button onClick={goToCheckout} className="btn-cyber text-white font-bold text-base px-8 py-4 rounded-xl cursor-pointer w-full sm:w-auto">
                Beli Sekarang →
              </button>
              <a href="#testimonials">
                <button className="btn-cyber-outline font-semibold text-base px-8 py-4 rounded-xl cursor-pointer w-full sm:w-auto">
                  Lihat Testimoni
                </button>
              </a>
            </div>

            {/* Trust badges */}
            <div className="flex items-center gap-6 justify-center lg:justify-start text-xs text-slate-500 fade-in-up delay-5">
              {[
                { icon: 'M13 10V3L4 14h7v7l9-11h-7z', label: 'Cepat' },
                { icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z', label: 'Aman' },
                { icon: 'M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z', label: 'Terpercaya' },
              ].map((b, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={b.icon} />
                  </svg>
                  {b.label}
                </span>
              ))}
            </div>
          </div>

          {/* Visual */}
          <div className="flex justify-center fade-in delay-2">
            {product.image ? (
              <div className="relative w-72 h-72 sm:w-80 sm:h-80 mx-auto">
                <div
                  className="absolute inset-0 rounded-full"
                  style={{ background: 'radial-gradient(circle, rgba(0,212,255,0.12) 0%, transparent 70%)' }}
                />
                <div
                  className="absolute inset-4 rounded-3xl overflow-hidden float"
                  style={{ border: '1px solid rgba(0,212,255,0.3)', boxShadow: '0 0 40px rgba(0,212,255,0.2)' }}
                >
                  <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                </div>
              </div>
            ) : (
              <ProductMockup />
            )}
          </div>
        </div>
      </div>

      <div
        className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
        style={{ background: 'linear-gradient(to bottom, transparent, #030712)' }}
      />
    </section>
  )
}

// ─── Testimonials ─────────────────────────────────────────────────────────────
const TESTIMONIALS = [
  {
    name: 'Raka Santoso', role: 'Software Engineer', avatar: 'RS', rating: 5,
    text: 'Produk ini benar-benar mengubah cara kerja saya. Performanya luar biasa dan build quality terasa premium banget. Worth every penny!',
  },
  {
    name: 'Dinda Pratiwi', role: 'Creative Director', avatar: 'DP', rating: 5,
    text: 'Sudah 3 bulan pakai Shiltz Crystal dan sampai sekarang masih impressed. Prosesnya beneran cepat dan timnya responsif banget.',
  },
  {
    name: 'Bima Arjuna', role: 'Startup Founder', avatar: 'BA', rating: 5,
    text: 'Investasi terbaik yang pernah gue lakuin. Customer support-nya juga top, respon dalam hitungan menit. Highly recommended!',
  },
]

function TestimonialsSection() {
  return (
    <section id="testimonials" className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <p className="text-cyan-500 text-sm font-semibold tracking-widest uppercase mb-3">Testimoni</p>
          <h2 className="text-4xl sm:text-5xl font-black text-white mb-4">
            Yang <span className="gradient-text">Mereka Katakan</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Lebih dari 50.000 pelanggan telah merasakan perbedaannya.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <div key={i} className="glass-card p-6 space-y-4">
              <div className="flex gap-1">
                {Array.from({ length: t.rating }).map((_, j) => (
                  <svg key={j} className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="text-slate-300 text-sm leading-relaxed italic">"{t.text}"</p>
              <div className="flex items-center gap-3 pt-2 border-t" style={{ borderColor: 'rgba(0,212,255,0.1)' }}>
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                  style={{ background: 'linear-gradient(135deg,#0891b2,#00d4ff)' }}
                >
                  {t.avatar}
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{t.name}</p>
                  <p className="text-slate-500 text-xs">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-16">
          <button onClick={goToCheckout} className="btn-cyber text-white font-black text-lg px-12 py-5 rounded-2xl cursor-pointer">
            ORDER SEKARANG
          </button>
          <p className="text-slate-600 text-xs mt-3">Stok terbatas — Tersisa hanya 24 unit</p>
        </div>
      </div>
    </section>
  )
}

// ─── Order History ────────────────────────────────────────────────────────────
interface OrderRecord {
  id: string
  productName: string
  quantity: number
  total: number
  walletAddress: string
  createdAt: string
}

function OrderHistorySection() {
  const [orders, setOrders] = useState<OrderRecord[]>([])

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('order_history') || '[]')
      setOrders(stored)
    } catch {}
  }, [])

  if (orders.length === 0) return null

  return (
    <section className="py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="text-cyan-500 text-sm font-semibold tracking-widest uppercase mb-3">Riwayat</p>
          <h2 className="text-3xl sm:text-4xl font-black text-white">
            Order <span className="gradient-text">Kamu</span>
          </h2>
        </div>

        <div className="space-y-3 max-w-2xl mx-auto">
          {orders.map((order) => (
            <div
              key={order.id}
              className="glass-card px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-4">
                <div
                  className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center"
                  style={{ background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.25)' }}
                >
                  <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{order.productName}</p>
                  <p className="text-slate-500 text-xs font-mono mt-0.5">#{order.id} · {order.quantity}x · Rp {order.total.toLocaleString('id-ID')}</p>
                  <p className="text-slate-600 text-xs mt-0.5 font-mono truncate max-w-xs">{order.walletAddress}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span
                  className="px-2.5 py-1 rounded-full text-xs font-semibold"
                  style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.3)', color: '#fbbf24' }}
                >
                  Menunggu Konfirmasi
                </span>
                <p className="text-slate-600 text-xs">{new Date(order.createdAt).toLocaleDateString('id-ID')}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Footer ───────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer className="py-10 border-t" style={{ borderColor: 'rgba(0,212,255,0.1)', background: 'rgba(3,7,18,0.8)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <img src="/kiel_store.png" alt="Shiltz Store" className="w-10 h-10 object-contain" />
          <span
            className="font-bold tracking-widest text-sm"
            style={{
              background: 'linear-gradient(90deg, #fff 0%, #00d4ff 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textShadow: 'none',
              filter: 'drop-shadow(0 0 6px rgba(0,212,255,0.5))',
            }}
          >SHILTZ STORE</span>
        </div>
        <p className="text-slate-600 text-sm">© 2025 Shiltz Store. All rights reserved.</p>
      </div>
    </footer>
  )
}

// ─── WhatsApp Float Button ────────────────────────────────────────────────────
function WhatsAppButton() {
  return (
    <a
      href="https://wa.me/6282255557878"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full flex items-center justify-center transition-transform hover:scale-110"
      style={{ background: '#25D366', boxShadow: '0 4px 20px rgba(37,211,102,0.5)' }}
      aria-label="Hubungi via WhatsApp"
    >
      <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
      </svg>
    </a>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function HomePage() {
  return (
    <div style={{ background: '#030712', minHeight: '100vh' }}>
      <Navbar />
      <HeroSection />
      <TestimonialsSection />
      <OrderHistorySection />
      <Footer />
      <WhatsAppButton />
    </div>
  )
}
