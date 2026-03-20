'use client';

import { useState, useEffect } from 'react';
import {
    BarChart3, Package, ShoppingCart, TrendingUp, TrendingDown,
    DollarSign, AlertTriangle, Layers, Warehouse, CreditCard,
    Banknote, Smartphone, Clock, FileSpreadsheet, RefreshCw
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
import { useCurrency } from '@/hooks/use-currency';

interface DashboardData {
    todaySales: number;
    todayOrders: number;
    weekSales: number;
    weekOrders: number;
    monthSales: number;
    monthOrders: number;
    lastMonthSales: number;
    totalProducts: number;
    totalCategories: number;
    inventoryValueSale: number;
    inventoryValueCost: number;
    ticketAverage: number;
    salesByMethod: { method: string; total: number }[];
    topProducts: { product: any; quantity: number; total: number }[];
    salesByCategory: { category: string; total: number; percentage: number }[];
    lowStockProducts: any[];
    recentSales: any[];
    salesChart: { date: string; sales: number; orders: number }[];
}

const METHOD_ICONS: Record<string, any> = {
    cash:     Banknote,
    card:     CreditCard,
    transfer: Smartphone,
}
const METHOD_LABELS: Record<string, string> = {
    cash:     'Efectivo',
    card:     'Tarjeta',
    transfer: 'SINPE',
}

export function AdminPanel() {
    const { format: fmt } = useCurrency();
    const [data,    setData]    = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);

    const load = async () => {
        setLoading(true);
        try {
            const res  = await fetch('/api/reports');
            const json = await res.json();
            if (json.success) {
                setData(json.data);
            } else {
                toast.error(json.error ?? 'Error al cargar el dashboard');
            }
        } catch {
            toast.error('No se pudo conectar con el servidor');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const formatDate = (d: string | Date) =>
        new Date(d).toLocaleString('es-CR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

    const variation = data && data.lastMonthSales > 0
        ? ((data.monthSales - data.lastMonthSales) / data.lastMonthSales) * 100
        : null;

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
            </div>
        );
    }

    return (
        <ScrollArea className="flex-1 p-6">
            <div className="max-w-7xl mx-auto space-y-6">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">Dashboard</h1>
                        <p className="text-muted-foreground">Resumen de tu negocio</p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={load}>
                            <RefreshCw className="w-4 h-4 mr-1.5" /> Actualizar
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => window.location.href = '/settings?tab=export'}>
                            <FileSpreadsheet className="w-4 h-4 mr-1.5" /> Exportar
                        </Button>
                    </div>
                </div>

                {/* KPI cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <StatCard title="Productos" value={data?.totalProducts ?? 0}
                        subtitle="Activos en catálogo" icon={Package}
                        color="text-emerald-600" bg="bg-emerald-50 dark:bg-emerald-950" />
                    <StatCard title="Categorías" value={data?.totalCategories ?? 0}
                        subtitle="Categorías activas" icon={Layers}
                        color="text-blue-600" bg="bg-blue-50 dark:bg-blue-950" />
                    <StatCard title="Valor Inventario" value={fmt(data?.inventoryValueSale ?? 0)}
                        subtitle="A precio de venta" icon={Warehouse}
                        color="text-purple-600" bg="bg-purple-50 dark:bg-purple-950" />
                    <StatCard title="Ventas Totales" value={data?.monthOrders ?? 0}
                        subtitle="Este mes" icon={ShoppingCart}
                        color="text-orange-600" bg="bg-orange-50 dark:bg-orange-950" />
                </div>

                {/* Sales summary */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="w-5 h-5" /> Resumen de Ventas
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* Hoy */}
                            <div className="p-4 bg-green-50 dark:bg-green-950 rounded-xl space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-green-700 dark:text-green-300">Hoy</span>
                                    <DollarSign className="w-4 h-4 text-green-600" />
                                </div>
                                <p className="text-3xl font-bold text-green-700 dark:text-green-300">
                                    {fmt(data?.todaySales ?? 0)}
                                </p>
                                <p className="text-sm text-green-600">{data?.todayOrders ?? 0} ventas</p>
                            </div>

                            {/* Esta semana */}
                            <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-xl space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Esta semana</span>
                                    <BarChart3 className="w-4 h-4 text-blue-600" />
                                </div>
                                <p className="text-3xl font-bold text-blue-700 dark:text-blue-300">
                                    {fmt(data?.weekSales ?? 0)}
                                </p>
                                <p className="text-sm text-blue-600">{data?.weekOrders ?? 0} ventas</p>
                            </div>

                            {/* Este mes */}
                            <div className="p-4 bg-purple-50 dark:bg-purple-950 rounded-xl space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-purple-700 dark:text-purple-300">Este mes</span>
                                    {variation !== null && (
                                        <span className={`text-xs font-medium flex items-center gap-0.5 ${variation >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                                            {variation >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                                            {Math.abs(variation).toFixed(1)}%
                                        </span>
                                    )}
                                </div>
                                <p className="text-3xl font-bold text-purple-700 dark:text-purple-300">
                                    {fmt(data?.monthSales ?? 0)}
                                </p>
                                <p className="text-sm text-purple-600">{data?.monthOrders ?? 0} ventas</p>
                            </div>
                        </div>

                        <Separator className="my-4" />

                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex items-center gap-3">
                                <div className="bg-muted p-2.5 rounded-lg">
                                    <CreditCard className="w-5 h-5 text-muted-foreground" />
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">Ticket Promedio</p>
                                    <p className="text-lg font-bold">{fmt(data?.ticketAverage ?? 0)}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="bg-muted p-2.5 rounded-lg">
                                    <Warehouse className="w-5 h-5 text-muted-foreground" />
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">Margen inventario</p>
                                    <p className="text-lg font-bold">{fmt((data?.inventoryValueSale ?? 0) - (data?.inventoryValueCost ?? 0))}</p>
                                </div>
                            </div>
                        </div>

                        {/* Payment method breakdown */}
                        {data?.salesByMethod && data.salesByMethod.length > 0 && (
                            <>
                                <Separator className="my-4" />
                                <p className="text-sm font-medium mb-3">Ventas por método de pago — este mes</p>
                                <div className="grid grid-cols-3 gap-3">
                                    {data.salesByMethod.map(m => {
                                        const Icon = METHOD_ICONS[m.method] ?? DollarSign;
                                        return (
                                            <div key={m.method} className="p-3 bg-muted rounded-lg text-center">
                                                <Icon className="w-4 h-4 mx-auto mb-1 text-muted-foreground" />
                                                <p className="text-xs text-muted-foreground">{METHOD_LABELS[m.method] ?? m.method}</p>
                                                <p className="text-sm font-bold mt-0.5">{fmt(m.total)}</p>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* Stock bajo + últimas ventas */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className={data?.lowStockProducts?.length ? 'border-yellow-200 dark:border-yellow-900' : ''}>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <AlertTriangle className={`w-5 h-5 ${data?.lowStockProducts?.length ? 'text-yellow-500' : 'text-muted-foreground'}`} />
                                Stock Bajo
                            </CardTitle>
                            <CardDescription>Productos que necesitan reposición</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {data?.lowStockProducts?.length ? (
                                <div className="space-y-2">
                                    {data.lowStockProducts.map((p: any) => (
                                        <div key={p.id} className="flex items-center justify-between p-2 bg-muted rounded-lg">
                                            <div className="flex items-center gap-2">
                                                <div className="h-7 w-7 rounded bg-muted-foreground/10 flex items-center justify-center overflow-hidden">
                                                    {p.image
                                                        ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                                                        : <Package className="h-3.5 w-3.5 text-muted-foreground" />}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium">{p.name}</p>
                                                    <p className="text-xs text-muted-foreground">Mín: {p.minStock}</p>
                                                </div>
                                            </div>
                                            <Badge variant="destructive" className="text-xs">
                                                {p.stock ?? 0}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    <Package className="w-10 w-10 mx-auto mb-2 opacity-40" />
                                    <p className="text-sm">Todo el inventario está bien</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Clock className="w-5 h-5" /> Últimas Ventas
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {data?.recentSales?.length ? (
                                <div className="space-y-2">
                                    {data.recentSales.map((sale: any) => {
                                        const method = sale.payments?.[0]?.method ?? 'cash';
                                        const Icon   = METHOD_ICONS[method] ?? Banknote;
                                        return (
                                            <div key={sale.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                                                <div className="flex items-center gap-3">
                                                    <Icon className="w-4 h-4 text-muted-foreground" />
                                                    <div>
                                                        <p className="text-sm font-medium">
                                                            {sale.receiptNumber ?? sale.id.slice(-6)}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {formatDate(sale.saleDate)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-bold text-primary text-sm">{fmt(sale.total)}</p>
                                                    <p className="text-xs text-muted-foreground">{sale.items?.length ?? 0} ítems</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    <ShoppingCart className="w-10 h-10 mx-auto mb-2 opacity-40" />
                                    <p className="text-sm">No hay ventas aún</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Top products */}
                {data?.topProducts?.length ? (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <TrendingUp className="w-5 h-5" /> Productos Más Vendidos
                            </CardTitle>
                            <CardDescription>Top 10 del mes en curso</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                {data.topProducts.map((p, i) => (
                                    <div key={i} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
                                                ${i === 0 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40' :
                                                  i === 1 ? 'bg-gray-100 text-gray-700 dark:bg-gray-800' :
                                                  i === 2 ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40' :
                                                  'bg-muted text-muted-foreground'}`}>
                                                {i + 1}
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium">{p.product?.name ?? 'Producto eliminado'}</p>
                                                <p className="text-xs text-muted-foreground">{p.quantity} unidades</p>
                                            </div>
                                        </div>
                                        <p className="font-bold text-primary">{fmt(p.total)}</p>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                ) : null}

                {/* Management tabs */}
                <Tabs defaultValue="productos" className="space-y-4">
                    <TabsList className="grid w-full grid-cols-2 max-w-md">
                        <TabsTrigger value="productos" className="gap-2">
                            <Package className="w-4 h-4" /> Productos
                        </TabsTrigger>
                        <TabsTrigger value="ventas" className="gap-2">
                            <ShoppingCart className="w-4 h-4" /> Ventas
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="productos"><ProductManagement /></TabsContent>
                    <TabsContent value="ventas"><SalesHistory /></TabsContent>
                </Tabs>
            </div>
        </ScrollArea>
    );
}

function StatCard({ title, value, subtitle, icon: Icon, color, bg }: {
    title: string; value: string | number; subtitle: string;
    icon: any; color: string; bg: string;
}) {
    return (
        <Card>
            <CardContent className="p-4">
                <div className="flex items-start justify-between">
                    <div className="space-y-1">
                        <p className="text-xs text-muted-foreground">{title}</p>
                        <p className="text-2xl font-bold">{value}</p>
                        <p className="text-xs text-muted-foreground">{subtitle}</p>
                    </div>
                    <div className={`p-2 rounded-lg ${bg}`}>
                        <Icon className={`w-5 h-5 ${color}`} />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
