import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Branch, Category, Product, CashRegister } from '@/types'
import type { CurrencyCode } from '@/lib/currency'

interface AppState {
    // Current context
    currentBranch: Branch | null
    currentCashRegister: CashRegister | null

    // Cached data
    categories: Category[]
    products: Product[]
    lowStockProducts: Product[]

    // UI State
    sidebarOpen: boolean
    posMode: 'sale' | 'return'

    // Currency
    currency: CurrencyCode
    setCurrency: (currency: CurrencyCode) => void

    // Actions
    setCurrentBranch: (branch: Branch | null) => void
    setCurrentCashRegister: (cashRegister: CashRegister | null) => void
    setCategories: (categories: Category[]) => void
    setProducts: (products: Product[]) => void
    setLowStockProducts: (products: Product[]) => void
    setSidebarOpen: (open: boolean) => void
    setPosMode: (mode: 'sale' | 'return') => void

    // Product helpers
    getProductById: (id: string) => Product | undefined
    getProductByBarcode: (barcode: string) => Product | undefined
    getProductsByCategory: (categoryId: string) => Product[]
}

export const useAppStore = create<AppState>()(
    persist(
        (set, get) => ({
            currentBranch: null,
            currentCashRegister: null,
            categories: [],
            products: [],
            lowStockProducts: [],
            sidebarOpen: true,
            posMode: 'sale',

            // Default: Colón costarricense
            currency: 'CRC',
            setCurrency: (currency) => set({ currency }),

            setCurrentBranch: (branch) => set({ currentBranch: branch }),
            setCurrentCashRegister: (cashRegister) => set({ currentCashRegister: cashRegister }),
            setCategories: (categories) => set({ categories }),
            setProducts: (products) => set({ products }),
            setLowStockProducts: (products) => set({ lowStockProducts: products }),
            setSidebarOpen: (open) => set({ sidebarOpen: open }),
            setPosMode: (mode) => set({ posMode: mode }),

            getProductById: (id) => get().products.find(p => p.id === id),
            getProductByBarcode: (barcode) => get().products.find(p => p.barcode === barcode),
            getProductsByCategory: (categoryId) => get().products.filter(p => p.categoryId === categoryId),
        }),
        {
            name: 'verdupos-app',
            // Solo persiste la moneda seleccionada (no datos de sesión)
            partialize: (state) => ({ currency: state.currency }),
            // Si el valor persistido no es válido, usa CRC
            onRehydrateStorage: () => (state) => {
                if (state && !(['CRC', 'USD'] as const).includes(state.currency)) {
                    state.currency = 'CRC'
                }
            },
        }
    )
)
