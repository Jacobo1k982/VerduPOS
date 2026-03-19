'use client';

// ==========================================
// PANEL DE ADMINISTRACIÓN
// Dashboard y gestión completa
// ==========================================

import { useState, useEffect } from 'react';
import {
    BarChart3,
    Package,
    ShoppingCart,
    TrendingUp,
    DollarSign,
    AlertTriangle,
    FileSpreadsheet,
    Layers,
    Warehouse,
    CreditCard,
    Banknote,
    Smartphone,
    Clock,
    ArrowUpRight,
    ArrowDownRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ProductManagement } from './product-management';
import { SalesHistory } from './sales-history';
import { toast } from 'sonner';

interface DashboardStats {
    // Generales
    totalProductos: number;
    totalCategorias: number;
    valorInventarioCosto: number;
    valorInventarioVenta: number;
    totalVentas: number;

    // Ventas
    ventasHoy: number;
    cantidadVentasHoy: number;
    ventasSemana: number;
    cantidadVentasSemana: number;
    ventasMes: number;
    cantidadVentasMes: number;
    ticketPromedio: number;

    // Productos
    productosMasVendidos: any[];
    productosStockBajo: any[];

    // Financieras
    gananciaEstimada: number;
    ventasPorMetodo: any[];

    // Historial
    ultimasVentas: any[];
}

export function AdminPanel() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch('/api/dashboard');
                const data = await res.json();
                if (data.success) {
                    setStats(data.data);
                }
            } catch (error) {
                console.error('Error:', error);
                toast.error('Error al cargar estadísticas');
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    const formatearColones = (valor: number) => {
        return `₡${valor.toLocaleString('es-CR', { maximumFractionDigits: 0 })}`;
    };

    const formatearFecha = (fecha: string | Date) => {
        return new Date(fecha).toLocaleString('es-CR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <ScrollArea className="flex-1 p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">Panel de Administración</h1>
                        <p className="text-muted-foreground">Resumen de ventas y gestión del negocio</p>
                    </div>
                    <Button variant="outline" className="gap-2">
                        <FileSpreadsheet className="w-4 h-4" />
                        Exportar Reporte
                    </Button>
                </div>

                {/* Estadísticas del Sistema */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <StatCard
                        title="Productos"
                        value={stats?.totalProductos || 0}
                        subtitle="Activos en catálogo"
                        icon={Package}
                        color="text-emerald-600"
                        bgColor="bg-emerald-50 dark:bg-emerald-950"
                    />
                    <StatCard
                        title="Categorías"
                        value={stats?.totalCategorias || 0}
                        subtitle="Categorías activas"
                        icon={Layers}
                        color="text-blue-600"
                        bgColor="bg-blue-50 dark:bg-blue-950"
                    />
                    <StatCard
                        title="Valor Inventario"
                        value={formatearColones(stats?.valorInventarioVenta || 0)}
                        subtitle="A precio de venta"
                        icon={Warehouse}
                        color="text-purple-600"
                        bgColor="bg-purple-50 dark:bg-purple-950"
                    />
                    <StatCard
                        title="Total Ventas"
                        value={stats?.totalVentas || 0}
                        subtitle="Ventas históricas"
                        icon={ShoppingCart}
                        color="text-orange-600"
                        bgColor="bg-orange-50 dark:bg-orange-950"
                    />
                </div>

                {/* Estadísticas de Ventas */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="w-5 h-5" />
                            Resumen de Ventas
                        </CardTitle>
                        <CardDescription>Métricas de ventas por período</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Ventas Hoy */}
                            <div className="space-y-4 p-4 bg-green-50 dark:bg-green-950 rounded-xl">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-green-700 dark:text-green-300">Hoy</span>
                                    <div className="bg-green-100 dark:bg-green-900 p-2 rounded-lg">
                                        <DollarSign className="w-5 h-5 text-green-600" />
                                    </div>
                                </div>
                                <div>
                                    <p className="text-3xl font-bold text-green-700 dark:text-green-300">
                                        {formatearColones(stats?.ventasHoy || 0)}
                                    </p>
                                    <p className="text-sm text-green-600 dark:text-green-400">
                                        {stats?.cantidadVentasHoy || 0} ventas realizadas
                                    </p>
                                </div>
                            </div>

                            {/* Ventas Semana */}
                            <div className="space-y-4 p-4 bg-blue-50 dark:bg-blue-950 rounded-xl">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Esta Semana</span>
                                    <div className="bg-blue-100 dark:bg-blue-900 p-2 rounded-lg">
                                        <BarChart3 className="w-5 h-5 text-blue-600" />
                                    </div>
                                </div>
                                <div>
                                    <p className="text-3xl font-bold text-blue-700 dark:text-blue-300">
                                        {formatearColones(stats?.ventasSemana || 0)}
                                    </p>
                                    <p className="text-sm text-blue-600 dark:text-blue-400">
                                        {stats?.cantidadVentasSemana || 0} ventas realizadas
                                    </p>
                                </div>
                            </div>

                            {/* Ventas Mes */}
                            <div className="space-y-4 p-4 bg-purple-50 dark:bg-purple-950 rounded-xl">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-purple-700 dark:text-purple-300">Este Mes</span>
                                    <div className="bg-purple-100 dark:bg-purple-900 p-2 rounded-lg">
                                        <TrendingUp className="w-5 h-5 text-purple-600" />
                                    </div>
                                </div>
                                <div>
                                    <p className="text-3xl font-bold text-purple-700 dark:text-purple-300">
                                        {formatearColones(stats?.ventasMes || 0)}
                                    </p>
                                    <p className="text-sm text-purple-600 dark:text-purple-400">
                                        {stats?.cantidadVentasMes || 0} ventas realizadas
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Métricas adicionales */}
                        <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t">
                            <div className="flex items-center gap-4">
                                <div className="bg-muted p-3 rounded-lg">
                                    <CreditCard className="w-6 h-6 text-muted-foreground" />
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">Ticket Promedio</p>
                                    <p className="text-xl font-bold">{formatearColones(stats?.ticketPromedio || 0)}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="bg-green-100 dark:bg-green-900 p-3 rounded-lg">
                                    <ArrowUpRight className="w-6 h-6 text-green-600" />
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">Ganancia Estimada Hoy</p>
                                    <p className="text-xl font-bold text-green-600">{formatearColones(stats?.gananciaEstimada || 0)}</p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Alertas y Productos Destacados */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Stock Bajo */}
                    <Card className={stats?.productosStockBajo && stats.productosStockBajo.length > 0 ? "border-yellow-200 dark:border-yellow-900" : ""}>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <AlertTriangle className={`w-5 h-5 ${stats?.productosStockBajo && stats.productosStockBajo.length > 0 ? 'text-yellow-500' : 'text-muted-foreground'}`} />
                                Productos con Stock Bajo
                            </CardTitle>
                            <CardDescription>Productos que necesitan reposición</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {stats?.productosStockBajo && stats.productosStockBajo.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {stats.productosStockBajo.map((p: any) => (
                                        <Badge
                                            key={p.id}
                                            variant="outline"
                                            className="bg-yellow-50 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800 px-3 py-1.5"
                                        >
                                            <AlertTriangle className="w-3 h-3 mr-1.5" />
                                            {p.nombre} ({p.stock.toFixed(p.unidad === 'unidad' ? 0 : 1)} {p.unidad === 'unidad' ? 'unid.' : 'kg'})
                                        </Badge>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                    <p>No hay productos con stock bajo</p>
                                    <p className="text-sm">Todos los productos tienen suficiente inventario</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Últimas Ventas */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Clock className="w-5 h-5" />
                                Últimas Ventas
                            </CardTitle>
                            <CardDescription>Actividad reciente del POS</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {stats?.ultimasVentas && stats.ultimasVentas.length > 0 ? (
                                <div className="space-y-3">
                                    {stats.ultimasVentas.map((venta: any) => (
                                        <div
                                            key={venta.id}
                                            className="flex items-center justify-between p-3 bg-muted rounded-lg"
                                        >
                                            <div className="flex items-center gap-3">
                                                {venta.metodoPago === 'efectivo' ? (
                                                    <Banknote className="w-5 h-5 text-green-600" />
                                                ) : venta.metodoPago === 'sinpe' ? (
                                                    <Smartphone className="w-5 h-5 text-blue-600" />
                                                ) : (
                                                    <CreditCard className="w-5 h-5 text-purple-600" />
                                                )}
                                                <div>
                                                    <p className="font-medium">{venta.numeroVenta}</p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {formatearFecha(venta.createdAt)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-bold text-primary">{formatearColones(venta.total)}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {venta.detalles?.length || 0} items
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                    <p>No hay ventas registradas</p>
                                    <p className="text-sm">Las ventas aparecerán aquí cuando se realicen</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Productos Más Vendidos */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="w-5 h-5" />
                            Productos Más Vendidos
                        </CardTitle>
                        <CardDescription>Top 5 productos de los últimos 30 días</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {stats?.productosMasVendidos && stats.productosMasVendidos.length > 0 ? (
                            <div className="space-y-3">
                                {stats.productosMasVendidos.map((p: any, index: number) => (
                                    <div
                                        key={p.productoId}
                                        className="flex items-center justify-between p-4 bg-muted rounded-lg"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${index === 0 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300' :
                                                    index === 1 ? 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' :
                                                        index === 2 ? 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300' :
                                                            'bg-muted text-muted-foreground'
                                                }`}>
                                                {index + 1}
                                            </div>
                                            <div>
                                                <p className="font-medium">{p.producto?.nombre || 'Producto eliminado'}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    {p.cantidadVendida.toFixed(1)} unidades vendidas
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-primary text-lg">
                                                {formatearColones(p.totalVendido)}
                                            </p>
                                            <p className="text-xs text-muted-foreground">en ventas</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-12 text-muted-foreground">
                                <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
                                <p className="text-lg font-medium">Sin datos de ventas</p>
                                <p className="text-sm mt-1">Los productos más vendidos aparecerán aquí cuando realices ventas</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Tabs de gestión */}
                <Tabs defaultValue="productos" className="space-y-4">
                    <TabsList className="grid w-full grid-cols-2 max-w-md">
                        <TabsTrigger value="productos" className="gap-2">
                            <Package className="w-4 h-4" />
                            Productos
                        </TabsTrigger>
                        <TabsTrigger value="ventas" className="gap-2">
                            <ShoppingCart className="w-4 h-4" />
                            Ventas
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="productos">
                        <ProductManagement />
                    </TabsContent>

                    <TabsContent value="ventas">
                        <SalesHistory />
                    </TabsContent>
                </Tabs>
            </div>
        </ScrollArea>
    );
}

// Componente de tarjeta de estadística
function StatCard({
    title,
    value,
    subtitle,
    icon: Icon,
    color,
    bgColor
}: {
    title: string;
    value: string | number;
    subtitle: string;
    icon: any;
    color: string;
    bgColor: string;
}) {
    return (
        <Card>
            <CardContent className="p-4">
                <div className="flex items-start justify-between">
                    <div className="space-y-1">
                        <p className="text-xs text-muted-foreground">{title}</p>
                        <p className="text-2xl font-bold">{typeof value === 'number' ? value : value}</p>
                        <p className="text-xs text-muted-foreground">{subtitle}</p>
                    </div>
                    <div className={`p-2 rounded-lg ${bgColor}`}>
                        <Icon className={`w-5 h-5 ${color}`} />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
