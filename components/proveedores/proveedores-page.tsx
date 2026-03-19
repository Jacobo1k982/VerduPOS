'use client'

// ==========================================
// GESTIÓN DE PROVEEDORES
// CRUD completo de proveedores
// ==========================================

import { useState, useEffect } from 'react'
import {
    Plus,
    Pencil,
    Trash2,
    Search,
    Building2,
    Phone,
    Mail,
    MapPin,
    FileText,
    Package,
    DollarSign,
    MoreVertical,
    Eye
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'

interface Proveedor {
    id: string
    name: string
    contactName: string | null
    email: string | null
    phone: string | null
    address: string | null
    city: string | null
    state: string | null
    taxId: string | null
    paymentTerms: string | null
    notes: string | null
    isActive: boolean
    createdAt: Date
    updatedAt: Date
    totalCompras?: number
    cantidadCompras?: number
    _count?: {
        purchases: number
    }
}

export function ProveedoresPage() {
    const [proveedores, setProveedores] = useState<Proveedor[]>([])
    const [loading, setLoading] = useState(true)
    const [busqueda, setBusqueda] = useState('')
    const [dialogoAbierto, setDialogoAbierto] = useState(false)
    const [proveedorEditar, setProveedorEditar] = useState<Proveedor | null>(null)
    const [proveedorEliminar, setProveedorEliminar] = useState<Proveedor | null>(null)
    const [proveedorVer, setProveedorVer] = useState<Proveedor | null>(null)

    // Formulario
    const [formData, setFormData] = useState({
        name: '',
        contactName: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        state: '',
        taxId: '',
        paymentTerms: '',
        notes: ''
    })

    useEffect(() => {
        fetchProveedores()
    }, [])

    const fetchProveedores = async () => {
        setLoading(true)
        try {
            const res = await fetch('/api/proveedores')
            const data = await res.json()
            if (data.success) {
                setProveedores(data.data)
            }
        } catch (error) {
            toast.error('Error al cargar proveedores')
        } finally {
            setLoading(false)
        }
    }

    const abrirDialogoNuevo = () => {
        setProveedorEditar(null)
        setFormData({
            name: '',
            contactName: '',
            email: '',
            phone: '',
            address: '',
            city: '',
            state: '',
            taxId: '',
            paymentTerms: '',
            notes: ''
        })
        setDialogoAbierto(true)
    }

    const abrirDialogoEditar = (proveedor: Proveedor) => {
        setProveedorEditar(proveedor)
        setFormData({
            name: proveedor.name,
            contactName: proveedor.contactName || '',
            email: proveedor.email || '',
            phone: proveedor.phone || '',
            address: proveedor.address || '',
            city: proveedor.city || '',
            state: proveedor.state || '',
            taxId: proveedor.taxId || '',
            paymentTerms: proveedor.paymentTerms || '',
            notes: proveedor.notes || ''
        })
        setDialogoAbierto(true)
    }

    const guardarProveedor = async () => {
        // Validaciones
        if (!formData.name) {
            toast.error('El nombre del proveedor es requerido')
            return
        }

        try {
            const url = '/api/proveedores'
            const method = proveedorEditar ? 'PUT' : 'POST'
            const body = proveedorEditar
                ? { id: proveedorEditar.id, ...formData }
                : formData

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            })

            const data = await res.json()

            if (data.success) {
                toast.success(proveedorEditar ? 'Proveedor actualizado' : 'Proveedor creado')
                setDialogoAbierto(false)
                fetchProveedores()
            } else {
                toast.error(data.error || 'Error al guardar')
            }
        } catch (error) {
            toast.error('Error al guardar proveedor')
        }
    }

    const eliminarProveedor = async () => {
        if (!proveedorEliminar) return

        try {
            const res = await fetch(`/api/proveedores?id=${proveedorEliminar.id}`, {
                method: 'DELETE'
            })
            const data = await res.json()

            if (data.success) {
                toast.success(data.message || 'Proveedor eliminado')
                setProveedorEliminar(null)
                fetchProveedores()
            } else {
                toast.error(data.error || 'Error al eliminar')
            }
        } catch (error) {
            toast.error('Error al eliminar proveedor')
        }
    }

    const proveedoresFiltrados = proveedores.filter(p =>
        p.name.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.contactName?.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.email?.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.phone?.includes(busqueda)
    )

    const formatearMonto = (monto: number) => {
        return new Intl.NumberFormat('es-MX', {
            style: 'currency',
            currency: 'MXN'
        }).format(monto)
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold">Proveedores</h2>
                    <p className="text-muted-foreground">
                        Gestiona los proveedores de tu negocio
                    </p>
                </div>
                <Button onClick={abrirDialogoNuevo} className="gap-2">
                    <Plus className="w-4 h-4" />
                    Nuevo Proveedor
                </Button>
            </div>

            {/* Estadísticas rápidas */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-50 dark:bg-blue-950 rounded-lg">
                                <Building2 className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Total Proveedores</p>
                                <p className="text-2xl font-bold">{proveedores.length}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-green-50 dark:bg-green-950 rounded-lg">
                                <Package className="w-5 h-5 text-green-600" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Activos</p>
                                <p className="text-2xl font-bold">
                                    {proveedores.filter(p => p.isActive).length}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-50 dark:bg-purple-950 rounded-lg">
                                <DollarSign className="w-5 h-5 text-purple-600" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Total Compras</p>
                                <p className="text-2xl font-bold">
                                    {formatearMonto(
                                        proveedores.reduce((acc, p) => acc + (p.totalCompras || 0), 0)
                                    )}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-orange-50 dark:bg-orange-950 rounded-lg">
                                <FileText className="w-5 h-5 text-orange-600" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Órdenes de Compra</p>
                                <p className="text-2xl font-bold">
                                    {proveedores.reduce((acc, p) => acc + (p.cantidadCompras || 0), 0)}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Tabla de proveedores */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Lista de Proveedores</CardTitle>
                        <div className="relative w-64">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar proveedor..."
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                className="pl-10"
                            />
                        </div>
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
                                        <TableHead>Proveedor</TableHead>
                                        <TableHead>Contacto</TableHead>
                                        <TableHead>Ubicación</TableHead>
                                        <TableHead>Compras</TableHead>
                                        <TableHead>Estado</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {proveedoresFiltrados.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                                {busqueda ? 'No se encontraron proveedores' : 'No hay proveedores registrados'}
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        proveedoresFiltrados.map((proveedor) => (
                                            <TableRow key={proveedor.id} className={!proveedor.isActive ? 'opacity-50' : ''}>
                                                <TableCell>
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                                                            <Building2 className="w-5 h-5 text-muted-foreground" />
                                                        </div>
                                                        <div>
                                                            <p className="font-medium">{proveedor.name}</p>
                                                            {proveedor.taxId && (
                                                                <p className="text-xs text-muted-foreground">
                                                                    RFC/NIT: {proveedor.taxId}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="space-y-1">
                                                        {proveedor.contactName && (
                                                            <p className="text-sm">{proveedor.contactName}</p>
                                                        )}
                                                        {proveedor.phone && (
                                                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                                                                <Phone className="w-3 h-3" />
                                                                {proveedor.phone}
                                                            </p>
                                                        )}
                                                        {proveedor.email && (
                                                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                                                                <Mail className="w-3 h-3" />
                                                                {proveedor.email}
                                                            </p>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {(proveedor.city || proveedor.state) ? (
                                                        <p className="text-sm flex items-center gap-1">
                                                            <MapPin className="w-3 h-3 text-muted-foreground" />
                                                            {[proveedor.city, proveedor.state].filter(Boolean).join(', ')}
                                                        </p>
                                                    ) : (
                                                        <span className="text-muted-foreground">-</span>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    <div>
                                                        <p className="font-medium">
                                                            {formatearMonto(proveedor.totalCompras || 0)}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {proveedor.cantidadCompras || 0} órdenes
                                                        </p>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {proveedor.isActive ? (
                                                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                                            Activo
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                                                            Inactivo
                                                        </Badge>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon">
                                                                <MoreVertical className="w-4 h-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuItem onClick={() => setProveedorVer(proveedor)}>
                                                                <Eye className="w-4 h-4 mr-2" />
                                                                Ver detalles
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => abrirDialogoEditar(proveedor)}>
                                                                <Pencil className="w-4 h-4 mr-2" />
                                                                Editar
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={() => setProveedorEliminar(proveedor)}
                                                                className="text-destructive"
                                                            >
                                                                <Trash2 className="w-4 h-4 mr-2" />
                                                                Eliminar
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Diálogo de crear/editar */}
            <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {proveedorEditar ? 'Editar Proveedor' : 'Nuevo Proveedor'}
                        </DialogTitle>
                        <DialogDescription>
                            Complete los datos del proveedor
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        {/* Información básica */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Nombre / Razón Social *</Label>
                                <Input
                                    id="name"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="Nombre del proveedor"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="contactName">Persona de Contacto</Label>
                                <Input
                                    id="contactName"
                                    value={formData.contactName}
                                    onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                                    placeholder="Nombre del contacto"
                                />
                            </div>
                        </div>

                        {/* Contacto */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    placeholder="correo@proveedor.com"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="phone">Teléfono</Label>
                                <Input
                                    id="phone"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    placeholder="55 1234 5678"
                                />
                            </div>
                        </div>

                        {/* Ubicación */}
                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2 col-span-3">
                                <Label htmlFor="address">Dirección</Label>
                                <Input
                                    id="address"
                                    value={formData.address}
                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                    placeholder="Calle, número, colonia"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="city">Ciudad</Label>
                                <Input
                                    id="city"
                                    value={formData.city}
                                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                    placeholder="Ciudad"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="state">Estado</Label>
                                <Input
                                    id="state"
                                    value={formData.state}
                                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                    placeholder="Estado"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="taxId">RFC/NIT</Label>
                                <Input
                                    id="taxId"
                                    value={formData.taxId}
                                    onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                                    placeholder="RFC o NIT"
                                />
                            </div>
                        </div>

                        {/* Información comercial */}
                        <div className="space-y-2">
                            <Label htmlFor="paymentTerms">Condiciones de Pago</Label>
                            <Input
                                id="paymentTerms"
                                value={formData.paymentTerms}
                                onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                                placeholder="Ej: 30 días neto, Contado, etc."
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="notes">Notas</Label>
                            <Textarea
                                id="notes"
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                placeholder="Notas adicionales sobre el proveedor"
                                rows={3}
                            />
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
                        <Button className="flex-1" onClick={guardarProveedor}>
                            Guardar
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Diálogo de ver detalles */}
            <Dialog open={!!proveedorVer} onOpenChange={() => setProveedorVer(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Detalles del Proveedor</DialogTitle>
                    </DialogHeader>

                    {proveedorVer && (
                        <div className="space-y-4">
                            <div className="flex items-center gap-4">
                                <div className="w-14 h-14 bg-muted rounded-xl flex items-center justify-center">
                                    <Building2 className="w-7 h-7 text-muted-foreground" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold">{proveedorVer.name}</h3>
                                    {proveedorVer.taxId && (
                                        <p className="text-sm text-muted-foreground">RFC: {proveedorVer.taxId}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid gap-3">
                                {proveedorVer.contactName && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <Building2 className="w-4 h-4 text-muted-foreground" />
                                        <span>{proveedorVer.contactName}</span>
                                    </div>
                                )}
                                {proveedorVer.phone && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <Phone className="w-4 h-4 text-muted-foreground" />
                                        <span>{proveedorVer.phone}</span>
                                    </div>
                                )}
                                {proveedorVer.email && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <Mail className="w-4 h-4 text-muted-foreground" />
                                        <span>{proveedorVer.email}</span>
                                    </div>
                                )}
                                {(proveedorVer.address || proveedorVer.city || proveedorVer.state) && (
                                    <div className="flex items-start gap-2 text-sm">
                                        <MapPin className="w-4 h-4 text-muted-foreground mt-0.5" />
                                        <div>
                                            {proveedorVer.address && <p>{proveedorVer.address}</p>}
                                            <p>{[proveedorVer.city, proveedorVer.state].filter(Boolean).join(', ')}</p>
                                        </div>
                                    </div>
                                )}
                                {proveedorVer.paymentTerms && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <FileText className="w-4 h-4 text-muted-foreground" />
                                        <span>Condiciones: {proveedorVer.paymentTerms}</span>
                                    </div>
                                )}
                            </div>

                            {proveedorVer.notes && (
                                <div className="bg-muted p-3 rounded-lg">
                                    <p className="text-sm text-muted-foreground">Notas:</p>
                                    <p className="text-sm mt-1">{proveedorVer.notes}</p>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                                <div className="text-center p-3 bg-muted rounded-lg">
                                    <p className="text-2xl font-bold">{formatearMonto(proveedorVer.totalCompras || 0)}</p>
                                    <p className="text-xs text-muted-foreground">Total en compras</p>
                                </div>
                                <div className="text-center p-3 bg-muted rounded-lg">
                                    <p className="text-2xl font-bold">{proveedorVer.cantidadCompras || 0}</p>
                                    <p className="text-xs text-muted-foreground">Órdenes de compra</p>
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Diálogo de confirmar eliminación */}
            <AlertDialog open={!!proveedorEliminar} onOpenChange={() => setProveedorEliminar(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Eliminar proveedor?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción eliminará o desactivará al proveedor "{proveedorEliminar?.name}".
                            Si tiene compras asociadas, se marcará como inactivo.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={eliminarProveedor}
                            className="bg-destructive text-destructive-foreground"
                        >
                            Eliminar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
