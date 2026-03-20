import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Product, Customer, CartItem } from '@/types'

interface POSState {
    cart: CartItem[]
    customer: Customer | null
    discountAmount: number
    discountPercent: number
    discountReason: string
    notes: string

    // Cart actions
    addItem: (product: Product, quantity?: number, weight?: number) => void
    updateItemQuantity: (productId: string, quantity: number) => void
    updateItemWeight: (productId: string, weight: number) => void
    updateItemDiscount: (productId: string, percent: number, amount: number) => void
    updateItemNote: (productId: string, note: string) => void
    removeItem: (productId: string) => void
    clearCart: () => void

    // Customer
    setCustomer: (customer: Customer | null) => void

    // Discount (whole sale)
    setDiscountAmount: (amount: number) => void
    setDiscountPercent: (percent: number) => void
    setDiscountReason: (reason: string) => void

    // Notes
    setNotes: (notes: string) => void

    // Computed
    getSubtotal: () => number
    getTaxBreakdown: () => { rate: number; base: number; tax: number }[]
    getTotalTax: () => number
    getTotal: () => number
}

export const usePOSStore = create<POSState>()(
    persist(
        (set, get) => ({
            cart: [],
            customer: null,
            discountAmount: 0,
            discountPercent: 0,
            discountReason: '',
            notes: '',

            addItem: (product, quantity = 1, weight) => {
                const cart = get().cart
                const existing = cart.find(i => i.product.id === product.id)

                if (existing) {
                    set({
                        cart: cart.map(i =>
                            i.product.id === product.id
                                ? { ...i, quantity: i.quantity + quantity, total: calcTotal(product, i.quantity + quantity, weight ?? i.weight, i.discountPercent, i.discountAmount) }
                                : i
                        )
                    })
                } else {
                    const newItem: CartItem = {
                        product,
                        quantity,
                        unitPrice: product.salePrice,
                        discountPercent: 0,
                        discountAmount: 0,
                        weight,
                        notes: '',
                        total: calcTotal(product, quantity, weight, 0, 0)
                    }
                    set({ cart: [...cart, newItem] })
                }
            },

            updateItemQuantity: (productId, quantity) => {
                const cart = get().cart
                if (quantity <= 0) {
                    set({ cart: cart.filter(i => i.product.id !== productId) })
                } else {
                    set({
                        cart: cart.map(i =>
                            i.product.id === productId
                                ? { ...i, quantity, total: calcTotal(i.product, quantity, i.weight, i.discountPercent, i.discountAmount) }
                                : i
                        )
                    })
                }
            },

            updateItemWeight: (productId, weight) => {
                set({
                    cart: get().cart.map(i =>
                        i.product.id === productId
                            ? { ...i, weight, quantity: weight, total: calcTotal(i.product, weight, weight, i.discountPercent, i.discountAmount) }
                            : i
                    )
                })
            },

            updateItemDiscount: (productId, percent, amount) => {
                set({
                    cart: get().cart.map(i =>
                        i.product.id === productId
                            ? { ...i, discountPercent: percent, discountAmount: amount, total: calcTotal(i.product, i.quantity, i.weight, percent, amount) }
                            : i
                    )
                })
            },

            updateItemNote: (productId, note) => {
                set({
                    cart: get().cart.map(i =>
                        i.product.id === productId ? { ...i, notes: note } : i
                    )
                })
            },

            removeItem: (productId) => set({ cart: get().cart.filter(i => i.product.id !== productId) }),

            clearCart: () => set({ cart: [], customer: null, discountAmount: 0, discountPercent: 0, discountReason: '', notes: '' }),

            setCustomer: (customer) => set({ customer }),
            setDiscountAmount: (amount) => set({ discountAmount: amount, discountPercent: 0 }),
            setDiscountPercent: (percent) => set({ discountPercent: percent, discountAmount: 0 }),
            setDiscountReason: (reason) => set({ discountReason: reason }),
            setNotes: (notes) => set({ notes }),

            getSubtotal: () => {
                const { cart, discountPercent } = get()
                const raw = cart.reduce((s, i) => s + i.total, 0)
                return discountPercent > 0 ? raw * (1 - discountPercent / 100) : raw
            },

            // Returns tax grouped by rate, base is the taxable amount for that rate
            getTaxBreakdown: () => {
                const { cart, discountAmount, discountPercent } = get()
                const subtotal = cart.reduce((s, i) => s + i.total, 0)
                const discFactor = discountPercent > 0 ? (1 - discountPercent / 100) : 1
                // proportional discount amount per item
                const totalBeforeDisc = subtotal || 1

                const groups: Record<number, number> = {}
                for (const item of cart) {
                    const rate = item.product.taxRate ?? 0
                    const itemBase = item.total * discFactor - (discountAmount * (item.total / totalBeforeDisc))
                    groups[rate] = (groups[rate] ?? 0) + Math.max(0, itemBase)
                }
                return Object.entries(groups).map(([rate, base]) => ({
                    rate: Number(rate),
                    base: Math.round(base * 100) / 100,
                    tax: Math.round(base * (Number(rate) / 100) * 100) / 100
                }))
            },

            getTotalTax: () => get().getTaxBreakdown().reduce((s, g) => s + g.tax, 0),

            getTotal: () => {
                const { discountAmount } = get()
                const subtotal = get().getSubtotal()
                const tax = get().getTotalTax()
                return Math.round((subtotal - discountAmount + tax) * 100) / 100
            }
        }),
        {
            name: 'pos-cart-storage',
            partialize: (state) => ({
                cart: state.cart,
                customer: state.customer,
                discountAmount: state.discountAmount,
                discountPercent: state.discountPercent,
                notes: state.notes
            })
        }
    )
)

function calcTotal(product: Product, quantity: number, weight?: number, discountPercent = 0, discountAmount = 0): number {
    let base = (weight && (product.unit === 'kg' || product.unit === 'lb'))
        ? weight * product.salePrice
        : quantity * product.salePrice
    if (discountPercent > 0) base *= (1 - discountPercent / 100)
    base -= discountAmount
    return Math.round(Math.max(0, base) * 100) / 100
}
