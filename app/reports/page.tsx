'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import {
    TrendingUp, TrendingDown, DollarSign,
    ShoppingCart, Package, Calendar, AlertTriangle
} from 'lucide-react'
import {
    AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import type { DashboardMetrics } from '@/types'
import { RoleGuard } from '@/components/layout/role-guard'
import { useCurrency } from '@/hooks/use-currency'

const COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

export default function ReportsPage() {
    const { format: formatMonto } = useCurrency()
    const { isAuthenticated } = useAuthStore()
    const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (!isAuthenticated) return
        loadMetrics()
    }, [isAuthenticated])

    const loadMetrics = async () => {
        setIsLoading(true)
        setError(null)
        try {
            const res = await fetch('/api/reports')
            const data = await res.json()
            if (data.success) {
                setMetrics(data.data)
            } else {
                setError(data.error ?? 'Error al cargar reportes')
            }
        } catch (e) {
            setError('No se pudo conectar con el servidor')
            console.error(e)
        } finally {
            setIsLoading(false)
        }
    }

    if (!isAuthenticated) return null

    if (isLoading) return (
        <div className="space-y-6">
            <div className="h-8 w-48 bg-muted rounded animate-pulse" />
            <div className="grid gap-4 md:grid-cols-4">
                {[...Array(4)].map((_, i) => (
                    <Card key={i} className="animate-pulse">
                        <CardContent className="p-6">
                            <div className="h-4 bg-muted rounded w-24 mb-2" />
                            <div className="h-8 bg-muted rounded w-32" />
                        </CardContent>
                    </Card>
                ))}
            </div>
            <div className="h-64 bg-muted rounded animate-pulse" />
        </div>
    )

    if (error) return (
        <div className="flex flex-col items-center justify-center h-64 gap-4 text-center">
            <AlertTriangle className="h-12 w-12 text-destructive opacity-60" />
            <div>
                <p className="font-medium text-destructive">Error al cargar reportes</p>
                <p className="text-sm text-muted-foreground mt-1">{error}</p>
            </div>
            <Button onClick={loadMetrics}>Reintentar</Button>
        </div>
    )

    if (!metrics) return null

    return (
        <RoleGuard minRole="manager">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">Reportes</h1>
                        <p className="text-muted-foreground">Análisis y métricas de tu negocio</p>
                    </div>
                    <Button variant="outline" onClick={loadMetrics}>
                        <Calendar className="h-4 w-4 mr-2" />
                        Actualizar
                    </Button>
                </div>

                {/* KPI Cards */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {/* Ventas hoy */}
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center gap-4">
                                <div className="h-11 w-11 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                                    <DollarSign className="h-5 w-5 text-green-600" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-muted-foreground">Ventas Hoy</p>
                                    <p className="text-xl font-bold truncate">{formatMonto(metrics.todaySales)}</p>
                                    <p className="text-xs text-muted-foreground">{metrics.todayOrders} pedidos</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Ventas mes */}
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center gap-4">
                                <div className="h-11 w-11 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                                    <ShoppingCart className="h-5 w-5 text-blue-600" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-muted-foreground">Ventas del Mes</p>
                                    <p className="text-xl font-bold truncate">{formatMonto(metrics.monthSales)}</p>
                                    {(metrics.lastMonthSales > 0) && (
                                        <p className={`text-xs flex items-center gap-0.5 ${((metrics.monthSales - metrics.lastMonthSales) / metrics.lastMonthSales) * 100 >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                                            {((metrics.monthSales - metrics.lastMonthSales) / metrics.lastMonthSales) * 100 >= 0
                                                ? <TrendingUp className="h-3 w-3" />
                                                : <TrendingDown className="h-3 w-3" />}
                                            {Math.abs(((metrics.monthSales - metrics.lastMonthSales) / metrics.lastMonthSales) * 100).toFixed(1)}% vs mes anterior
                                        </p>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Ticket promedio */}
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center gap-4">
                                <div className="h-11 w-11 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center shrink-0">
                                    <TrendingUp className="h-5 w-5 text-purple-600" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-muted-foreground">Ticket Promedio</p>
                                    <p className="text-xl font-bold truncate">{formatMonto(ticketPromedio)}</p>
                                    <p className="text-xs text-muted-foreground">{metrics.monthOrders} pedidos</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Stock bajo */}
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center gap-4">
                                <div className="h-11 w-11 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                                    <Package className="h-5 w-5 text-amber-600" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-muted-foreground">Stock Bajo</p>
                                    <p className="text-xl font-bold">{metrics.lowStockProducts.length}</p>
                                    <p className="text-xs text-muted-foreground">productos</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Charts */}
                <Tabs defaultValue="sales">
                    <TabsList>
                        <TabsTrigger value="sales">Ventas</TabsTrigger>
                        <TabsTrigger value="products">Productos</TabsTrigger>
                        <TabsTrigger value="categories">Categorías</TabsTrigger>
                        <TabsTrigger value="stock">Stock Bajo</TabsTrigger>
                    </TabsList>

                    {/* ── Ventas ──────────────────────────────────────── */}
                    <TabsContent value="sales" className="space-y-6">
                        <div className="grid gap-6 lg:grid-cols-2">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Tendencia de Ventas</CardTitle>
                                    <CardDescription>Últimos 7 días</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="h-[280px]">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={metrics.salesChart}>
                                                <defs>
                                                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                                                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                                <XAxis dataKey="date" tickFormatter={v =>
                                                    new Date(v).toLocaleDateString('es-CR', { weekday: 'short' })
                                                } tick={{ fontSize: 11 }} />
                                                <YAxis tickFormatter={v => formatMonto(v)} tick={{ fontSize: 10 }} width={80} />
                                                <Tooltip formatter={(v: number) => [formatMonto(v), 'Ventas']} />
                                                <Area type="monotone" dataKey="sales" stroke="#22c55e" fill="url(#colorSales)" strokeWidth={2} />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Pedidos por Día</CardTitle>
                                    <CardDescription>Últimos 7 días</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="h-[280px]">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={metrics.salesChart}>
                                                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                                <XAxis dataKey="date" tickFormatter={v =>
                                                    new Date(v).toLocaleDateString('es-CR', { weekday: 'short' })
                                                } tick={{ fontSize: 11 }} />
                                                <YAxis tick={{ fontSize: 11 }} />
                                                <Tooltip />
                                                <Bar dataKey="orders" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Pedidos" />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Recent sales table */}
                        {metrics.recentSales.length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Ventas Recientes</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-2">
                                        {metrics.recentSales.map((sale: any) => (
                                            <div key={sale.id} className="flex items-center justify-between py-2 border-b last:border-0">
                                                <div>
                                                    <p className="text-sm font-medium">
                                                        {sale.customer?.name ?? 'Cliente general'}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {new Date(sale.saleDate).toLocaleString('es-CR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-bold text-green-600">{formatMonto(sale.total)}</p>
                                                    <Badge variant="secondary" className="text-xs">{sale.items?.length ?? 0} ítems</Badge>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </TabsContent>

                    {/* ── Productos ────────────────────────────────────── */}
                    <TabsContent value="products">
                        <Card>
                            <CardHeader>
                                <CardTitle>Productos más Vendidos</CardTitle>
                                <CardDescription>Top 10 del mes en curso</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {metrics.topProducts.length === 0 ? (
                                    <p className="text-center py-12 text-muted-foreground text-sm">Sin ventas registradas este mes</p>
                                ) : (
                                    <div className="h-[380px]">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={metrics.topProducts} layout="vertical">
                                                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                                <XAxis type="number" tickFormatter={v => formatMonto(v)} tick={{ fontSize: 10 }} width={80} />
                                                <YAxis type="category" dataKey="product.name" width={140} tick={{ fontSize: 11 }} />
                                                <Tooltip formatter={(v: number) => [formatMonto(v), 'Total vendido']} />
                                                <Bar dataKey="total" fill="#22c55e" radius={[0, 4, 4, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* ── Categorías ───────────────────────────────────── */}
                    <TabsContent value="categories">
                        <div className="grid gap-6 lg:grid-cols-2">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Ventas por Categoría</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {metrics.salesByCategory.length === 0 ? (
                                        <p className="text-center py-12 text-muted-foreground text-sm">Sin datos este mes</p>
                                    ) : (
                                        <div className="h-[280px]">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie
                                                        data={metrics.salesByCategory}
                                                        cx="50%" cy="50%"
                                                        innerRadius={55} outerRadius={95}
                                                        paddingAngle={4}
                                                        dataKey="total" nameKey="category"
                                                        label={({ category, percentage }) =>
                                                            `${category}: ${Number(percentage).toFixed(1)}%`
                                                        }
                                                        labelLine={false}
                                                    >
                                                        {metrics.salesByCategory.map((_, i) => (
                                                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                                        ))}
                                                    </Pie>
                                                    <Tooltip formatter={(v: number) => [formatMonto(v), 'Total']} />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Detalle por Categoría</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {metrics.salesByCategory.map((item, i) => (
                                            <div key={item.category}>
                                                <div className="flex items-center justify-between mb-1">
                                                    <div className="flex items-center gap-2">
                                                        <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                                                        <span className="text-sm font-medium">{item.category}</span>
                                                    </div>
                                                    <span className="text-sm font-bold">{formatMonto(item.total)}</span>
                                                </div>
                                                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                                    <div className="h-full rounded-full transition-all"
                                                        style={{ width: `${item.percentage}%`, backgroundColor: COLORS[i % COLORS.length] }} />
                                                </div>
                                                <p className="text-xs text-muted-foreground mt-0.5 text-right">{item.percentage.toFixed(1)}%</p>
                                            </div>
                                        ))}
                                        {metrics.salesByCategory.length === 0 && (
                                            <p className="text-center py-8 text-muted-foreground text-sm">Sin datos este mes</p>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    {/* ── Stock bajo ───────────────────────────────────── */}
                    <TabsContent value="stock">
                        <Card>
                            <CardHeader>
                                <CardTitle>Productos con Stock Bajo</CardTitle>
                                <CardDescription>Productos que necesitan reabastecimiento</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {metrics.lowStockProducts.length === 0 ? (
                                    <div className="text-center py-12 text-muted-foreground">
                                        <Package className="h-10 w-10 mx-auto mb-3 opacity-30" />
                                        <p className="text-sm">Todos los productos tienen stock suficiente</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {metrics.lowStockProducts.map((p: any) => (
                                            <div key={p.id} className="flex items-center justify-between p-3 border rounded-lg">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-8 w-8 rounded bg-muted flex items-center justify-center overflow-hidden">
                                                        {p.image
                                                            ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                                                            : <Package className="h-4 w-4 text-muted-foreground" />}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium">{p.name}</p>
                                                        <p className="text-xs text-muted-foreground">Mínimo: {p.minStock}</p>
                                                    </div>
                                                </div>
                                                <Badge variant="destructive" className="text-xs">
                                                    Stock: {p.stock}
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </RoleGuard>
    )
}