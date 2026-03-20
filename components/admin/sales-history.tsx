'use client';

// ==========================================
// HISTORIAL DE VENTAS
// Lista y detalles de ventas
// ==========================================

import { useState, useEffect } from 'react';
import {
    Search,
    Eye,
    Calendar,
    CreditCard,
    Banknote,
    Smartphone,
    XCircle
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
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { useCurrency } from '@/hooks/use-currency';
import type { Venta } from '@/types';

export function SalesHistory() {
    const [ventas, setVentas] = useState<Venta[]>([]);
    const { format: formatMonto } = useCurrency();
    const [loading, setLoading] = useState(true);
    const [ventaSeleccionada, setVentaSeleccionada] = useState<Venta | null>(null);
    const [fechaInicio, setFechaInicio] = useState('');
    const [fechaFin, setFechaFin] = useState('');

    useEffect(() => {
        fetchVentas();
    }, []);

    const fetchVentas = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (fechaInicio) params.append('startDate', fechaInicio);
            if (fechaFin) params.append('endDate', fechaFin);

            const res = await fetch(`/api/sales?${params.toString()}`);
            const data = await res.json();
            if (data.success) {
                setVentas(data.data);
            }
        } catch (error) {
            toast.error('Error al cargar ventas');
        } finally {
            setLoading(false);
        }
    };

    const getMetodoPagoIcon = (metodo: string) => {
        switch (metodo) {
            case 'efectivo':
                return <Banknote className="w-4 h-4 text-green-600" />;
            case 'sinpe':
                return <Smartphone className="w-4 h-4 text-blue-600" />;
            case 'tarjeta':
                return <CreditCard className="w-4 h-4 text-purple-600" />;
            default:
                return null;
        }
    };

    const getEstadoBadge = (estado: string) => {
        switch (estado) {
            case 'completada':
                return <Badge className="bg-green-500">Completada</Badge>;
            case 'cancelada':
                return <Badge variant="destructive">Cancelada</Badge>;
            case 'pendiente':
                return <Badge variant="secondary">Pendiente</Badge>;
            default:
                return <Badge>{estado}</Badge>;
        }
    };

    const formatearFecha = (fecha: Date | string) => {
        return new Date(fecha).toLocaleString('es-CR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Historial de Ventas</CardTitle>

                {/* Filtros */}
                <div className="flex gap-4 mt-4">
                    <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        <Input
                            type="date"
                            value={fechaInicio}
                            onChange={(e) => setFechaInicio(e.target.value)}
                            className="w-40"
                        />
                        <span className="text-muted-foreground">hasta</span>
                        <Input
                            type="date"
                            value={fechaFin}
                            onChange={(e) => setFechaFin(e.target.value)}
                            className="w-40"
                        />
                    </div>
                    <Button onClick={fetchVentas}>Buscar</Button>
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
                                    <TableHead>No. Venta</TableHead>
                                    <TableHead>Fecha</TableHead>
                                    <TableHead>Productos</TableHead>
                                    <TableHead>Método</TableHead>
                                    <TableHead>Estado</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {ventas.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                            No hay ventas en el período seleccionado
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    ventas.map((venta) => (
                                        <TableRow key={venta.id}>
                                            <TableCell className="font-medium">
                                                {venta.numeroVenta}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {formatearFecha(venta.createdAt)}
                                            </TableCell>
                                            <TableCell>
                                                {venta.detalles?.length || 0} items
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1">
                                                    {getMetodoPagoIcon(venta.metodoPago)}
                                                    <span className="capitalize text-sm">{venta.metodoPago}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {getEstadoBadge(venta.estado)}
                                            </TableCell>
                                            <TableCell className="text-right font-bold text-primary">
                                                {formatMonto(venta.total)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => setVentaSeleccionada(venta)}
                                                >
                                                    <Eye className="w-4 h-4" />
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

            {/* Diálogo de detalle de venta */}
            <Dialog open={!!ventaSeleccionada} onOpenChange={() => setVentaSeleccionada(null)}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Detalle de Venta {ventaSeleccionada?.numeroVenta}</DialogTitle>
                    </DialogHeader>

                    {ventaSeleccionada && (
                        <div className="space-y-4">
                            {/* Info general */}
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-muted-foreground">Fecha</p>
                                    <p className="font-medium">{formatearFecha(ventaSeleccionada.createdAt)}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Estado</p>
                                    {getEstadoBadge(ventaSeleccionada.estado)}
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Método de Pago</p>
                                    <div className="flex items-center gap-1 capitalize font-medium">
                                        {getMetodoPagoIcon(ventaSeleccionada.metodoPago)}
                                        {ventaSeleccionada.metodoPago}
                                    </div>
                                </div>
                                {ventaSeleccionada.clienteNombre && (
                                    <div>
                                        <p className="text-muted-foreground">Cliente</p>
                                        <p className="font-medium">{ventaSeleccionada.clienteNombre}</p>
                                    </div>
                                )}
                            </div>

                            <Separator />

                            {/* Productos */}
                            <div className="space-y-2">
                                <h4 className="font-semibold">Productos</h4>
                                {ventaSeleccionada.detalles?.map((detalle) => (
                                    <div
                                        key={detalle.id}
                                        className="flex justify-between items-center bg-muted p-3 rounded-lg"
                                    >
                                        <div>
                                            <p className="font-medium">{detalle.producto?.nombre || 'Producto'}</p>
                                            <p className="text-sm text-muted-foreground">
                                                {detalle.cantidad} x {formatMonto(detalle.precioUnitario)}
                                            </p>
                                        </div>
                                        <p className="font-bold">
                                            {formatMonto(detalle.subtotal)}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <Separator />

                            {/* Totales */}
                            <div className="space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span>{formatMonto(ventaSeleccionada.subtotal)}</span>
                                </div>
                                {ventaSeleccionada.descuento > 0 && (
                                    <div className="flex justify-between text-destructive">
                                        <span>Descuento</span>
                                        <span>-{formatMonto(ventaSeleccionada.descuento)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between text-xl font-bold">
                                    <span>Total</span>
                                    <span className="text-primary">
                                        {formatMonto(ventaSeleccionada.total)}
                                    </span>
                                </div>
                            </div>

                            {ventaSeleccionada.notas && (
                                <div className="bg-muted p-3 rounded-lg">
                                    <p className="text-sm text-muted-foreground">Notas:</p>
                                    <p>{ventaSeleccionada.notas}</p>
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </Card>
    );
}
