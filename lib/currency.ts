// ==========================================
// UTILIDADES DE MONEDA
// Soporte para CRC (Colón) y USD (Dólar)
// ==========================================

export type CurrencyCode = 'CRC' | 'USD'

export interface CurrencyConfig {
    code: CurrencyCode
    symbol: string
    locale: string
    decimals: number
    label: string
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
    CRC: {
        code: 'CRC',
        symbol: '₡',
        locale: 'es-CR',
        decimals: 0,
        label: 'Colón costarricense',
    },
    USD: {
        code: 'USD',
        symbol: '$',
        locale: 'en-US',
        decimals: 2,
        label: 'Dólar estadounidense',
    },
}

/**
 * Formatea un número como moneda según el código dado.
 * Ej: formatCurrency(1500, 'CRC') => '₡1.500'
 *     formatCurrency(9.99, 'USD') => '$9.99'
 */
export function formatCurrency(amount: number | null | undefined, currency: CurrencyCode): string {
    const cfg = CURRENCIES[currency]
    const safe = amount ?? 0
    const formatted = safe.toLocaleString(cfg.locale, {
        minimumFractionDigits: cfg.decimals,
        maximumFractionDigits: cfg.decimals,
    })
    return `${cfg.symbol}${formatted}`
}

/**
 * Devuelve el símbolo de la moneda.
 */
export function getCurrencySymbol(currency: CurrencyCode): string {
    return CURRENCIES[currency].symbol
}
