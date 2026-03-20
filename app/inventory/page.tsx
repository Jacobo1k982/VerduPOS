'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
    Package, AlertTriangle, TrendingDown, TrendingUp,
    Clock, Search, Plus, Minus
} from 'lucide-react'

interface InventoryItem {
    id: string
    productId: string
    quantity: number
    product: {
        id: string
        name: string
        unit: string
        salePrice: number
        minStock: number
        category?: { name: string }
    }
}

interface ExpiringProduct {
    id: string
    productId: string
    quantity: number
    expiryDate: Date
    product: {
        id: string
        name: string
        salePrice: number
    }
}

export default function InventoryPage() {
    const { user, isAuthenticated } = useAuthStore()
    const [inventory, setInventory] = useState<InventoryItem[]>([])
    const [lowStock, setLowStock] = useState<InventoryItem[]>([])
    const [expiring, setExpiring] = useState<ExpiringProduct[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [showAdjustDialog, setShowAdjustDialog] = useState(false)
    const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null)
    const [adjustQuantity, setAdjustQuantity] = useState('')

    useEffect(() => {
        if (!isAuthenticated) return
        loadData()
    }, [isAuthenticated])

    const loadData = async () => {
        try {
            const [inventoryRes, lowStockRes, expiringRes] = await Promise.all([
                fetch('/api/inventory'),
                fetch('/api/inventory?lowStock=true'),
                fetch('/api/inventory?expiring=true')
            ])

            const inventoryData = await inventoryRes.json()
            const lowStockData = await lowStockRes.json()
            const expiringData = await expiringRes.json()

            if (inventoryData.success) setInventory(inventoryData.data)
            if (lowStockData.success) setLowStock(lowStockData.data)
            if (expiringData.success) setExpiring(expiringData.data)
        } catch (error) {
            console.error('Error loading inventory:', error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleAdjust = async () => {
        if (!adjustItem || !adjustQuantity) return

        try {
            await fetch('/api/inventory', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    productId: adjustItem.productId,
                    quantity: parseFloat(adjustQuantity),
                    type: 'adjustment',
                    reason: 'Ajuste manual'
                })
            })

            loadData()
            setShowAdjustDialog(false)
            setAdjustItem(null)
            setAdjustQuantity('')
        } catch (error) {
            console.error('Error adjusting inventory:', error)
        }
    }

    const filteredInventory = inventory.filter(item =>
        item.product.name.toLowerCase().includes(search.toLowerCase())
    )

    if (!isAuthenticated) return null

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold">Inventario</h1>
                <p className="text-muted-foreground">Control de stock y productos perecederos</p>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card className="border-0 shadow-md">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Productos</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold">{inventory.length}</p>
                    </CardContent>
                </Card>

                <Card className="border-0 shadow-md border-amber-200 dark:border-amber-800">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Stock Bajo</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold text-amber-600">{lowStock.length}</p>
                        <p className="text-xs text-muted-foreground">Necesitan reposición</p>
                    </CardContent>
                </Card>

                <Card className="border-0 shadow-md border-red-200 dark:border-red-800">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Por Vencer</CardTitle>
                        <Clock className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold text-red-600">{expiring.length}</p>
                        <p className="text-xs text-muted-foreground">Próximos 7 días</p>
                    </CardContent>
                </Card>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="all">
                <TabsList>
                    <TabsTrigger value="all">Todo el Inventario</TabsTrigger>
                    <TabsTrigger value="low" className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4" />
                        Stock Bajo ({lowStock.length})
                    </TabsTrigger>
                    <TabsTrigger value="expiring" className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Por Vencer ({expiring.length})
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="space-y-4">
                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Buscar productos..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10"
                        />
                    </div>

                    {/* Inventory Table */}
                    <Card>
                        <CardContent className="p-0">
                            <div className="divide-y">
                                {filteredInventory.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between p-4 hover:bg-muted/50">
                                        <div className="flex items-center gap-4">
                                            <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center">
                                                <Package className="h-6 w-6 text-muted-foreground/50" />
                                            </div>
                                            <div>
                                                <p className="font-medium">{item.product.name}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    {item.product.category?.name || 'Sin categoría'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-6">
                                            <div className="text-right">
                                                <p className={`text-lg font-bold ${item.quantity <= item.product.minStock ? 'text-red-500' : ''}`}>
                                                    {item.quantity}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    Mín: {item.product.minStock}
                                                </p>
                                            </div>
                                            <div className="flex gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    onClick={() => {
                                                        setAdjustItem(item)
                                                        setShowAdjustDialog(true)
                                                    }}
                                                >
                                                    <Minus className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    onClick={() => {
                                                        setAdjustItem(item)
                                                        setAdjustQuantity('1')
                                                        setShowAdjustDialog(true)
                                                    }}
                                                >
                                                    <Plus className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="low">
                    <Card>
                        <CardContent className="p-0">
                            <div className="divide-y">
                                {lowStock.map((item: Record<string, unknown>) => (
                                    <div key={item.id as string} className="flex items-center justify-between p-4 hover:bg-muted/50 bg-amber-50/50 dark:bg-amber-950/20">
                                        <div className="flex items-center gap-4">
                                            <div className="h-12 w-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                                                <AlertTriangle className="h-6 w-6 text-amber-500" />
                                            </div>
                                            <div>
                                                <p className="font-medium">{item.product_name as string}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    Stock actual: {item.quantity as number} / Mínimo: {item.min_stock as number}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <Badge variant="destructive">Stock Bajo</Badge>
                                            <Button variant="outline" size="sm">
                                                Ordenar
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="expiring">
                    <Card>
                        <CardContent className="p-0">
                            <div className="divide-y">
                                {expiring.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between p-4 hover:bg-muted/50 bg-red-50/50 dark:bg-red-950/20">
                                        <div className="flex items-center gap-4">
                                            <div className="h-12 w-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                                                <Clock className="h-6 w-6 text-red-500" />
                                            </div>
                                            <div>
                                                <p className="font-medium">{item.product.name}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    Cantidad: {item.quantity} | Vence: {new Date(item.expiryDate).toLocaleDateString('es-CR')}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <Badge variant="destructive">Por Vencer</Badge>
                                            <Button variant="outline" size="sm">
                                                Aplicar Descuento
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Adjust Dialog */}
            <Dialog open={showAdjustDialog} onOpenChange={setShowAdjustDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Ajustar Inventario</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <p className="font-medium">{adjustItem?.product.name}</p>
                            <p className="text-sm text-muted-foreground">
                                Stock actual: {adjustItem?.quantity}
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label>Cantidad a agregar (negativo para restar)</Label>
                            <Input
                                type="number"
                                value={adjustQuantity}
                                onChange={(e) => setAdjustQuantity(e.target.value)}
                                placeholder="0"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowAdjustDialog(false)}>
                            Cancelar
                        </Button>
                        <Button onClick={handleAdjust}>
                            Guardar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
