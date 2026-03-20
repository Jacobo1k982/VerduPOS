'use client';

// ==========================================
// GESTIÓN DE PRODUCTOS
// CRUD completo de productos
// ==========================================

import { useState, useEffect, useRef } from 'react';
import {
    Plus,
    Pencil,
    Trash2,
    Search,
    Package,
    Scale,
    ImagePlus,
    X as XIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useCurrency } from '@/hooks/use-currency';
import type { Product, Category } from '@/types';

// Product with stock included (returned by the API transform)
type ProductWithStock = Product & { stock: number };

export function ProductManagement() {
    const { format: formatMonto } = useCurrency();
    const [productos, setProductos] = useState<ProductWithStock[]>([]);
    const [categorias, setCategorias] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [busqueda, setBusqueda] = useState('');
    const [dialogoAbierto, setDialogoAbierto] = useState(false);
    const [productoEditar, setProductoEditar] = useState<ProductWithStock | null>(null);
    const [productoEliminar, setProductoEliminar] = useState<ProductWithStock | null>(null);

    // Formulario — campos alineados con el tipo Product real de la API
    const [formData, setFormData] = useState({
        name: '',
        sku: '',
        description: '',
        salePrice: '',
        costPrice: '',
        unit: 'piece' as 'piece' | 'kg' | 'lb' | 'bunch' | 'pack',
        minStock: '5',
        categoryId: '',
        image: '' as string,
        taxRate: 0 as 0 | 1 | 2 | 13
    });
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        fetchProductos();
        fetchCategorias();
    }, []);

    const fetchProductos = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/products?includeStock=true');
            const data = await res.json();
            if (data.success) {
                setProductos(data.data);
            }
        } catch (error) {
            toast.error('Error al cargar productos');
        } finally {
            setLoading(false);
        }
    };

    const fetchCategorias = async () => {
        try {
            const res = await fetch('/api/categories');
            const data = await res.json();
            if (data.success) {
                setCategorias(data.data);
            }
        } catch (error) {
            console.error('Error al cargar categorias:', error);
        }
    };

    const abrirDialogoNuevo = () => {
        setProductoEditar(null);
        setFormData({
            name: '',
            sku: '',
            description: '',
            salePrice: '',
            costPrice: '',
            unit: 'piece',
            minStock: '5',
            categoryId: '',
            image: '',
            taxRate: 0
        });
        setDialogoAbierto(true);
    };

    const abrirDialogoEditar = (producto: ProductWithStock) => {
        setProductoEditar(producto);
        setFormData({
            name: producto.name,
            sku: producto.sku || '',
            description: producto.description || '',
            salePrice: producto.salePrice.toString(),
            costPrice: producto.costPrice.toString(),
            unit: producto.unit,
            minStock: producto.minStock.toString(),
            categoryId: producto.categoryId || '',
            image: producto.image || '',
            taxRate: (producto.taxRate as 0|1|2|13) || 0
        });
        setDialogoAbierto(true);
    };

    const guardarProducto = async () => {
        if (!formData.name || !formData.salePrice) {
            toast.error('Nombre y precio de venta son requeridos');
            return;
        }

        try {
            const method = productoEditar ? 'PUT' : 'POST';
            const body = {
                ...(productoEditar ? { id: productoEditar.id } : {}),
                name: formData.name,
                sku: formData.sku || undefined,
                description: formData.description || undefined,
                salePrice: parseFloat(formData.salePrice),
                costPrice: parseFloat(formData.costPrice) || 0,
                unit: formData.unit,
                minStock: parseFloat(formData.minStock) || 5,
                categoryId: formData.categoryId || undefined,
                image: formData.image || null,
                taxRate: formData.taxRate,
            };

            const res = await fetch('/api/products', {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            const data = await res.json();

            if (data.success) {
                toast.success(productoEditar ? 'Producto actualizado' : 'Producto creado');
                setDialogoAbierto(false);
                fetchProductos();
            } else {
                toast.error(data.error || 'Error al guardar');
            }
        } catch (error) {
            toast.error('Error al guardar producto');
        }
    };

    const eliminarProducto = async () => {
        if (!productoEliminar) return;

        try {
            const res = await fetch(`/api/products?id=${productoEliminar.id}`, {
                method: 'DELETE'
            });
            const data = await res.json();

            if (data.success) {
                toast.success('Producto eliminado');
                setProductoEliminar(null);
                fetchProductos();
            } else {
                toast.error(data.error || 'Error al eliminar');
            }
        } catch (error) {
            toast.error('Error al eliminar producto');
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Max 2MB
        if (file.size > 2 * 1024 * 1024) {
            toast.error('La imagen no puede superar 2MB');
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            setFormData(prev => ({ ...prev, image: reader.result as string }));
        };
        reader.readAsDataURL(file);
    };

    const removeImage = () => {
        setFormData(prev => ({ ...prev, image: '' }));
        if (fileInputRef.current) fileInputRef.current.value = '';
    };


    // Defensivo: filtra solo productos con name definido
    const productosFiltrados = productos.filter(p =>
        (p.name ?? '').toLowerCase().includes(busqueda.toLowerCase()) ||
        (p.sku ?? '').toLowerCase().includes(busqueda.toLowerCase())
    );

    const unitLabel = (unit: string) => {
        const labels: Record<string, string> = {
            piece: 'Unidad', kg: 'Kilogramo', lb: 'Libra', bunch: 'Manojo', pack: 'Paquete',
        };
        return labels[unit] ?? unit;
    };

    const isWeightUnit = (unit: string) => unit === 'kg' || unit === 'lb';

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle>Lista de Productos</CardTitle>
                    <Button onClick={abrirDialogoNuevo} className="gap-2">
                        <Plus className="w-4 h-4" />
                        Nuevo Producto
                    </Button>
                </div>

                <div className="relative mt-4">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder="Buscar por nombre o SKU..."
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        className="pl-10"
                    />
                </div>
            </CardHeader>

            <CardContent>
                {loading ? (
                    <div className="flex justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                ) : (
                    <div className="border rounded-lg overflow-hidden">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Producto</TableHead>
                                    <TableHead>Categoría</TableHead>
                                    <TableHead>Precio</TableHead>
                                    <TableHead>Stock</TableHead>
                                    <TableHead>Unidad</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {productosFiltrados.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                            No hay productos
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    productosFiltrados.map((producto) => (
                                        <TableRow key={producto.id} className="h-12">
                                            <TableCell className="py-1.5">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-8 h-8 bg-muted rounded flex items-center justify-center flex-shrink-0">
                                                        {producto.image ? (
                                                            <img src={producto.image} alt={producto.name} className="w-full h-full object-cover rounded-lg" />
                                                        ) : (
                                                            <Package className="w-4 h-4 text-muted-foreground" />
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium leading-tight">{producto.name}</p>
                                                        {producto.sku && (
                                                            <p className="text-xs text-muted-foreground">{producto.sku}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-1.5">
                                                {producto.category && (
                                                    <Badge style={{ backgroundColor: producto.category.color ?? undefined, color: 'white' }}>
                                                        {producto.category.name}
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="py-1.5 font-medium">
                                                {formatMonto(producto.salePrice)}
                                            </TableCell>
                                            <TableCell className="py-1.5">
                                                <span className={producto.stock <= producto.minStock ? 'text-red-600 font-medium' : ''}>
                                                    {isWeightUnit(producto.unit)
                                                        ? producto.stock.toFixed(1)
                                                        : producto.stock}
                                                    {producto.stock <= producto.minStock && (
                                                        <Badge variant="destructive" className="ml-2 text-xs">Bajo</Badge>
                                                    )}
                                                </span>
                                            </TableCell>
                                            <TableCell className="py-1.5">
                                                <div className="flex items-center gap-1">
                                                    {isWeightUnit(producto.unit) ? (
                                                        <Scale className="w-4 h-4 text-muted-foreground" />
                                                    ) : (
                                                        <Package className="w-4 h-4 text-muted-foreground" />
                                                    )}
                                                    <span>{unitLabel(producto.unit)}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-1.5 text-right">
                                                <Button variant="ghost" size="icon" onClick={() => abrirDialogoEditar(producto)}>
                                                    <Pencil className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => setProductoEliminar(producto)}
                                                    className="text-destructive hover:text-destructive"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>

            {/* Dialogo crear/editar */}
            <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
                <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{productoEditar ? 'Editar Producto' : 'Nuevo Producto'}</DialogTitle>
                        <DialogDescription>Complete los datos del producto</DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="name">Nombre *</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="sku">Código / SKU</Label>
                                <Input
                                    id="sku"
                                    value={formData.sku}
                                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="unit">Unidad</Label>
                                <Select
                                    value={formData.unit}
                                    onValueChange={(v) => setFormData({ ...formData, unit: v as typeof formData.unit })}
                                >
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="piece">Unidad</SelectItem>
                                        <SelectItem value="kg">Kilogramo</SelectItem>
                                        <SelectItem value="lb">Libra</SelectItem>
                                        <SelectItem value="bunch">Manojo</SelectItem>
                                        <SelectItem value="pack">Paquete</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="salePrice">Precio Venta *</Label>
                                <Input
                                    id="salePrice"
                                    type="number"
                                    value={formData.salePrice}
                                    onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="costPrice">Precio Costo</Label>
                                <Input
                                    id="costPrice"
                                    type="number"
                                    value={formData.costPrice}
                                    onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                                />
                            </div>
                        </div>


                        <div className="grid gap-2">
                            <Label>IVA del producto</Label>
                            <Select
                                value={String(formData.taxRate)}
                                onValueChange={(v) => setFormData({ ...formData, taxRate: Number(v) as 0|1|2|13 })}
                            >
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="0">Exento (0%)</SelectItem>
                                    <SelectItem value="1">Canasta básica (1%)</SelectItem>
                                    <SelectItem value="2">Medicamentos / otros (2%)</SelectItem>
                                    <SelectItem value="13">General (13%)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Imagen del producto */}
                        <div className="grid gap-2">
                            <Label>Imagen del producto</Label>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                onChange={handleImageChange}
                            />
                            {formData.image ? (
                                <div className="relative w-full h-40 rounded-lg overflow-hidden border bg-muted">
                                    <img
                                        src={formData.image}
                                        alt="Vista previa"
                                        className="w-full h-full object-cover"
                                    />
                                    <button
                                        type="button"
                                        onClick={removeImage}
                                        className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1 transition-colors"
                                    >
                                        <XIcon className="w-4 h-4" />
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex flex-col items-center justify-center gap-2 w-full h-32 rounded-lg border-2 border-dashed border-border hover:border-primary hover:bg-primary/5 transition-colors text-muted-foreground hover:text-primary"
                                >
                                    <ImagePlus className="w-8 h-8" />
                                    <span className="text-sm font-medium">Subir imagen</span>
                                    <span className="text-xs">PNG, JPG, WEBP · máx. 2MB</span>
                                </button>
                            )}
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="minStock">Stock Mínimo</Label>
                            <Input
                                id="minStock"
                                type="number"
                                value={formData.minStock}
                                onChange={(e) => setFormData({ ...formData, minStock: e.target.value })}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label>Categoría</Label>
                            <Select
                                value={formData.categoryId}
                                onValueChange={(v) => setFormData({ ...formData, categoryId: v })}
                            >
                                <SelectTrigger><SelectValue placeholder="Seleccionar categoría" /></SelectTrigger>
                                <SelectContent>
                                    {categorias.map((cat) => (
                                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <Button variant="outline" className="flex-1" onClick={() => setDialogoAbierto(false)}>
                            Cancelar
                        </Button>
                        <Button className="flex-1" onClick={guardarProducto}>
                            Guardar
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Dialogo confirmar eliminacion */}
            <AlertDialog open={!!productoEliminar} onOpenChange={() => setProductoEliminar(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Eliminar producto?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta accion eliminara el producto &quot;{productoEliminar?.name}&quot;. No se puede deshacer.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={eliminarProducto} className="bg-destructive text-destructive-foreground">
                            Eliminar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    );
}
