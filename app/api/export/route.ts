import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, hasPermission } from '@/lib/auth'

// GET /api/export?type=sales|products|inventory&format=csv&from=&to=
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })

        // Role check
        if (!hasPermission(user.role, ['manager'])) {
            return NextResponse.json({  success: false, error: 'Sin permisos para esta acción' }, { status: 403 })
        }

        const { searchParams } = new URL(request.url)
        const type   = searchParams.get('type')   || 'sales'
        const from   = searchParams.get('from')
        const to     = searchParams.get('to')

        const whereBase = { companyId: user.companyId }
        let csv = ''

        if (type === 'sales') {
            const where: Record<string, unknown> = { ...whereBase, status: 'completed' }
            if (from || to) {
                where.saleDate = {}
                if (from) (where.saleDate as Record<string,unknown>).gte = new Date(from)
                if (to)   (where.saleDate as Record<string,unknown>).lte = new Date(to + 'T23:59:59')
            }
            const sales = await db.sale.findMany({
                where,
                include: { customer: true, payments: true, items: { include: { product: true } } },
                orderBy: { saleDate: 'desc' },
                take: 5000
            })

            const rows = [
                ['Tiquete', 'Fecha', 'Cliente', 'Método pago', 'Referencia', 'Subtotal', 'IVA', 'Descuento', 'Total'].join(',')
            ]
            for (const s of sales) {
                const method = s.payments.map((p: any) => p.method).join('+')
                const ref    = s.payments.map((p: any) => p.reference || '').join('+')
                rows.push([
                    s.receiptNumber ?? s.id.slice(-6),
                    new Date(s.saleDate).toLocaleString('es-CR'),
                    csv_esc(s.customer?.name ?? 'General'),
                    method,
                    csv_esc(ref),
                    s.subtotal.toFixed(2),
                    s.taxAmount.toFixed(2),
                    s.discountAmount.toFixed(2),
                    s.total.toFixed(2),
                ].join(','))
            }
            csv = rows.join('\n')
        }

        else if (type === 'sales_detail') {
            const where: Record<string, unknown> = { ...whereBase, status: 'completed' }
            if (from || to) {
                where.saleDate = {}
                if (from) (where.saleDate as Record<string,unknown>).gte = new Date(from)
                if (to)   (where.saleDate as Record<string,unknown>).lte = new Date(to + 'T23:59:59')
            }
            const sales = await db.sale.findMany({
                where,
                include: { items: { include: { product: true } } },
                orderBy: { saleDate: 'desc' },
                take: 5000
            })
            const rows = [['Tiquete', 'Fecha', 'Producto', 'Cantidad', 'Unidad', 'Precio Unitario', 'Descuento', 'Total Línea'].join(',')]
            for (const s of sales) {
                for (const item of s.items as any[]) {
                    rows.push([
                        s.receiptNumber ?? s.id.slice(-6),
                        new Date(s.saleDate).toLocaleString('es-CR'),
                        csv_esc(item.product?.name ?? ''),
                        item.quantity,
                        item.product?.unit ?? '',
                        item.unitPrice.toFixed(2),
                        item.discountAmount.toFixed(2),
                        item.total.toFixed(2),
                    ].join(','))
                }
            }
            csv = rows.join('\n')
        }

        else if (type === 'products') {
            const products = await db.product.findMany({
                where: whereBase,
                include: { category: true },
                orderBy: { name: 'asc' }
            })
            const rows = [['Nombre', 'SKU', 'Categoría', 'Precio Costo', 'Precio Venta', 'Unidad', 'IVA %', 'Activo'].join(',')]
            for (const p of products as any[]) {
                rows.push([
                    csv_esc(p.name),
                    csv_esc(p.sku ?? ''),
                    csv_esc(p.category?.name ?? ''),
                    p.costPrice.toFixed(2),
                    p.salePrice.toFixed(2),
                    p.unit,
                    p.taxRate ?? 0,
                    p.isActive ? 'Sí' : 'No',
                ].join(','))
            }
            csv = rows.join('\n')
        }

        else if (type === 'inventory') {
            const items = await db.inventoryItem.findMany({
                where: { product: whereBase },
                include: { product: { include: { category: true } } },
                orderBy: { quantity: 'asc' }
            })
            const rows = [['Producto', 'Categoría', 'Stock', 'Unidad', 'Stock Mínimo', 'Estado'].join(',')]
            for (const i of items as any[]) {
                const estado = i.quantity <= i.product.minStock ? 'Stock bajo' : 'Normal'
                rows.push([
                    csv_esc(i.product.name),
                    csv_esc(i.product.category?.name ?? ''),
                    i.quantity,
                    i.product.unit,
                    i.product.minStock,
                    estado,
                ].join(','))
            }
            csv = rows.join('\n')
        }

        else if (type === 'libro_ventas') {
            // Libro de ventas mensual para Hacienda (régimen simplificado)
            const where: Record<string, unknown> = { ...whereBase, status: 'completed' }
            if (from || to) {
                where.saleDate = {}
                if (from) (where.saleDate as Record<string,unknown>).gte = new Date(from)
                if (to)   (where.saleDate as Record<string,unknown>).lte = new Date(to + 'T23:59:59')
            }
            const sales = await db.sale.findMany({ where, orderBy: { saleDate: 'asc' }, take: 5000 })
            const rows = [
                ['Número', 'Fecha', 'Total Venta', 'IVA', 'Total sin IVA'].join(',')
            ]
            let totalVentas = 0, totalIVA = 0
            for (const s of sales as any[]) {
                totalVentas += s.total
                totalIVA    += s.taxAmount
                rows.push([
                    s.receiptNumber ?? s.id.slice(-6),
                    new Date(s.saleDate).toLocaleDateString('es-CR'),
                    s.total.toFixed(2),
                    s.taxAmount.toFixed(2),
                    (s.total - s.taxAmount).toFixed(2),
                ].join(','))
            }
            rows.push(['', 'TOTALES', totalVentas.toFixed(2), totalIVA.toFixed(2), (totalVentas - totalIVA).toFixed(2)].join(','))
            csv = rows.join('\n')
        }

        else {
            return NextResponse.json({ success: false, error: 'Tipo no válido' }, { status: 400 })
        }

        // BOM for Excel UTF-8 compatibility
        const bom = '\uFEFF'
        const filename = `verdupos_${type}_${new Date().toISOString().split('T')[0]}.csv`

        return new NextResponse(bom + csv, {
            status: 200,
            headers: {
                'Content-Type': 'text/csv; charset=utf-8',
                'Content-Disposition': `attachment; filename="${filename}"`,
            }
        })
    } catch (e) {
        console.error(e)
        return NextResponse.json({ success: false, error: 'Error al exportar' }, { status: 500 })
    }
}

function csv_esc(val: string): string {
    if (!val) return ''
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
        return `"${val.replace(/"/g, '""')}"`
    }
    return val
}
