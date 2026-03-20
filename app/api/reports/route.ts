import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getUserFromRequest, hasPermission } from '@/lib/auth'

export async function GET(request: NextRequest) {
    try {
        const user = await getUserFromRequest(request)
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        // Role check
        if (!hasPermission(user.role, ['manager'])) {
            return NextResponse.json({ success: false, error: 'Sin permisos para esta acción' }, { status: 403 })
        }

        const { searchParams } = new URL(request.url)
        const branchId = searchParams.get('branchId') || user.branchId

        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const startOfMonth   = new Date(today.getFullYear(), today.getMonth(), 1)
        const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)

        const baseWhere = {
            companyId: user.companyId,
            ...(branchId ? { branchId } : {}),
            status: 'completed' as const,
        }

        // ── Today ─────────────────────────────────────────────────────────
        const todayAgg = await db.sale.aggregate({
            where: { ...baseWhere, saleDate: { gte: today } },
            _sum: { total: true },
            _count: true,
        })

        // ── This month ────────────────────────────────────────────────────
        const monthAgg = await db.sale.aggregate({
            where: { ...baseWhere, saleDate: { gte: startOfMonth } },
            _sum: { total: true },
            _count: true,
        })

        // ── Last month ────────────────────────────────────────────────────
        const lastMonthAgg = await db.sale.aggregate({
            where: { ...baseWhere, saleDate: { gte: startOfLastMonth, lt: startOfMonth } },
            _sum: { total: true },
        })

        // ── Total products & categories ──────────────────────────────────
        const [totalProducts, totalCategories] = await Promise.all([
            db.product.count({ where: { companyId: user.companyId, isActive: true } }),
            db.category.count({ where: { companyId: user.companyId, isActive: true } }),
        ])

        // ── Inventory value ───────────────────────────────────────────────
        const inventoryItems = await db.inventoryItem.findMany({
            where: { product: { companyId: user.companyId, isActive: true } },
            include: { product: { select: { salePrice: true, costPrice: true } } },
        })
        const inventoryValueSale = inventoryItems.reduce((s: number, i: any) => s + (i.quantity * i.product.salePrice), 0)
        const inventoryValueCost = inventoryItems.reduce((s: number, i: any) => s + (i.quantity * i.product.costPrice), 0)

        // ── Week sales ────────────────────────────────────────────────────
        const startOfWeek = new Date(today)
        startOfWeek.setDate(today.getDate() - today.getDay())
        const weekAgg = await db.sale.aggregate({
            where: { ...baseWhere, saleDate: { gte: startOfWeek }, status: 'completed' },
            _sum: { total: true },
            _count: true,
        })

        // ── Sales by payment method (month) ───────────────────────────────
        const salesByMethod = await db.payment.groupBy({
            by: ['method'],
            where: { sale: { ...baseWhere, saleDate: { gte: startOfMonth }, status: 'completed' } },
            _sum: { amount: true },
        })

        // ── Top products ──────────────────────────────────────────────────
        const topRaw = await db.saleItem.groupBy({
            by: ['productId'],
            where: {
                sale: { ...baseWhere, saleDate: { gte: startOfMonth } }
            },
            _sum: { quantity: true, total: true },
            orderBy: { _sum: { total: 'desc' } },
            take: 10,
        })

        const productIds = topRaw.map((r: any) => r.productId as string)
        const productDetails = await db.product.findMany({
            where: { id: { in: productIds } },
            include: { category: true },
        })

        const topProducts = topRaw.map((r: any) => ({
            product: productDetails.find((p: any) => p.id === r.productId) ?? null,
            quantity: r._sum?.quantity ?? 0,
            total:    r._sum?.total    ?? 0,
        })).filter((r: any) => r.product !== null)

        // ── Sales by category (Prisma, no raw SQL) ────────────────────────
        const categoryItems = await db.saleItem.findMany({
            where: {
                sale: { ...baseWhere, saleDate: { gte: startOfMonth } },
            },
            select: {
                total: true,
                product: { select: { category: { select: { name: true } } } },
            },
        })

        const catMap: Record<string, number> = {}
        for (const item of categoryItems) {
            const name = item.product?.category?.name ?? 'Sin categoría'
            catMap[name] = (catMap[name] ?? 0) + (item.total ?? 0)
        }
        const catTotal = Object.values(catMap).reduce((a, b) => a + b, 0)
        const salesByCategory = Object.entries(catMap)
            .sort((a, b) => b[1] - a[1])
            .map(([category, total]) => ({
                category,
                total: Math.round(total * 100) / 100,
                percentage: catTotal > 0 ? (total / catTotal) * 100 : 0,
            }))

        // ── Low stock (Prisma, no raw SQL) ────────────────────────────────
        const lowStockItems = await db.inventoryItem.findMany({
            where: {
                ...(branchId ? { branchId } : {}),
                product: {
                    companyId: user.companyId,
                    isActive: true,
                    trackStock: true,
                },
            },
            include: { product: true },
            orderBy: { quantity: 'asc' },
            take: 10,
        })

        const lowStockProducts = lowStockItems
            .filter((i: any) => i.quantity <= i.product.minStock)
            .map((i: any) => ({ ...i.product, stock: i.quantity }))

        // ── Recent sales ──────────────────────────────────────────────────
        const recentSales = await db.sale.findMany({
            where: { ...baseWhere },
            include: {
                items: { take: 3, include: { product: true } },
                customer: true,
            },
            orderBy: { saleDate: 'desc' },
            take: 5,
        })

        // ── Sales chart — last 7 days ─────────────────────────────────────
        const salesChart = []
        for (let i = 6; i >= 0; i--) {
            const day     = new Date(today)
            day.setDate(day.getDate() - i)
            const nextDay = new Date(day)
            nextDay.setDate(nextDay.getDate() + 1)

            const agg = await db.sale.aggregate({
                where: { ...baseWhere, saleDate: { gte: day, lt: nextDay } },
                _sum: { total: true },
                _count: true,
            })
            salesChart.push({
                date:   day.toISOString().split('T')[0],
                sales:  agg._sum.total ?? 0,
                orders: agg._count,
            })
        }

        return NextResponse.json({
            success: true,
            data: {
                todaySales:       todayAgg._sum.total    ?? 0,
                todayOrders:      todayAgg._count,
                weekSales:        weekAgg._sum.total     ?? 0,
                weekOrders:       weekAgg._count,
                monthSales:       monthAgg._sum.total    ?? 0,
                monthOrders:      monthAgg._count,
                lastMonthSales:   lastMonthAgg._sum.total ?? 0,
                totalProducts,
                totalCategories,
                inventoryValueSale: Math.round(inventoryValueSale * 100) / 100,
                inventoryValueCost: Math.round(inventoryValueCost * 100) / 100,
                ticketAverage: monthAgg._count > 0 ? (monthAgg._sum.total ?? 0) / monthAgg._count : 0,
                salesByMethod: salesByMethod.map((m: any) => ({ method: m.method, total: m._sum?.amount ?? 0 })),
                topProducts,
                salesByCategory,
                lowStockProducts,
                recentSales,
                salesChart,
            },
        })
    } catch (error) {
        console.error('Reports error:', error)
        return NextResponse.json({ success: false, error: 'Error al obtener reportes' }, { status: 500 })
    }
}
