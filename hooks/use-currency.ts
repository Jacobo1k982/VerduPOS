// ==========================================
// HOOK DE MONEDA
// Acceso reactivo a la moneda activa del sistema
// ==========================================

import { useAppStore } from '@/stores/app-store'
import { formatCurrency, getCurrencySymbol, type CurrencyCode } from '@/lib/currency'

export function useCurrency() {
    const currency = useAppStore((s) => s.currency)

    return {
        currency,
        /** Formatea un número como moneda activa. Ej: format(1500) => '₡1.500' */
        format: (amount: number) => formatCurrency(amount, currency),
        /** Símbolo de la moneda activa. Ej: '₡' o '$' */
        symbol: getCurrencySymbol(currency),
    }
}

export type { CurrencyCode }
