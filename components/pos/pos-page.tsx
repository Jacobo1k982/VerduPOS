'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import {
    Search, Plus, Minus, Trash2, CreditCard, Banknote, Smartphone,
    User, Scale, Barcode, X, Loader2, Receipt as ReceiptIcon, CheckCircle,
    ShoppingCart, Percent, MessageSquare, Tag
} from 'lucide-react'
import { usePOSStore } from '@/stores/pos-store'
import { Receipt, type ReceiptData } from './receipt'
import { useAuthStore } from '@/stores/auth-store'
import { toast } from 'sonner'
import { useCurrency } from '@/hooks/use-currency'
import type { Product, Category, Customer, CartItem } from '@/types'

// ── Colones quick-cash bills ──────────────────────────────────────────────
const CRC_BILLS = [1000, 2000, 5000, 10000, 20000, 50000]
const USD_BILLS = [1, 5, 10, 20, 50, 100]

// ── IVA rates available ───────────────────────────────────────────────────
const TAX_RATES = [
    { value: 0,  label: 'Exento (0%)' },
    { value: 1,  label: '1%' },
    { value: 2,  label: '2%' },
    { value: 13, label: '13%' },
]

const PAYMENT_METHODS = [
    { id: 'cash',     label: 'Efectivo',      icon: Banknote,    color: 'bg-green-500' },
    { id: 'card',     label: 'Tarjeta',        icon: CreditCard,  color: 'bg-blue-500'  },
    { id: 'transfer', label: 'Transferencia',  icon: Smartphone,  color: 'bg-purple-500'},
]

// ─────────────────────────────────────────────────────────────────────────
export function POSPage() {
    const { user } = useAuthStore()
    const {
        cart, customer, discountAmount, discountPercent,
        addItem, updateItemQuantity, updateItemWeight,
        updateItemDiscount, updateItemNote,
        removeItem, clearCart,
        setCustomer, setDiscountAmount, setDiscountPercent, setDiscountReason,
        getSubtotal, getTaxBreakdown, getTotalTax, getTotal
    } = usePOSStore()

    const { format: formatMonto, currency } = useCurrency()

    const [products,   setProducts]   = useState<Product[]>([])
    const [categories, setCategories] = useState<Category[]>([])
    const [customers,  setCustomers]  = useState<Customer[]>([])
    const [search,        setSearch]        = useState('')
    const [customerSearch, setCustomerSearch] = useState('')
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
    const [isLoading,     setIsLoading]     = useState(true)
    const [showPayment,   setShowPayment]   = useState(false)
    const [showCustomer,  setShowCustomer]  = useState(false)
    const [showWeight,    setShowWeight]    = useState<Product | null>(null)
    const [showDiscount,  setShowDiscount]  = useState(false)   // whole-sale discount dialog
    const [editingItem,   setEditingItem]   = useState<CartItem | null>(null) // per-item dialog
    const [isProcessing,  setIsProcessing]  = useState(false)
    const [paymentComplete, setPaymentComplete] = useState(false)
    const [weightInput,   setWeightInput]   = useState('')

    // Payment state
    const [paymentMethod, setPaymentMethod] = useState('cash')
    const [cashReceived,  setCashReceived]  = useState('')
    const [sinpeRef,      setSinpeRef]      = useState('')
    const [cardRef,       setCardRef]       = useState('')
    const [receiptData,   setReceiptData]   = useState<ReceiptData | null>(null)
    const [cashRegister,  setCashRegister]  = useState<{ id: string; name: string } | null>(null)
    const [checkingCash,  setCheckingCash]  = useState(true)

    // Temp per-item editing
    const [itemDiscPct,  setItemDiscPct]  = useState('')
    const [itemDiscAmt,  setItemDiscAmt]  = useState('')
    const [itemNote,     setItemNote]     = useState('')

    // Whole-sale discount
    const [saleDiscPct, setSaleDiscPct] = useState('')
    const [saleDiscAmt, setSaleDiscAmt] = useState('')
    const [saleDiscReason, setSaleDiscReason] = useState('')

    // Load data
    useEffect(() => {
        const load = async () => {
            try {
                const [pr, cr, csr, cashr] = await Promise.all([
                    fetch('/api/products?includeStock=true'),
                    fetch('/api/categories'),
                    fetch('/api/customers'),
                    fetch('/api/cash'),
                ])
                const [pd, cd, csd, cashd] = await Promise.all([pr.json(), cr.json(), csr.json(), cashr.json()])
                if (pd.success)   setProducts(pd.data)
                if (cd.success)   setCategories(cd.data)
                if (csd.success)  setCustomers(csd.data)
                if (cashd.success) setCashRegister(cashd.data.openCashRegister ?? null)
            } catch (e) { console.error(e) }
            finally { setIsLoading(false); setCheckingCash(false) }
        }
        load()
    }, [])

    // Filtered products
    const filteredProducts = products.filter(p => {
        const q = search.toLowerCase()
        const matchSearch = !q || p.name.toLowerCase().includes(q) || p.barcode?.includes(q) || p.sku?.toLowerCase().includes(q)
        const matchCat = !selectedCategory || p.categoryId === selectedCategory
        return matchSearch && matchCat && p.isActive
    })

    // Filtered customers
    const filteredCustomers = customers.filter(c => {
        const q = customerSearch.toLowerCase()
        return !q || c.name.toLowerCase().includes(q) || c.phone?.includes(q)
    })

    // Barcode scan
    const handleSearch = (val: string) => {
        setSearch(val)
        if (/^\d{8,13}$/.test(val)) {
            const p = products.find(p => p.barcode === val)
            if (p) { handleAddProduct(p); setSearch('') }
        }
    }

    const handleAddProduct = (p: Product) => {
        if (p.unit === 'kg' || p.unit === 'lb') { setShowWeight(p); setWeightInput('') }
        else addItem(p, 1)
    }

    const handleAddWeighted = () => {
        const w = parseFloat(weightInput)
        if (showWeight && w > 0) { addItem(showWeight, w, w); setShowWeight(null); setWeightInput('') }
    }

    // Open per-item edit dialog
    const openItemEdit = (item: CartItem) => {
        setEditingItem(item)
        setItemDiscPct(item.discountPercent > 0 ? item.discountPercent.toString() : '')
        setItemDiscAmt(item.discountAmount > 0  ? item.discountAmount.toString()  : '')
        setItemNote(item.notes ?? '')
    }

    const saveItemEdit = () => {
        if (!editingItem) return
        updateItemDiscount(editingItem.product.id, parseFloat(itemDiscPct) || 0, parseFloat(itemDiscAmt) || 0)
        updateItemNote(editingItem.product.id, itemNote)
        setEditingItem(null)
    }

    const saveSaleDiscount = () => {
        if (saleDiscPct) setDiscountPercent(parseFloat(saleDiscPct) || 0)
        else             setDiscountAmount(parseFloat(saleDiscAmt)  || 0)
        setDiscountReason(saleDiscReason)
        setShowDiscount(false)
    }

    // Process sale
    const processSale = async () => {
        if (!cart.length) return
        setIsProcessing(true)
        try {
            const total = getTotal()
            const tenderedAmt = paymentMethod === 'cash' ? parseFloat(cashReceived) || total : total
            const changeAmt   = paymentMethod === 'cash' ? Math.max(0, (parseFloat(cashReceived) || 0) - total) : 0

            const saleData = {
                branchId: user?.branchId,
                cashRegisterId: cashRegister?.id,
                customerId: customer?.id,
                items: cart.map(i => ({
                    productId: i.product.id,
                    quantity: i.quantity,
                    unitPrice: i.unitPrice,
                    discountPercent: i.discountPercent,
                    discountAmount: i.discountAmount,
                    weight: i.weight,
                    notes: i.notes,
                    taxRate: i.product.taxRate ?? 0,
                })),
                payments: [{
                    method: paymentMethod,
                    amount: total,
                    tendered: tenderedAmt,
                    change:   changeAmt,
                    sinpeRef: paymentMethod === 'transfer' ? sinpeRef : undefined,
                    reference: paymentMethod === 'card' ? cardRef : undefined,
                }],
                discountAmount,
                discountPercent,
                notes: ''
            }

            const res  = await fetch('/api/sales', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(saleData) })
            const data = await res.json()

            if (data.success) {
                setPaymentComplete(true)
                // Build receipt
                const receipt: ReceiptData = {
                    receiptNumber: data.data?.receiptNumber ?? String(Date.now()).slice(-6),
                    date: new Date(),
                    cashierName: user?.name ?? 'Cajero',
                    companyName: user?.company?.name ?? 'VerduPOS',
                    customerName: customer?.name,
                    items: cart.map(i => ({
                        name: i.product.name,
                        quantity: i.quantity,
                        unit: i.product.unit,
                        unitPrice: i.unitPrice,
                        discount: i.discountAmount + (i.total * i.discountPercent / 100),
                        total: i.total,
                        notes: i.notes,
                    })),
                    subtotal,
                    taxBreakdown: taxGroups,
                    totalTax,
                    discountAmount,
                    total,
                    payments: [{
                        method: paymentMethod,
                        amount: total,
                        tendered: tenderedAmt,
                        change: changeAmt,
                        reference: paymentMethod === 'transfer' ? sinpeRef : paymentMethod === 'card' ? cardRef : undefined,
                    }],
                }
                setReceiptData(receipt)
                setTimeout(() => {
                    clearCart(); setShowPayment(false); setPaymentComplete(false)
                    setCashReceived(''); setPaymentMethod('cash'); setSinpeRef(''); setCardRef('')
                }, 2500)
            } else {
                const msg = data.error ?? 'Error desconocido al procesar la venta'
                console.error('Sale API error:', msg)
                toast.error(msg)
            }
        } catch (e) {
            console.error('Sale error:', e)
            toast.error('Error de conexión al procesar la venta')
        } finally { setIsProcessing(false) }
    }

    const subtotal  = getSubtotal()
    const taxGroups = getTaxBreakdown()
    const totalTax  = getTotalTax()
    const total     = getTotal()
    const change    = paymentMethod === 'cash' ? Math.max(0, (parseFloat(cashReceived) || 0) - total) : 0
    const bills     = currency === 'CRC' ? CRC_BILLS : USD_BILLS

    if (isLoading || checkingCash) return <POSSkeleton />

    // Caja no abierta — bloquear POS
    if (!cashRegister) {
        return (
            <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] gap-6 text-center px-6">
                <div className="h-20 w-20 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                    <svg className="h-10 w-10 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    </svg>
                </div>
                <div>
                    <h2 className="text-2xl font-bold">Caja no abierta</h2>
                    <p className="text-muted-foreground mt-2 max-w-sm">
                        Para realizar ventas primero debés abrir la caja del día.
                        Ir a <strong>Control de Caja</strong> y registrar el saldo inicial.
                    </p>
                </div>
                <a
                    href="/cash"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
                >
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                    Abrir Caja
                </a>
            </div>
        )
    }

    return (
        <div className="h-[calc(100vh-2rem)] flex flex-col lg:flex-row gap-4">

            {/* ── LEFT: Product Grid ─────────────────────────────────────── */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

                {/* Search + barcode */}
                <div className="space-y-3 mb-4">
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar producto o escanear código..."
                                value={search}
                                onChange={e => handleSearch(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <Button variant="outline" size="icon"><Barcode className="h-4 w-4" /></Button>
                    </div>

                    {/* Categories */}
                    <ScrollArea className="whitespace-nowrap pb-1">
                        <div className="flex gap-2">
                            <Button variant={!selectedCategory ? 'default' : 'outline'} size="sm" className="shrink-0" onClick={() => setSelectedCategory(null)}>
                                Todos
                            </Button>
                            {categories.map(cat => (
                                <Button key={cat.id} variant={selectedCategory === cat.id ? 'default' : 'outline'} size="sm"
                                    className="shrink-0" onClick={() => setSelectedCategory(cat.id)}
                                    style={cat.color ? { borderColor: cat.color } : {}}>
                                    {cat.name}
                                </Button>
                            ))}
                        </div>
                    </ScrollArea>
                </div>

                {/* Grid */}
                <ScrollArea className="flex-1">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 pr-2">
                        {filteredProducts.map(p => (
                            <Card key={p.id} className="cursor-pointer hover:shadow-md transition-all hover:scale-[1.02] active:scale-[0.98]" onClick={() => handleAddProduct(p)}>
                                <CardContent className="p-2.5">
                                    <div className="aspect-square rounded-md bg-muted mb-2 flex items-center justify-center overflow-hidden">
                                        {p.image
                                            ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                                            : <span className="text-3xl opacity-20">🥬</span>}
                                    </div>
                                    <p className="font-medium text-xs line-clamp-2 mb-1">{p.name}</p>
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="font-bold text-green-600 text-xs">{formatMonto(p.salePrice)}</span>
                                        <Badge variant="outline" className="text-[10px] px-1">
                                            {p.unit === 'kg' ? '/kg' : p.unit === 'lb' ? '/lb' : 'c/u'}
                                        </Badge>
                                    </div>
                                    {p.trackStock && (
                                        <p className={`text-[10px] mt-0.5 ${(p as any).stock <= p.minStock ? 'text-red-500' : 'text-muted-foreground'}`}>
                                            Stock: {(p as any).stock ?? 0}
                                        </p>
                                    )}
                                    {p.taxRate > 0 && (
                                        <Badge variant="secondary" className="text-[9px] px-1 mt-0.5">IVA {p.taxRate}%</Badge>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                        {filteredProducts.length === 0 && (
                            <div className="col-span-full text-center py-16 text-muted-foreground">
                                <p>No se encontraron productos</p>
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </div>

            {/* ── RIGHT: Cart ───────────────────────────────────────────── */}
            <Card className="w-full lg:w-[400px] flex flex-col border-0 shadow-xl">
                <CardHeader className="border-b pb-3">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-base">Carrito</CardTitle>
                        <div className="flex gap-1">
                            {cart.length > 0 && (
                                <>
                                    <Button variant="ghost" size="sm" onClick={() => setShowDiscount(true)}>
                                        <Percent className="h-3.5 w-3.5 mr-1" />Desc.
                                    </Button>
                                    <Button variant="ghost" size="sm" onClick={clearCart}>
                                        <Trash2 className="h-3.5 w-3.5 mr-1" />Limpiar
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                    {customer && (
                        <div className="flex items-center gap-2 mt-1 px-2 py-1.5 bg-muted rounded-md text-sm">
                            <User className="h-3.5 w-3.5 shrink-0" />
                            <span className="flex-1 truncate">{customer.name}</span>
                            <button onClick={() => setCustomer(null)}><X className="h-3.5 w-3.5" /></button>
                        </div>
                    )}
                </CardHeader>

                <ScrollArea className="flex-1 p-3">
                    {cart.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground py-12">
                            <ShoppingCart className="h-10 w-10 mb-3 opacity-20" />
                            <p className="text-sm">Carrito vacío</p>
                            <p className="text-xs">Toca un producto para agregarlo</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {cart.map(item => (
                                <div key={item.product.id} className="flex gap-2 p-2.5 bg-muted/50 rounded-lg">
                                    {/* Thumbnail */}
                                    <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center overflow-hidden shrink-0">
                                        {item.product.image
                                            ? <img src={item.product.image} alt={item.product.name} className="w-full h-full object-cover" />
                                            : <span className="text-lg opacity-30">🥬</span>}
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-xs truncate">{item.product.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {formatMonto(item.unitPrice)} × {item.quantity}
                                            {(item.product.unit === 'kg' || item.product.unit === 'lb') ? ` ${item.product.unit}` : ''}
                                        </p>
                                        {/* Badges: discount + note */}
                                        <div className="flex gap-1 mt-0.5 flex-wrap">
                                            {(item.discountPercent > 0 || item.discountAmount > 0) && (
                                                <Badge variant="secondary" className="text-[9px] px-1 text-green-700">
                                                    {item.discountPercent > 0 ? `-${item.discountPercent}%` : `-${formatMonto(item.discountAmount)}`}
                                                </Badge>
                                            )}
                                            {item.notes && (
                                                <Badge variant="outline" className="text-[9px] px-1 max-w-[120px] truncate">
                                                    {item.notes}
                                                </Badge>
                                            )}
                                        </div>

                                        {/* Qty controls */}
                                        <div className="flex items-center gap-1.5 mt-1">
                                            <Button variant="outline" size="icon" className="h-5 w-5"
                                                onClick={() => updateItemQuantity(item.product.id, item.quantity - 1)}>
                                                <Minus className="h-2.5 w-2.5" />
                                            </Button>
                                            <span className="text-xs font-medium w-6 text-center">{item.quantity}</span>
                                            <Button variant="outline" size="icon" className="h-5 w-5"
                                                onClick={() => updateItemQuantity(item.product.id, item.quantity + 1)}>
                                                <Plus className="h-2.5 w-2.5" />
                                            </Button>
                                            {/* Edit btn (discount/note) */}
                                            <Button variant="ghost" size="icon" className="h-5 w-5 ml-1" onClick={() => openItemEdit(item)}>
                                                <MessageSquare className="h-2.5 w-2.5" />
                                            </Button>
                                        </div>
                                    </div>

                                    {/* Total + delete */}
                                    <div className="text-right flex flex-col justify-between">
                                        <p className="font-bold text-sm">{formatMonto(item.total)}</p>
                                        <Button variant="ghost" size="icon" className="h-5 w-5 text-red-500"
                                            onClick={() => removeItem(item.product.id)}>
                                            <Trash2 className="h-2.5 w-2.5" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </ScrollArea>

                {/* Totals */}
                <div className="border-t p-3 space-y-1.5">
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span>{formatMonto(subtotal)}</span>
                    </div>

                    {/* Tax breakdown per rate */}
                    {taxGroups.filter(g => g.rate > 0).map(g => (
                        <div key={g.rate} className="flex justify-between text-xs text-muted-foreground">
                            <span>IVA {g.rate}%</span>
                            <span>{formatMonto(g.tax)}</span>
                        </div>
                    ))}

                    {discountAmount > 0 && (
                        <div className="flex justify-between text-sm text-green-600">
                            <span>Descuento</span>
                            <span>-{formatMonto(discountAmount)}</span>
                        </div>
                    )}
                    {discountPercent > 0 && (
                        <div className="flex justify-between text-sm text-green-600">
                            <span>Descuento ({discountPercent}%)</span>
                            <span>-{formatMonto(subtotal * discountPercent / 100)}</span>
                        </div>
                    )}

                    <Separator />
                    <div className="flex justify-between text-lg font-bold">
                        <span>Total</span>
                        <span className="text-green-600">{formatMonto(total)}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                        <Button variant="outline" size="sm" onClick={() => setShowCustomer(true)}>
                            <User className="h-3.5 w-3.5 mr-1.5" />
                            {customer ? 'Cambiar' : 'Cliente'}
                        </Button>
                        <Button size="sm"
                            className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                            disabled={!cart.length || isProcessing}
                            onClick={() => setShowPayment(true)}>
                            {isProcessing ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <CreditCard className="h-3.5 w-3.5 mr-1.5" />}
                            Cobrar
                        </Button>
                    </div>
                </div>
            </Card>

            {/* ══════════════════════════════════════════════════════════ */}
            {/* DIALOG: Per-item discount + note                           */}
            {/* ══════════════════════════════════════════════════════════ */}
            <Dialog open={!!editingItem} onOpenChange={v => !v && setEditingItem(null)}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Tag className="h-4 w-4" />
                            {editingItem?.product.name}
                        </DialogTitle>
                        <DialogDescription>Descuento y nota para este ítem</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label className="text-xs">Descuento %</Label>
                                <Input type="number" placeholder="0" value={itemDiscPct}
                                    onChange={e => { setItemDiscPct(e.target.value); setItemDiscAmt('') }} />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Descuento monto</Label>
                                <Input type="number" placeholder="0" value={itemDiscAmt}
                                    onChange={e => { setItemDiscAmt(e.target.value); setItemDiscPct('') }} />
                            </div>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs flex items-center gap-1"><MessageSquare className="h-3 w-3" />Nota (ej: sin semilla)</Label>
                            <Textarea placeholder="Instrucción especial..." value={itemNote}
                                onChange={e => setItemNote(e.target.value)} rows={2} />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditingItem(null)}>Cancelar</Button>
                        <Button onClick={saveItemEdit}>Guardar</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ══════════════════════════════════════════════════════════ */}
            {/* DIALOG: Whole-sale discount                                */}
            {/* ══════════════════════════════════════════════════════════ */}
            <Dialog open={showDiscount} onOpenChange={setShowDiscount}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2"><Percent className="h-4 w-4" />Descuento en la venta</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label className="text-xs">Porcentaje %</Label>
                                <Input type="number" placeholder="0" value={saleDiscPct}
                                    onChange={e => { setSaleDiscPct(e.target.value); setSaleDiscAmt('') }} />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Monto fijo</Label>
                                <Input type="number" placeholder="0" value={saleDiscAmt}
                                    onChange={e => { setSaleDiscAmt(e.target.value); setSaleDiscPct('') }} />
                            </div>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Motivo (opcional)</Label>
                            <Input placeholder="Ej: cliente frecuente" value={saleDiscReason} onChange={e => setSaleDiscReason(e.target.value)} />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => { setDiscountAmount(0); setDiscountPercent(0); setShowDiscount(false) }}>
                            Quitar descuento
                        </Button>
                        <Button onClick={saveSaleDiscount}>Aplicar</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ══════════════════════════════════════════════════════════ */}
            {/* DIALOG: Payment                                            */}
            {/* ══════════════════════════════════════════════════════════ */}
            <Dialog open={showPayment} onOpenChange={setShowPayment}>
                <DialogContent className="sm:max-w-md">
                    {paymentComplete ? (
                        <div className="flex flex-col items-center justify-center py-10 text-center gap-3">
                            <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                                <CheckCircle className="h-8 w-8 text-green-600" />
                            </div>
                            <h2 className="text-xl font-bold">¡Venta Completada!</h2>
                            <p className="text-muted-foreground">Total: {formatMonto(total)}</p>
                            {paymentMethod === 'cash' && change > 0 && (
                                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg px-6 py-3">
                                    <p className="text-sm text-muted-foreground">Cambio</p>
                                    <p className="text-2xl font-bold text-green-600">{formatMonto(change)}</p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <>
                            <DialogHeader>
                                <DialogTitle>Procesar Pago</DialogTitle>
                                <DialogDescription>
                                    Total: <span className="font-bold text-lg text-green-600">{formatMonto(total)}</span>
                                </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-4">
                                {/* Method selector */}
                                <div className="grid grid-cols-3 gap-2">
                                    {PAYMENT_METHODS.map(m => (
                                        <Button key={m.id} variant={paymentMethod === m.id ? 'default' : 'outline'}
                                            className="flex flex-col h-auto py-3" onClick={() => setPaymentMethod(m.id)}>
                                            <m.icon className="h-5 w-5 mb-1" />
                                            <span className="text-xs">{m.label}</span>
                                        </Button>
                                    ))}
                                </div>

                                {/* Cash input + quick bills */}
                                {paymentMethod === 'cash' && (
                                    <div className="space-y-2">
                                        <Label>Monto recibido</Label>
                                        <Input type="number" value={cashReceived}
                                            onChange={e => setCashReceived(e.target.value)}
                                            placeholder="0" className="text-lg" autoFocus />

                                        {/* Quick bills */}
                                        <div className="grid grid-cols-3 gap-1.5">
                                            {bills.map(b => (
                                                <Button key={b} variant="outline" size="sm"
                                                    className="text-xs py-1"
                                                    onClick={() => setCashReceived(b.toString())}>
                                                    {formatMonto(b)}
                                                </Button>
                                            ))}
                                        </div>

                                        {/* Exact change shortcut */}
                                        <Button variant="ghost" size="sm" className="w-full text-xs"
                                            onClick={() => setCashReceived(total.toString())}>
                                            Monto exacto: {formatMonto(total)}
                                        </Button>

                                        {parseFloat(cashReceived) >= total && (
                                            <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg text-center">
                                                <p className="text-xs text-muted-foreground">Cambio a devolver</p>
                                                <p className="text-2xl font-bold text-green-600">{formatMonto(change)}</p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* SINPE reference */}
                                {paymentMethod === 'transfer' && (
                                    <div className="space-y-1">
                                        <Label className="text-sm">Número de confirmación SINPE</Label>
                                        <Input
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={10}
                                            placeholder="Ej: 1234567890"
                                            value={sinpeRef}
                                            onChange={e => setSinpeRef(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                            className="text-lg tracking-widest"
                                            autoFocus
                                        />
                                        <p className="text-xs text-muted-foreground">10 dígitos del mensaje de texto SINPE</p>
                                        {sinpeRef.length === 10 && (
                                            <p className="text-xs text-green-600 font-medium">✓ Número de confirmación válido</p>
                                        )}
                                    </div>
                                )}

                                {/* Card last 4 digits */}
                                {paymentMethod === 'card' && (
                                    <div className="space-y-1">
                                        <Label className="text-sm">Últimos 4 dígitos de la tarjeta (opcional)</Label>
                                        <Input
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={4}
                                            placeholder="1234"
                                            value={cardRef}
                                            onChange={e => setCardRef(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                            autoFocus
                                        />
                                    </div>
                                )}

                                {/* Tax summary in payment dialog */}
                                {taxGroups.some(g => g.rate > 0) && (
                                    <div className="border rounded-lg p-2 space-y-1 text-xs text-muted-foreground">
                                        <p className="font-medium text-foreground">Desglose IVA</p>
                                        {taxGroups.map(g => (
                                            <div key={g.rate} className="flex justify-between">
                                                <span>{g.rate === 0 ? 'Exento' : `IVA ${g.rate}%`}: base {formatMonto(g.base)}</span>
                                                <span>{formatMonto(g.tax)}</span>
                                            </div>
                                        ))}
                                        <Separator />
                                        <div className="flex justify-between font-medium text-foreground">
                                            <span>Total IVA</span><span>{formatMonto(totalTax)}</span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <DialogFooter>
                                <Button variant="outline" onClick={() => setShowPayment(false)}>Cancelar</Button>
                                <Button className="bg-gradient-to-r from-green-500 to-emerald-600"
                                    onClick={processSale}
                                    disabled={
                                        isProcessing ||
                                        (paymentMethod === 'cash' && parseFloat(cashReceived) < total) ||
                                        (paymentMethod === 'transfer' && sinpeRef.length !== 10)
                                    }>
                                    {isProcessing
                                        ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Procesando...</>
                                        : <><ReceiptIcon className="h-4 w-4 mr-2" />Completar Venta</>
                                    }
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* ══════════════════════════════════════════════════════════ */}
            {/* DIALOG: Weight input                                       */}
            {/* ══════════════════════════════════════════════════════════ */}
            <Dialog open={!!showWeight} onOpenChange={() => setShowWeight(null)}>
                <DialogContent className="sm:max-w-xs">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Scale className="h-5 w-5" />Pesar producto
                        </DialogTitle>
                        <DialogDescription>
                            {showWeight?.name} — {showWeight ? formatMonto(showWeight.salePrice) : ''}/{showWeight?.unit}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2">
                        <Label>Peso ({showWeight?.unit})</Label>
                        <Input type="number" step="0.01" placeholder="0.00" className="text-2xl text-center h-14"
                            value={weightInput} onChange={e => setWeightInput(e.target.value)}
                            autoFocus onKeyDown={e => e.key === 'Enter' && handleAddWeighted()} />
                        {weightInput && parseFloat(weightInput) > 0 && showWeight && (
                            <p className="text-center text-sm font-medium text-green-600">
                                = {formatMonto(parseFloat(weightInput) * showWeight.salePrice)}
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowWeight(null)}>Cancelar</Button>
                        <Button onClick={handleAddWeighted} disabled={!weightInput || parseFloat(weightInput) <= 0}>
                            Agregar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ══════════════════════════════════════════════════════════ */}
            {/* RECEIPT                                                      */}
            {/* ══════════════════════════════════════════════════════════ */}
            {receiptData && (
                <Receipt
                    open={!!receiptData}
                    onClose={() => setReceiptData(null)}
                    data={receiptData}
                />
            )}

            {/* ══════════════════════════════════════════════════════════ */}
            {/* DIALOG: Customer search                                    */}
            {/* ══════════════════════════════════════════════════════════ */}
            <Dialog open={showCustomer} onOpenChange={v => { setShowCustomer(v); if (!v) setCustomerSearch('') }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Seleccionar Cliente</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Buscar por nombre o teléfono..."
                                value={customerSearch} onChange={e => setCustomerSearch(e.target.value)}
                                className="pl-10" autoFocus />
                        </div>
                        <ScrollArea className="h-[300px]">
                            <div className="space-y-1">
                                <Button variant="ghost" className="w-full justify-start text-sm"
                                    onClick={() => { setCustomer(null); setShowCustomer(false); setCustomerSearch('') }}>
                                    <User className="h-4 w-4 mr-2 opacity-50" />
                                    Cliente General
                                </Button>
                                {filteredCustomers.map(c => (
                                    <Button key={c.id} variant="ghost" className="w-full justify-start"
                                        onClick={() => { setCustomer(c); setShowCustomer(false); setCustomerSearch('') }}>
                                        <User className="h-4 w-4 mr-2" />
                                        <div className="text-left">
                                            <p className="text-sm font-medium">{c.name}</p>
                                            {c.phone && <p className="text-xs text-muted-foreground">{c.phone}</p>}
                                        </div>
                                    </Button>
                                ))}
                                {filteredCustomers.length === 0 && customerSearch && (
                                    <p className="text-center text-sm text-muted-foreground py-4">Sin resultados para &quot;{customerSearch}&quot;</p>
                                )}
                            </div>
                        </ScrollArea>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}

// ── Skeleton ──────────────────────────────────────────────────────────────
function POSSkeleton() {
    return (
        <div className="h-[calc(100vh-2rem)] flex gap-4">
            <div className="flex-1 space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <div className="grid grid-cols-4 gap-3">
                    {[...Array(12)].map((_, i) => <Skeleton key={i} className="h-36" />)}
                </div>
            </div>
            <Skeleton className="w-[400px]" />
        </div>
    )
}

