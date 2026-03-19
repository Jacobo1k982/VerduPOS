import { create } from 'zustand'
import type { Branch, Category, Product, CashRegister } from '@/types'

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

export const useAppStore = create<AppState>((set, get) => ({
    currentBranch: null,
    currentCashRegister: null,
    categories: [],
    products: [],
    lowStockProducts: [],
    sidebarOpen: true,
    posMode: 'sale',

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
}))
