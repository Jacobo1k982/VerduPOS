import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getUserFromRequest } from '@/lib/auth'

// GET - Dashboard metrics
export async function GET(request: NextRequest) {
    try {
        const user = await getUserFromRequest(request)
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const branchId = searchParams.get('branchId') || user.branchId

        const today = new Date()
        today.setHours(0, 0, 0, 0)

        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
        const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)

        const whereBranch = branchId ? { branchId } : {}
        const whereCompany = { companyId: user.companyId }

        // Today's sales
        const todaySales = await db.sale.aggregate({
            where: {
                ...whereCompany,
                ...whereBranch,
                saleDate: { gte: today },
                status: 'completed'
            },
            _sum: { total: true },
            _count: true
        })

        // Month sales
        const monthSales = await db.sale.aggregate({
            where: {
                ...whereCompany,
                ...whereBranch,
                saleDate: { gte: startOfMonth },
                status: 'completed'
            },
            _sum: { total: true },
            _count: true
        })

        // Last month sales (for comparison)
        const lastMonthSales = await db.sale.aggregate({
            where: {
                ...whereCompany,
                ...whereBranch,
                saleDate: {
                    gte: startOfLastMonth,
                    lt: startOfMonth
                },
                status: 'completed'
            },
            _sum: { total: true }
        })

        // Top products
        const topProducts = await db.saleItem.groupBy({
            by: ['productId'],
            where: {
                sale: {
                    ...whereCompany,
                    ...whereBranch,
                    saleDate: { gte: startOfMonth },
                    status: 'completed'
                }
            },
            _sum: {
                quantity: true,
                total: true
            },
            orderBy: {
                _sum: { total: 'desc' }
            },
            take: 10
        })

        // Get product details
        const productIds = topProducts.map((p: Record<string, unknown>) => p.productId)
        const products = await db.product.findMany({
            where: { id: { in: productIds } }
        })

        const topProductsWithDetails = topProducts.map((item: Record<string, unknown>) => ({
            product: products.find((p: Record<string, unknown>) => p.id === item.productId),
            quantity: item._sum?.quantity ?? 0,
            total: item._sum?.total ?? 0
        }))

        // Sales by category
        const salesByCategory = await db.$queryRaw`
      SELECT c.name as category, SUM(si.total) as total
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      JOIN products p ON si.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE s.company_id = ${user.companyId}
        AND s.sale_date >= ${startOfMonth}
        AND s.status = 'completed'
        ${branchId ? db.$queryRaw`AND s.branch_id = ${branchId}` : db.$queryRaw``}
      GROUP BY c.name
      ORDER BY total DESC
    ` as { category: string; total: number }[]

        const categoryTotal = salesByCategory.reduce((sum: number, c: { category: string; total: number }) => sum + (c.total || 0), 0)
        const salesByCategoryWithPercentage = salesByCategory.map((c: { category: string; total: number }) => ({
            category: c.category || 'Sin categoría',
            total: c.total || 0,
            percentage: categoryTotal > 0 ? ((c.total || 0) / categoryTotal) * 100 : 0
        }))

        // Low stock products
        const lowStockProducts = await db.$queryRaw`
      SELECT p.*, i.quantity as stock
      FROM products p
      LEFT JOIN inventory_items i ON p.id = i.product_id
      WHERE p.company_id = ${user.companyId}
        AND p.is_active = 1
        AND p.track_stock = 1
        ${branchId ? db.$queryRaw`AND i.branch_id = ${branchId}` : db.$queryRaw``}
        AND i.quantity <= p.min_stock
      ORDER BY i.quantity ASC
      LIMIT 10
    ` as Record<string, unknown>[]

        // Recent sales
        const recentSales = await db.sale.findMany({
            where: {
                ...whereCompany,
                ...whereBranch,
                status: 'completed'
            },
            include: {
                items: { take: 3, include: { product: true } },
                customer: true
            },
            orderBy: { saleDate: 'desc' },
            take: 5
        })

        // Sales chart (last 7 days)
        const chartData = []
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today)
            date.setDate(date.getDate() - i)
            const nextDate = new Date(date)
            nextDate.setDate(nextDate.getDate() + 1)

            const daySales = await db.sale.aggregate({
                where: {
                    ...whereCompany,
                    ...whereBranch,
                    saleDate: {
                        gte: date,
                        lt: nextDate
                    },
                    status: 'completed'
                },
                _sum: { total: true },
                _count: true
            })

            chartData.push({
                date: date.toISOString().split('T')[0],
                sales: daySales._sum.total || 0,
                orders: daySales._count
            })
        }

        return NextResponse.json({
            success: true,
            data: {
                todaySales: todaySales._sum.total || 0,
                todayOrders: todaySales._count,
                monthSales: monthSales._sum.total || 0,
                monthOrders: monthSales._count,
                lastMonthSales: lastMonthSales._sum.total || 0,
                topProducts: topProductsWithDetails,
                salesByCategory: salesByCategoryWithPercentage,
                lowStockProducts,
                recentSales,
                salesChart: chartData
            }
        })
    } catch (error) {
        console.error('Get reports error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al obtener reportes'
        }, { status: 500 })
    }
}
