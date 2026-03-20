import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, hasPermission } from '@/lib/auth'

// GET - Get inventory status
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const branchId = searchParams.get('branchId') || user.branchId
        const lowStock = searchParams.get('lowStock') === 'true'
        const expiring = searchParams.get('expiring') === 'true'

        if (!branchId) {
            return NextResponse.json({ success: false, error: 'Se requiere una sucursal' }, { status: 400 })
        }

        const where: Record<string, unknown> = {
            branchId,
            product: {
                companyId: user.companyId,
                isActive: true
            }
        }

        if (lowStock) {
            // Raw query for low stock
            const lowStockItems = await db.$queryRaw`
        SELECT i.*, p.name as product_name, p.min_stock, p.unit, p.sale_price
        FROM inventory_items i
        JOIN products p ON i.product_id = p.id
        WHERE i.branch_id = ${branchId}
          AND p.company_id = ${user.companyId}
          AND p.is_active = 1
          AND p.track_stock = 1
          AND i.quantity <= p.min_stock
        ORDER BY i.quantity ASC
      ` as Record<string, unknown>[]

            return NextResponse.json({
                success: true,
                data: lowStockItems
            })
        }

        if (expiring) {
            // Products expiring soon
            const expiringItems = await db.inventoryItem.findMany({
                where: {
                    branchId,
                    expiryDate: {
                        lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Next 7 days
                        gte: new Date()
                    },
                    product: {
                        companyId: user.companyId,
                        isActive: true,
                        isPerishable: true
                    }
                },
                include: {
                    product: true
                },
                orderBy: { expiryDate: 'asc' }
            })

            return NextResponse.json({
                success: true,
                data: expiringItems
            })
        }

        const inventory = await db.inventoryItem.findMany({
            where,
            include: {
                product: {
                    include: { category: true }
                }
            },
            orderBy: {
                product: { name: 'asc' }
            }
        })

        return NextResponse.json({
            success: true,
            data: inventory
        })
    } catch (error) {
        console.error('Get inventory error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al obtener inventario'
        }, { status: 500 })
    }
}

// POST - Adjust inventory
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        // Role check
        if (!hasPermission(user.role, ['manager'])) {
            return NextResponse.json({ success: false, error: 'Sin permisos para esta acción' }, { status: 403 })
        }

        const body = await request.json()
        const { branchId, productId, quantity, type, reason, notes } = body

        const branch = branchId || user.branchId
        if (!branch) {
            return NextResponse.json({ success: false, error: 'Se requiere una sucursal' }, { status: 400 })
        }

        // Get current inventory
        const inventory = await db.inventoryItem.findFirst({
            where: { branchId: branch, productId }
        })

        if (!inventory) {
            // Create inventory if not exists
            const newInventory = await db.inventoryItem.create({
                data: {
                    branchId: branch,
                    productId,
                    quantity: quantity,
                    reserved: 0,
                    available: quantity,
                    avgCost: 0
                }
            })

            return NextResponse.json({
                success: true,
                data: newInventory
            })
        }

        const adjustmentQty = type === 'loss' || type === 'adjustment_out' ? -Math.abs(quantity) : Math.abs(quantity)

        // Update inventory
        const updatedInventory = await db.inventoryItem.update({
            where: { id: inventory.id },
            data: {
                quantity: { increment: adjustmentQty },
                available: { increment: adjustmentQty }
            }
        })

        // Create movement
        await db.inventoryMovement.create({
            data: {
                branchId: branch,
                productId,
                type: type || 'adjustment',
                quantity: adjustmentQty,
                reason,
                notes,
                userId: user.id
            }
        })

        return NextResponse.json({
            success: true,
            data: updatedInventory
        })
    } catch (error) {
        console.error('Adjust inventory error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al ajustar inventario'
        }, { status: 500 })
    }
}
