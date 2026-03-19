'use client';

// ==========================================
// GESTIÓN DE PRODUCTOS
// CRUD completo de productos
// ==========================================

import { useState, useEffect } from 'react';
import {
    Plus,
    Pencil,
    Trash2,
    Search,
    Package,
    Scale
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
import type { Producto, Categoria } from '@/types';

export function ProductManagement() {
    const [productos, setProductos] = useState<Producto[]>([]);
    const [categorias, setCategorias] = useState<Categoria[]>([]);
    const [loading, setLoading] = useState(true);
    const [busqueda, setBusqueda] = useState('');
    const [dialogoAbierto, setDialogoAbierto] = useState(false);
    const [productoEditar, setProductoEditar] = useState<Producto | null>(null);
    const [productoEliminar, setProductoEliminar] = useState<Producto | null>(null);

    // Formulario
    const [formData, setFormData] = useState({
        nombre: '',
        codigo: '',
        descripcion: '',
        precioVenta: '',
        precioCosto: '',
        unidad: 'unidad' as 'unidad' | 'kg' | 'gramos',
        stock: '',
        stockMinimo: '5',
        categoriaId: ''
    });

    useEffect(() => {
        fetchProductos();
        fetchCategorias();
    }, []);

    const fetchProductos = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/productos?activos=true');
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
            const res = await fetch('/api/categorias');
            const data = await res.json();
            if (data.success) {
                setCategorias(data.data);
            }
        } catch (error) {
            console.error('Error al cargar categorías:', error);
        }
    };

    const abrirDialogoNuevo = () => {
        setProductoEditar(null);
        setFormData({
            nombre: '',
            codigo: '',
            descripcion: '',
            precioVenta: '',
            precioCosto: '',
            unidad: 'unidad',
            stock: '',
            stockMinimo: '5',
            categoriaId: ''
        });
        setDialogoAbierto(true);
    };

    const abrirDialogoEditar = (producto: Producto) => {
        setProductoEditar(producto);
        setFormData({
            nombre: producto.nombre,
            codigo: producto.codigo || '',
            descripcion: producto.descripcion || '',
            precioVenta: producto.precioVenta.toString(),
            precioCosto: producto.precioCosto.toString(),
            unidad: producto.unidad,
            stock: producto.stock.toString(),
            stockMinimo: producto.stockMinimo.toString(),
            categoriaId: producto.categoriaId || ''
        });
        setDialogoAbierto(true);
    };

    const guardarProducto = async () => {
        // Validaciones
        if (!formData.nombre || !formData.precioVenta) {
            toast.error('Nombre y precio son requeridos');
            return;
        }

        try {
            const url = '/api/productos';
            const method = productoEditar ? 'PUT' : 'POST';
            const body = productoEditar
                ? { id: productoEditar.id, ...formData }
                : formData;

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...body,
                    precioVenta: parseFloat(formData.precioVenta),
                    precioCosto: parseFloat(formData.precioCosto) || 0,
                    stock: parseFloat(formData.stock) || 0,
                    stockMinimo: parseFloat(formData.stockMinimo) || 5
                })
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
            const res = await fetch(`/api/productos?id=${productoEliminar.id}`, {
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

    const productosFiltrados = productos.filter(p =>
        p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.codigo?.toLowerCase().includes(busqueda.toLowerCase())
    );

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

                {/* Barra de búsqueda */}
                <div className="relative mt-4">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder="Buscar producto..."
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
                                        <TableRow key={producto.id}>
                                            <TableCell>
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                                                        {producto.imagen ? (
                                                            <img src={producto.imagen} alt={producto.nombre} className="w-full h-full object-cover rounded-lg" />
                                                        ) : (
                                                            <Package className="w-5 h-5 text-muted-foreground" />
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="font-medium">{producto.nombre}</p>
                                                        {producto.codigo && (
                                                            <p className="text-xs text-muted-foreground">{producto.codigo}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {producto.categoria && (
                                                    <Badge
                                                        style={{ backgroundColor: producto.categoria.color, color: 'white' }}
                                                    >
                                                        {producto.categoria.nombre}
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                ₡{producto.precioVenta.toLocaleString('es-CR')}
                                            </TableCell>
                                            <TableCell>
                                                <span className={producto.stock <= producto.stockMinimo ? 'text-red-600 font-medium' : ''}>
                                                    {producto.stock.toFixed(producto.unidad === 'unidad' ? 0 : 1)}
                                                    {producto.stock <= producto.stockMinimo && (
                                                        <Badge variant="destructive" className="ml-2 text-xs">Bajo</Badge>
                                                    )}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1">
                                                    {producto.unidad === 'kg' || producto.unidad === 'gramos' ? (
                                                        <Scale className="w-4 h-4 text-muted-foreground" />
                                                    ) : (
                                                        <Package className="w-4 h-4 text-muted-foreground" />
                                                    )}
                                                    <span className="capitalize">{producto.unidad}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => abrirDialogoEditar(producto)}
                                                >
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

            {/* Diálogo de crear/editar */}
            <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {productoEditar ? 'Editar Producto' : 'Nuevo Producto'}
                        </DialogTitle>
                        <DialogDescription>
                            Complete los datos del producto
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="nombre">Nombre *</Label>
                            <Input
                                id="nombre"
                                value={formData.nombre}
                                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="codigo">Código</Label>
                                <Input
                                    id="codigo"
                                    value={formData.codigo}
                                    onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="unidad">Unidad</Label>
                                <Select
                                    value={formData.unidad}
                                    onValueChange={(v) => setFormData({ ...formData, unidad: v as any })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="unidad">Unidad</SelectItem>
                                        <SelectItem value="kg">Kilogramo</SelectItem>
                                        <SelectItem value="gramos">Gramos</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="precioVenta">Precio Venta *</Label>
                                <Input
                                    id="precioVenta"
                                    type="number"
                                    value={formData.precioVenta}
                                    onChange={(e) => setFormData({ ...formData, precioVenta: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="precioCosto">Precio Costo</Label>
                                <Input
                                    id="precioCosto"
                                    type="number"
                                    value={formData.precioCosto}
                                    onChange={(e) => setFormData({ ...formData, precioCosto: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="stock">Stock</Label>
                                <Input
                                    id="stock"
                                    type="number"
                                    value={formData.stock}
                                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="stockMinimo">Stock Mínimo</Label>
                                <Input
                                    id="stockMinimo"
                                    type="number"
                                    value={formData.stockMinimo}
                                    onChange={(e) => setFormData({ ...formData, stockMinimo: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="categoria">Categoría</Label>
                            <Select
                                value={formData.categoriaId}
                                onValueChange={(v) => setFormData({ ...formData, categoriaId: v })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar categoría" />
                                </SelectTrigger>
                                <SelectContent>
                                    {categorias.map((cat) => (
                                        <SelectItem key={cat.id} value={cat.id}>
                                            {cat.nombre}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            className="flex-1"
                            onClick={() => setDialogoAbierto(false)}
                        >
                            Cancelar
                        </Button>
                        <Button className="flex-1" onClick={guardarProducto}>
                            Guardar
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Diálogo de confirmar eliminación */}
            <AlertDialog open={!!productoEliminar} onOpenChange={() => setProductoEliminar(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Eliminar producto?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción eliminará el producto "{productoEliminar?.nombre}".
                            No se puede deshacer.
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
