'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'

export interface Product {
  name: string
  tagline: string
  price: number
  originalPrice: number
  description: string
  image: string | null
  va: {
    bca: string
    bri: string
    mandiri: string
    merchantName: string
  }
}

const DEFAULT_PRODUCT: Product = {
  name: 'SHILTZ',
  tagline: 'Beyond Performance. Beyond Limits.',
  price: 1299000,
  originalPrice: 1899000,
  description: 'Solusi premium generasi terbaru yang dirancang untuk para profesional modern.',
  image: null,
  va: { bca: '', bri: '', mandiri: '', merchantName: '' },
}

interface CartContextType {
  product: Product
  quantity: number
  setQuantity: (qty: number) => void
  total: number
  loading: boolean
  stock: number | null
  refreshProduct: () => void
}

const CartContext = createContext<CartContextType | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [product, setProduct] = useState<Product>(DEFAULT_PRODUCT)
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [stock, setStock] = useState<number | null>(null)

  const fetchProduct = () => {
    setLoading(true)
    fetch('/api/product')
      .then((r) => r.json())
      .then((data) => {
        setProduct({ ...DEFAULT_PRODUCT, ...data, va: { ...DEFAULT_PRODUCT.va, ...data.va } })
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  const fetchStock = () => {
    fetch('/api/stock')
      .then((r) => r.json())
      .then((data) => {
        if (typeof data.stock === 'number') setStock(data.stock)
      })
      .catch(() => {})
  }

  useEffect(() => {
    fetchProduct()
    fetchStock()
  }, [])

  const clampedSet = (qty: number) => {
    const max = stock !== null ? stock : 99999
    const n = Math.max(1, Math.min(max, qty))
    setQuantity(n)
  }

  return (
    <CartContext.Provider
      value={{ product, quantity, setQuantity: clampedSet, total: product.price * quantity, loading, stock, refreshProduct: fetchProduct }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
