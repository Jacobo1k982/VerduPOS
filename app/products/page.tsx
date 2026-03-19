'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
    Plus, Search, Edit, Trash2, Package, AlertTriangle,
    DollarSign, Barcode, Scale
} from 'lucide-react'
import type { Product, Category } from '@/types'

const UNITS = [
    { value: 'piece', label: 'Pieza' },
    { value: 'kg', label: 'Kilogramo' },
    { value: 'lb', label: 'Libra' },
    { value: 'bunch', label: 'Manojo' },
    { value: 'pack', label: 'Paquete' },
]

export default function ProductsPage() {
    const { user, isAuthenticated } = useAuthStore()
    const [products, setProducts] = useState<Product[]>([])
    const [categories, setCategories] = useState<Category[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [selectedCategory, setSelectedCategory] = useState<string>('all')
    const [showDialog, setShowDialog] = useState(false)
    const [editingProduct, setEditingProduct] = useState<Product | null>(null)

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        sku: '',
        barcode: '',
        categoryId: '',
        costPrice: '',
        salePrice: '',
        wholesalePrice: '',
        unit: 'piece',
        minStock: '0',
        isPerishable: true,
        shelfLife: '',
    })

    useEffect(() => {
        if (!isAuthenticated) return
        loadData()
    }, [isAuthenticated])

    const loadData = async () => {
        try {
            const [productsRes, categoriesRes] = await Promise.all([
                fetch('/api/products?includeStock=true'),
                fetch('/api/categories')
            ])

            const productsData = await productsRes.json()
            const categoriesData = await categoriesRes.json()

            if (productsData.success) setProducts(productsData.data)
            if (categoriesData.success) setCategories(categoriesData.data)
        } catch (error) {
            console.error('Error loading data:', error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const productData = {
            name: formData.name,
            description: formData.description,
            sku: formData.sku || null,
            barcode: formData.barcode || null,
            categoryId: formData.categoryId || null,
            costPrice: parseFloat(formData.costPrice) || 0,
            salePrice: parseFloat(formData.salePrice) || 0,
            wholesalePrice: formData.wholesalePrice ? parseFloat(formData.wholesalePrice) : null,
            unit: formData.unit,
            minStock: parseFloat(formData.minStock) || 0,
            isPerishable: formData.isPerishable,
            shelfLife: formData.shelfLife ? parseInt(formData.shelfLife) : null,
        }

        try {
            const response = await fetch('/api/products', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(productData)
            })

            const data = await response.json()
            if (data.success) {
                setProducts([...products, data.data])
                setShowDialog(false)
                resetForm()
            }
        } catch (error) {
            console.error('Error creating product:', error)
        }
    }

    const resetForm = () => {
        setFormData({
            name: '',
            description: '',
            sku: '',
            barcode: '',
            categoryId: '',
            costPrice: '',
            salePrice: '',
            wholesalePrice: '',
            unit: 'piece',
            minStock: '0',
            isPerishable: true,
            shelfLife: '',
        })
        setEditingProduct(null)
    }

    const filteredProducts = products.filter(p => {
        const matchesSearch = search
            ? p.name.toLowerCase().includes(search.toLowerCase()) ||
            p.barcode?.includes(search) ||
            p.sku?.toLowerCase().includes(search.toLowerCase())
            : true
        const matchesCategory = selectedCategory !== 'all' ? p.categoryId === selectedCategory : true
        return matchesSearch && matchesCategory && p.isActive
    })

    if (!isAuthenticated) return null

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Productos</h1>
                    <p className="text-muted-foreground">{products.length} productos registrados</p>
                </div>
                <Button
                    onClick={() => setShowDialog(true)}
                    className="bg-gradient-to-r from-green-500 to-emerald-600"
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Nuevo Producto
                </Button>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Buscar productos..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-full sm:w-[200px]">
                        <SelectValue placeholder="Categoría" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todas las categorías</SelectItem>
                        {categories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Products Grid */}
            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {[...Array(8)].map((_, i) => (
                        <Card key={i} className="animate-pulse">
                            <CardContent className="p-4">
                                <div className="h-32 bg-muted rounded mb-4" />
                                <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                                <div className="h-4 bg-muted rounded w-1/2" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredProducts.map((product) => (
                        <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                            <div className="aspect-video bg-muted flex items-center justify-center">
                                {product.image ? (
                                    <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                                ) : (
                                    <Package className="h-12 w-12 text-muted-foreground/30" />
                                )}
                            </div>
                            <CardContent className="p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <h3 className="font-medium truncate">{product.name}</h3>
                                        <p className="text-sm text-muted-foreground">{product.category?.name || 'Sin categoría'}</p>
                                    </div>
                                    {product.stock !== undefined && product.stock <= product.minStock && (
                                        <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
                                    )}
                                </div>

                                <div className="flex items-center gap-4 mt-3">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Precio</p>
                                        <p className="font-bold text-green-600">${product.salePrice.toFixed(2)}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Costo</p>
                                        <p className="font-medium">${product.costPrice.toFixed(2)}</p>
                                    </div>
                                    <Badge variant="outline" className="ml-auto">
                                        {UNITS.find(u => u.value === product.unit)?.label || product.unit}
                                    </Badge>
                                </div>

                                {product.stock !== undefined && (
                                    <div className="mt-3 pt-3 border-t flex items-center justify-between">
                                        <span className="text-sm text-muted-foreground">Stock</span>
                                        <span className={`font-medium ${product.stock <= product.minStock ? 'text-red-500' : ''}`}>
                                            {product.stock}
                                        </span>
                                    </div>
                                )}

                                <div className="flex gap-2 mt-3">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="flex-1"
                                        onClick={() => {
                                            setEditingProduct(product)
                                            setFormData({
                                                name: product.name,
                                                description: product.description || '',
                                                sku: product.sku || '',
                                                barcode: product.barcode || '',
                                                categoryId: product.categoryId || '',
                                                costPrice: product.costPrice.toString(),
                                                salePrice: product.salePrice.toString(),
                                                wholesalePrice: product.wholesalePrice?.toString() || '',
                                                unit: product.unit,
                                                minStock: product.minStock.toString(),
                                                isPerishable: product.isPerishable,
                                                shelfLife: product.shelfLife?.toString() || '',
                                            })
                                            setShowDialog(true)
                                        }}
                                    >
                                        <Edit className="h-3 w-3 mr-1" />
                                        Editar
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* New/Edit Product Dialog */}
            <Dialog open={showDialog} onOpenChange={(open) => { setShowDialog(open); if (!open) resetForm() }}>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{editingProduct ? 'Editar Producto' : 'Nuevo Producto'}</DialogTitle>
                        <DialogDescription>
                            Completa la información del producto
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <Tabs defaultValue="basic">
                            <TabsList className="grid w-full grid-cols-3">
                                <TabsTrigger value="basic">Básico</TabsTrigger>
                                <TabsTrigger value="pricing">Precios</TabsTrigger>
                                <TabsTrigger value="inventory">Inventario</TabsTrigger>
                            </TabsList>

                            <TabsContent value="basic" className="space-y-4 mt-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="col-span-2 space-y-2">
                                        <Label>Nombre *</Label>
                                        <Input
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="Nombre del producto"
                                            required
                                        />
                                    </div>
                                    <div className="col-span-2 space-y-2">
                                        <Label>Descripción</Label>
                                        <Textarea
                                            value={formData.description}
                                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                            placeholder="Descripción del producto"
                                            rows={2}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Categoría</Label>
                                        <Select
                                            value={formData.categoryId}
                                            onValueChange={(value) => setFormData({ ...formData, categoryId: value })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Seleccionar categoría" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {categories.map((cat) => (
                                                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Unidad de Venta</Label>
                                        <Select
                                            value={formData.unit}
                                            onValueChange={(value) => setFormData({ ...formData, unit: value })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {UNITS.map((unit) => (
                                                    <SelectItem key={unit.value} value={unit.value}>{unit.label}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="flex items-center gap-2">
                                            <Barcode className="h-4 w-4" />
                                            Código de Barras
                                        </Label>
                                        <Input
                                            value={formData.barcode}
                                            onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                                            placeholder="Código de barras"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>SKU (Código interno)</Label>
                                        <Input
                                            value={formData.sku}
                                            onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                                            placeholder="SKU"
                                        />
                                    </div>
                                </div>
                            </TabsContent>

                            <TabsContent value="pricing" className="space-y-4 mt-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label className="flex items-center gap-2">
                                            <DollarSign className="h-4 w-4" />
                                            Precio de Costo *
                                        </Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            value={formData.costPrice}
                                            onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                                            placeholder="0.00"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="flex items-center gap-2">
                                            <DollarSign className="h-4 w-4" />
                                            Precio de Venta *
                                        </Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            value={formData.salePrice}
                                            onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                                            placeholder="0.00"
                                            required
                                        />
                                    </div>
                                    <div className="col-span-2 space-y-2">
                                        <Label>Precio Mayoreo</Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            value={formData.wholesalePrice}
                                            onChange={(e) => setFormData({ ...formData, wholesalePrice: e.target.value })}
                                            placeholder="0.00"
                                        />
                                    </div>
                                </div>

                                {formData.costPrice && formData.salePrice && (
                                    <div className="p-4 bg-muted rounded-lg">
                                        <p className="text-sm text-muted-foreground mb-2">Margen de Ganancia</p>
                                        <p className="text-2xl font-bold text-green-600">
                                            {((parseFloat(formData.salePrice) - parseFloat(formData.costPrice)) / parseFloat(formData.costPrice) * 100).toFixed(1)}%
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            Ganancia: ${(parseFloat(formData.salePrice) - parseFloat(formData.costPrice)).toFixed(2)} por {UNITS.find(u => u.value === formData.unit)?.label.toLowerCase()}
                                        </p>
                                    </div>
                                )}
                            </TabsContent>

                            <TabsContent value="inventory" className="space-y-4 mt-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Stock Mínimo</Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            value={formData.minStock}
                                            onChange={(e) => setFormData({ ...formData, minStock: e.target.value })}
                                            placeholder="0"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Vida Útil (días)</Label>
                                        <Input
                                            type="number"
                                            value={formData.shelfLife}
                                            onChange={(e) => setFormData({ ...formData, shelfLife: e.target.value })}
                                            placeholder="Días de vida útil"
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        id="isPerishable"
                                        checked={formData.isPerishable}
                                        onChange={(e) => setFormData({ ...formData, isPerishable: e.target.checked })}
                                        className="rounded"
                                    />
                                    <Label htmlFor="isPerishable">Producto perecedero</Label>
                                </div>
                            </TabsContent>
                        </Tabs>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => { setShowDialog(false); resetForm() }}>
                                Cancelar
                            </Button>
                            <Button type="submit" className="bg-gradient-to-r from-green-500 to-emerald-600">
                                {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    )
}
