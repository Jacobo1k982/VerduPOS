'use client'

import { useEffect, useState, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import {
    Search,
    Plus,
    Minus,
    Trash2,
    CreditCard,
    Banknote,
    Smartphone,
    User,
    Scale,
    Barcode,
    X,
    Loader2,
    Receipt,
    CheckCircle,
    Clock
} from 'lucide-react'
import { usePOSStore } from '@/stores/pos-store'
import { useAuthStore } from '@/stores/auth-store'
import type { Product, Category, Customer } from '@/types'

const PAYMENT_METHODS = [
    { id: 'cash', label: 'Efectivo', icon: Banknote, color: 'bg-green-500' },
    { id: 'card', label: 'Tarjeta', icon: CreditCard, color: 'bg-blue-500' },
    { id: 'transfer', label: 'Transferencia', icon: Smartphone, color: 'bg-purple-500' },
]

export function POSPage() {
    const { user } = useAuthStore()
    const {
        cart,
        customer,
        discountAmount,
        discountPercent,
        addItem,
        updateItemQuantity,
        updateItemWeight,
        removeItem,
        clearCart,
        setCustomer,
        setDiscountAmount,
        getSubtotal,
        getTotal,
        getTaxAmount
    } = usePOSStore()

    const [products, setProducts] = useState<Product[]>([])
    const [categories, setCategories] = useState<Category[]>([])
    const [customers, setCustomers] = useState<Customer[]>([])
    const [search, setSearch] = useState('')
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [showPayment, setShowPayment] = useState(false)
    const [showCustomer, setShowCustomer] = useState(false)
    const [showWeight, setShowWeight] = useState<Product | null>(null)
    const [isProcessing, setIsProcessing] = useState(false)
    const [paymentComplete, setPaymentComplete] = useState(false)

    // Payment state
    const [paymentMethod, setPaymentMethod] = useState('cash')
    const [cashReceived, setCashReceived] = useState('')
    const [paymentStatus, setPaymentStatus] = useState<'pending' | 'processing' | 'complete'>('pending')

    // Load data
    useEffect(() => {
        const loadData = async () => {
            try {
                const [productsRes, categoriesRes, customersRes] = await Promise.all([
                    fetch('/api/products?includeStock=true'),
                    fetch('/api/categories'),
                    fetch('/api/customers')
                ])

                const productsData = await productsRes.json()
                const categoriesData = await categoriesRes.json()
                const customersData = await customersRes.json()

                if (productsData.success) setProducts(productsData.data)
                if (categoriesData.success) setCategories(categoriesData.data)
                if (customersData.success) setCustomers(customersData.data)
            } catch (error) {
                console.error('Error loading data:', error)
            } finally {
                setIsLoading(false)
            }
        }

        loadData()
    }, [])

    // Filter products
    const filteredProducts = products.filter(p => {
        const matchesSearch = search
            ? p.name.toLowerCase().includes(search.toLowerCase()) ||
            p.barcode?.includes(search) ||
            p.sku?.toLowerCase().includes(search.toLowerCase())
            : true
        const matchesCategory = selectedCategory ? p.categoryId === selectedCategory : true
        return matchesSearch && matchesCategory && p.isActive
    })

    // Handle barcode scan
    const handleBarcodeScan = useCallback((barcode: string) => {
        const product = products.find(p => p.barcode === barcode)
        if (product) {
            if (product.unit === 'kg' || product.unit === 'lb') {
                setShowWeight(product)
            } else {
                addItem(product, 1)
            }
        }
    }, [products, addItem])

    // Add product to cart
    const handleAddProduct = (product: Product) => {
        if (product.unit === 'kg' || product.unit === 'lb') {
            setShowWeight(product)
        } else {
            addItem(product, 1)
        }
    }

    // Process sale
    const processSale = async () => {
        if (cart.length === 0) return

        setIsProcessing(true)
        setPaymentStatus('processing')

        try {
            const subtotal = getSubtotal()
            const total = getTotal(user?.company?.taxRate || 16)
            const tax = getTaxAmount(user?.company?.taxRate || 16)

            const saleData = {
                branchId: user?.branchId,
                customerId: customer?.id,
                items: cart.map(item => ({
                    productId: item.product.id,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    discountPercent: item.discountPercent,
                    discountAmount: item.discountAmount,
                    weight: item.weight,
                    notes: item.notes
                })),
                payments: [{
                    method: paymentMethod,
                    amount: total,
                    tendered: paymentMethod === 'cash' ? parseFloat(cashReceived) || total : total,
                    change: paymentMethod === 'cash' ? Math.max(0, (parseFloat(cashReceived) || 0) - total) : 0
                }],
                discountAmount,
                notes: ''
            }

            const response = await fetch('/api/sales', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(saleData)
            })

            const data = await response.json()

            if (data.success) {
                setPaymentStatus('complete')
                setPaymentComplete(true)

                // Reset after a delay
                setTimeout(() => {
                    clearCart()
                    setShowPayment(false)
                    setPaymentComplete(false)
                    setPaymentStatus('pending')
                    setCashReceived('')
                    setPaymentMethod('cash')
                }, 2000)
            } else {
                throw new Error(data.error)
            }
        } catch (error) {
            console.error('Sale error:', error)
            setPaymentStatus('pending')
        } finally {
            setIsProcessing(false)
        }
    }

    const subtotal = getSubtotal()
    const tax = getTaxAmount(user?.company?.taxRate || 16)
    const total = getTotal(user?.company?.taxRate || 16)
    const change = paymentMethod === 'cash' ? Math.max(0, (parseFloat(cashReceived) || 0) - total) : 0

    if (isLoading) {
        return <POSSkeleton />
    }

    return (
        <div className="h-[calc(100vh-2rem)] flex flex-col lg:flex-row gap-4">
            {/* Products Section */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Search and Categories */}
                <div className="space-y-4 mb-4">
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar producto o escanear código..."
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value)
                                    // Check if it looks like a barcode (all digits, specific length)
                                    if (/^\d{8,13}$/.test(e.target.value)) {
                                        handleBarcodeScan(e.target.value)
                                        setSearch('')
                                    }
                                }}
                                className="pl-10"
                            />
                        </div>
                        <Button variant="outline" size="icon" onClick={() => { }}>
                            <Barcode className="h-4 w-4" />
                        </Button>
                    </div>

                    {/* Categories */}
                    <ScrollArea className="whitespace-nowrap pb-2">
                        <div className="flex gap-2">
                            <Button
                                variant={selectedCategory === null ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setSelectedCategory(null)}
                                className="shrink-0"
                            >
                                Todos
                            </Button>
                            {categories.map((category) => (
                                <Button
                                    key={category.id}
                                    variant={selectedCategory === category.id ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => setSelectedCategory(category.id)}
                                    className="shrink-0"
                                    style={category.color ? { borderColor: category.color } : {}}
                                >
                                    {category.name}
                                </Button>
                            ))}
                        </div>
                    </ScrollArea>
                </div>

                {/* Products Grid */}
                <ScrollArea className="flex-1">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                        {filteredProducts.map((product) => (
                            <Card
                                key={product.id}
                                className="cursor-pointer hover:shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
                                onClick={() => handleAddProduct(product)}
                            >
                                <CardContent className="p-3">
                                    <div className="aspect-square rounded-lg bg-muted mb-2 flex items-center justify-center overflow-hidden">
                                        {product.image ? (
                                            <img
                                                src={product.image}
                                                alt={product.name}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <span className="text-4xl opacity-20">🥬</span>
                                        )}
                                    </div>
                                    <div className="space-y-1">
                                        <p className="font-medium text-sm line-clamp-2">{product.name}</p>
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-green-600">
                                                ${product.salePrice.toFixed(2)}
                                            </span>
                                            <Badge variant="outline" className="text-xs">
                                                {product.unit === 'kg' ? '/kg' : product.unit === 'lb' ? '/lb' : 'c/u'}
                                            </Badge>
                                        </div>
                                        {product.stock !== undefined && product.trackStock && (
                                            <p className={`text-xs ${product.stock <= product.minStock ? 'text-red-500' : 'text-muted-foreground'}`}>
                                                Stock: {product.stock}
                                            </p>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </ScrollArea>
            </div>

            {/* Cart Section */}
            <Card className="w-full lg:w-[400px] flex flex-col border-0 shadow-xl">
                <CardHeader className="border-b">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">Carrito</CardTitle>
                        {cart.length > 0 && (
                            <Button variant="ghost" size="sm" onClick={clearCart}>
                                <Trash2 className="h-4 w-4 mr-1" />
                                Limpiar
                            </Button>
                        )}
                    </div>
                    {customer && (
                        <div className="flex items-center gap-2 mt-2 p-2 bg-muted rounded-lg">
                            <User className="h-4 w-4" />
                            <span className="text-sm">{customer.name}</span>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="ml-auto h-6 w-6 p-0"
                                onClick={() => setCustomer(null)}
                            >
                                <X className="h-3 w-3" />
                            </Button>
                        </div>
                    )}
                </CardHeader>

                <ScrollArea className="flex-1 p-4">
                    {cart.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                            <ShoppingCart className="h-12 w-12 mb-4 opacity-20" />
                            <p>Carrito vacío</p>
                            <p className="text-sm">Toca un producto para agregarlo</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {cart.map((item) => (
                                <div
                                    key={item.product.id}
                                    className="flex gap-3 p-3 bg-muted/50 rounded-lg"
                                >
                                    <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center overflow-hidden">
                                        {item.product.image ? (
                                            <img src={item.product.image} alt={item.product.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-xl opacity-30">🥬</span>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-sm truncate">{item.product.name}</p>
                                        <p className="text-sm text-muted-foreground">
                                            ${item.unitPrice.toFixed(2)} x {item.quantity}
                                            {item.product.unit === 'kg' || item.product.unit === 'lb' ? ` ${item.product.unit}` : ''}
                                        </p>
                                        <div className="flex items-center gap-2 mt-1">
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-6 w-6"
                                                onClick={() => updateItemQuantity(item.product.id, item.quantity - 1)}
                                            >
                                                <Minus className="h-3 w-3" />
                                            </Button>
                                            <span className="text-sm font-medium w-8 text-center">{item.quantity}</span>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-6 w-6"
                                                onClick={() => updateItemQuantity(item.product.id, item.quantity + 1)}
                                            >
                                                <Plus className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-bold">${item.total.toFixed(2)}</p>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-6 text-red-500 hover:text-red-600"
                                            onClick={() => removeItem(item.product.id)}
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </ScrollArea>

                {/* Totals */}
                <div className="border-t p-4 space-y-3">
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span>${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">IVA ({user?.company?.taxRate || 16}%)</span>
                        <span>${tax.toFixed(2)}</span>
                    </div>
                    {discountAmount > 0 && (
                        <div className="flex justify-between text-sm text-green-600">
                            <span>Descuento</span>
                            <span>-${discountAmount.toFixed(2)}</span>
                        </div>
                    )}
                    <Separator />
                    <div className="flex justify-between text-xl font-bold">
                        <span>Total</span>
                        <span className="text-green-600">${total.toFixed(2)}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <Button variant="outline" onClick={() => setShowCustomer(true)}>
                            <User className="h-4 w-4 mr-2" />
                            {customer ? 'Cambiar' : 'Cliente'}
                        </Button>
                        <Button
                            className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                            disabled={cart.length === 0 || isProcessing}
                            onClick={() => setShowPayment(true)}
                        >
                            {isProcessing ? (
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                                <CreditCard className="h-4 w-4 mr-2" />
                            )}
                            Cobrar
                        </Button>
                    </div>
                </div>
            </Card>

            {/* Payment Dialog */}
            <Dialog open={showPayment} onOpenChange={setShowPayment}>
                <DialogContent className="sm:max-w-md">
                    {paymentComplete ? (
                        <div className="flex flex-col items-center justify-center py-8 text-center">
                            <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
                                <CheckCircle className="h-8 w-8 text-green-600" />
                            </div>
                            <h2 className="text-xl font-bold">¡Venta Completada!</h2>
                            <p className="text-muted-foreground mt-1">Total: ${total.toFixed(2)}</p>
                            {paymentMethod === 'cash' && change > 0 && (
                                <p className="text-lg font-bold mt-2">Cambio: ${change.toFixed(2)}</p>
                            )}
                        </div>
                    ) : (
                        <>
                            <DialogHeader>
                                <DialogTitle>Procesar Pago</DialogTitle>
                                <DialogDescription>
                                    Total a cobrar: <span className="font-bold text-lg text-green-600">${total.toFixed(2)}</span>
                                </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-4">
                                {/* Payment Method */}
                                <div className="grid grid-cols-3 gap-2">
                                    {PAYMENT_METHODS.map((method) => {
                                        const Icon = method.icon
                                        return (
                                            <Button
                                                key={method.id}
                                                variant={paymentMethod === method.id ? 'default' : 'outline'}
                                                className="flex flex-col h-auto py-3"
                                                onClick={() => setPaymentMethod(method.id)}
                                            >
                                                <Icon className="h-5 w-5 mb-1" />
                                                <span className="text-xs">{method.label}</span>
                                            </Button>
                                        )
                                    })}
                                </div>

                                {/* Cash Input */}
                                {paymentMethod === 'cash' && (
                                    <div className="space-y-2">
                                        <Label>Monto Recibido</Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            value={cashReceived}
                                            onChange={(e) => setCashReceived(e.target.value)}
                                            placeholder="0.00"
                                            className="text-lg"
                                        />
                                        <div className="flex gap-2 flex-wrap">
                                            {[50, 100, 200, 500, 1000].map((amount) => (
                                                <Button
                                                    key={amount}
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setCashReceived(amount.toString())}
                                                >
                                                    ${amount}
                                                </Button>
                                            ))}
                                        </div>
                                        {parseFloat(cashReceived) >= total && (
                                            <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg text-center">
                                                <p className="text-sm text-muted-foreground">Cambio</p>
                                                <p className="text-2xl font-bold text-green-600">${change.toFixed(2)}</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <DialogFooter>
                                <Button variant="outline" onClick={() => setShowPayment(false)}>
                                    Cancelar
                                </Button>
                                <Button
                                    className="bg-gradient-to-r from-green-500 to-emerald-600"
                                    onClick={processSale}
                                    disabled={isProcessing || (paymentMethod === 'cash' && parseFloat(cashReceived) < total)}
                                >
                                    {isProcessing ? (
                                        <>
                                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                            Procesando...
                                        </>
                                    ) : (
                                        <>
                                            <Receipt className="h-4 w-4 mr-2" />
                                            Completar Venta
                                        </>
                                    )}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* Weight Dialog */}
            <Dialog open={!!showWeight} onOpenChange={() => setShowWeight(null)}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Scale className="h-5 w-5" />
                            Pesar Producto
                        </DialogTitle>
                        <DialogDescription>
                            {showWeight?.name} - ${showWeight?.salePrice.toFixed(2)}/{showWeight?.unit}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label>Peso ({showWeight?.unit})</Label>
                            <Input
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                className="text-xl text-center"
                                onChange={(e) => {
                                    const weight = parseFloat(e.target.value)
                                    if (showWeight && weight > 0) {
                                        updateItemWeight(showWeight.id, weight)
                                    }
                                }}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowWeight(null)}>
                            Cancelar
                        </Button>
                        <Button
                            className="bg-gradient-to-r from-green-500 to-emerald-600"
                            onClick={() => {
                                if (showWeight) {
                                    addItem(showWeight, 1, 1) // Will be updated by weight
                                    setShowWeight(null)
                                }
                            }}
                        >
                            Agregar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Customer Dialog */}
            <Dialog open={showCustomer} onOpenChange={setShowCustomer}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Seleccionar Cliente</DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4">
                        <Input placeholder="Buscar cliente..." />
                        <ScrollArea className="h-[300px]">
                            <div className="space-y-2">
                                <Button
                                    variant="ghost"
                                    className="w-full justify-start"
                                    onClick={() => {
                                        setCustomer(null)
                                        setShowCustomer(false)
                                    }}
                                >
                                    <User className="h-4 w-4 mr-2" />
                                    Cliente General
                                </Button>
                                {customers.map((c) => (
                                    <Button
                                        key={c.id}
                                        variant="ghost"
                                        className="w-full justify-start"
                                        onClick={() => {
                                            setCustomer(c)
                                            setShowCustomer(false)
                                        }}
                                    >
                                        <User className="h-4 w-4 mr-2" />
                                        <div className="text-left">
                                            <p>{c.name}</p>
                                            <p className="text-xs text-muted-foreground">{c.phone}</p>
                                        </div>
                                    </Button>
                                ))}
                            </div>
                        </ScrollArea>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}

// Missing import fix
const ShoppingCart = ({ className }: { className?: string }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
)

function POSSkeleton() {
    return (
        <div className="h-[calc(100vh-2rem)] flex gap-4">
            <div className="flex-1 space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <div className="grid grid-cols-4 gap-3">
                    {[...Array(12)].map((_, i) => (
                        <Skeleton key={i} className="h-40" />
                    ))}
                </div>
            </div>
            <Skeleton className="w-[400px]" />
        </div>
    )
}
