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
    removeItem: (productId: string) => void
    clearCart: () => void

    // Customer
    setCustomer: (customer: Customer | null) => void

    // Discount
    setDiscountAmount: (amount: number) => void
    setDiscountPercent: (percent: number) => void
    setDiscountReason: (reason: string) => void

    // Notes
    setNotes: (notes: string) => void

    // Computed
    getSubtotal: () => number
    getTaxAmount: (taxRate: number) => number
    getTotal: (taxRate: number) => number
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
                const existingItem = cart.find(item => item.product.id === product.id)

                if (existingItem) {
                    set({
                        cart: cart.map(item =>
                            item.product.id === product.id
                                ? {
                                    ...item,
                                    quantity: item.quantity + quantity,
                                    weight: weight ?? item.weight,
                                    total: calculateItemTotal(product, item.quantity + quantity, weight ?? item.weight, 0, 0)
                                }
                                : item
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
                        total: calculateItemTotal(product, quantity, weight, 0, 0)
                    }
                    set({ cart: [...cart, newItem] })
                }
            },

            updateItemQuantity: (productId, quantity) => {
                const cart = get().cart
                const item = cart.find(i => i.product.id === productId)
                if (!item) return

                if (quantity <= 0) {
                    set({ cart: cart.filter(i => i.product.id !== productId) })
                } else {
                    set({
                        cart: cart.map(i =>
                            i.product.id === productId
                                ? {
                                    ...i,
                                    quantity,
                                    total: calculateItemTotal(i.product, quantity, i.weight, i.discountPercent, i.discountAmount)
                                }
                                : i
                        )
                    })
                }
            },

            updateItemWeight: (productId, weight) => {
                const cart = get().cart
                set({
                    cart: cart.map(i =>
                        i.product.id === productId
                            ? {
                                ...i,
                                weight,
                                quantity: weight,
                                total: calculateItemTotal(i.product, weight, weight, i.discountPercent, i.discountAmount)
                            }
                            : i
                    )
                })
            },

            removeItem: (productId) => {
                set({ cart: get().cart.filter(item => item.product.id !== productId) })
            },

            clearCart: () => {
                set({
                    cart: [],
                    customer: null,
                    discountAmount: 0,
                    discountPercent: 0,
                    discountReason: '',
                    notes: ''
                })
            },

            setCustomer: (customer) => set({ customer }),

            setDiscountAmount: (amount) => set({ discountAmount: amount, discountPercent: 0 }),
            setDiscountPercent: (percent) => set({ discountPercent: percent, discountAmount: 0 }),
            setDiscountReason: (reason) => set({ discountReason: reason }),

            setNotes: (notes) => set({ notes }),

            getSubtotal: () => {
                const { cart, discountPercent } = get()
                const subtotal = cart.reduce((sum, item) => sum + item.total, 0)
                if (discountPercent > 0) {
                    return subtotal * (1 - discountPercent / 100)
                }
                return subtotal
            },

            getTaxAmount: (taxRate) => {
                const subtotal = get().getSubtotal()
                const { discountAmount } = get()
                return ((subtotal - discountAmount) * taxRate) / 100
            },

            getTotal: (taxRate) => {
                const subtotal = get().getSubtotal()
                const { discountAmount } = get()
                const tax = get().getTaxAmount(taxRate)
                return subtotal - discountAmount + tax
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

// Helper function to calculate item total
function calculateItemTotal(
    product: Product,
    quantity: number,
    weight?: number,
    discountPercent: number = 0,
    discountAmount: number = 0
): number {
    let baseTotal = quantity * product.salePrice

    // For weight-based products
    if (weight && (product.unit === 'kg' || product.unit === 'lb')) {
        baseTotal = weight * product.salePrice
    }

    // Apply discount
    if (discountPercent > 0) {
        baseTotal = baseTotal * (1 - discountPercent / 100)
    }

    baseTotal = baseTotal - discountAmount

    return Math.round(baseTotal * 100) / 100
}
