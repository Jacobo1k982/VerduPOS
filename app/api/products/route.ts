import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, hasPermission } from '@/lib/auth'

// GET - List products
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const categoryId = searchParams.get('categoryId')
        const search = searchParams.get('search')
        const includeStock = searchParams.get('includeStock') === 'true'
        const branchId = user.branchId || searchParams.get('branchId')

        const where: Record<string, unknown> = {
            companyId: user.companyId,
            isActive: true
        }

        if (categoryId) {
            where.categoryId = categoryId
        }

        if (search) {
            where.OR = [
                { name: { contains: search } },
                { sku: { contains: search } },
                { barcode: { contains: search } }
            ]
        }

        const products = await db.product.findMany({
            where,
            include: {
                category: true,
                ...(includeStock && branchId ? {
                    inventory: {
                        where: { branchId }
                    }
                } : {})
            },
            orderBy: { name: 'asc' }
        })

        // Transform products to include stock
        const productsWithStock = products.map((p: Record<string, unknown>) => ({
            ...p,
            stock: p.inventory?.[0]?.quantity ?? 0,
            inventory: undefined
        }))

        return NextResponse.json({
            success: true,
            data: productsWithStock
        })
    } catch (error) {
        console.error('Get products error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al obtener productos'
        }, { status: 500 })
    }
}

// POST - Create product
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
        const {
            name,
            description,
            sku,
            barcode,
            categoryId,
            costPrice,
            salePrice,
            wholesalePrice,
            unit,
            unitName,
            weightPerUnit,
            trackStock,
            minStock,
            maxStock,
            isPerishable,
            shelfLife,
            expirationAlertDays,
            isFeatured,
            image,
            taxRate
        } = body

        // Check limits
        const subscription = await db.subscription.findFirst({
            where: { companyId: user.companyId },
            include: { plan: true }
        })

        if (subscription?.plan) {
            const productCount = await db.product.count({
                where: { companyId: user.companyId }
            })

            const maxProducts = subscription.plan.maxProducts
            if (maxProducts > 0 && productCount >= maxProducts) {
                return NextResponse.json({
                    success: false,
                    error: `Límite de productos alcanzado (${maxProducts}). Actualiza tu plan.`
                }, { status: 400 })
            }
        }

        const product = await db.product.create({
            data: {
                companyId: user.companyId,
                name,
                description,
                sku,
                barcode,
                categoryId,
                costPrice: parseFloat(costPrice) || 0,
                salePrice: parseFloat(salePrice) || 0,
                wholesalePrice: wholesalePrice ? parseFloat(wholesalePrice) : null,
                unit: unit || 'piece',
                unitName,
                weightPerUnit: weightPerUnit ? parseFloat(weightPerUnit) : null,
                trackStock: trackStock ?? true,
                minStock: parseFloat(minStock) || 0,
                maxStock: maxStock ? parseFloat(maxStock) : null,
                isPerishable: isPerishable ?? true,
                shelfLife: shelfLife ? parseInt(shelfLife) : null,
                expirationAlertDays: expirationAlertDays ? parseInt(expirationAlertDays) : 2,
                isFeatured: isFeatured ?? false,
                image: image ?? null,
                taxRate: taxRate !== undefined ? parseFloat(taxRate) : 0
            },
            include: { category: true }
        })

        // Create inventory for all branches
        const branches = await db.branch.findMany({
            where: { companyId: user.companyId }
        })

        if (branches.length > 0) {
            await db.inventoryItem.createMany({
                data: branches.map((b: { id: string }) => ({
                    branchId: b.id,
                    productId: product.id,
                    quantity: 0,
                    reserved: 0,
                    available: 0,
                    avgCost: product.costPrice
                }))
            })
        }

        return NextResponse.json({
            success: true,
            data: product
        })
    } catch (error) {
        console.error('Create product error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al crear producto'
        }, { status: 500 })
    }
}

// PUT - Update product
export async function PUT(request: NextRequest) {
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
        const {
            id,
            name,
            description,
            sku,
            barcode,
            categoryId,
            costPrice,
            salePrice,
            wholesalePrice,
            unit,
            unitName,
            minStock,
            maxStock,
            isPerishable,
            shelfLife,
            expirationAlertDays,
            isFeatured,
            image,
            taxRate
        } = body

        if (!id) {
            return NextResponse.json({ success: false, error: 'ID requerido' }, { status: 400 })
        }

        // Verify ownership
        const existing = await db.product.findFirst({
            where: { id, companyId: user.companyId }
        })
        if (!existing) {
            return NextResponse.json({ success: false, error: 'Producto no encontrado' }, { status: 404 })
        }

        const product = await db.product.update({
            where: { id },
            data: {
                name,
                description,
                sku,
                barcode,
                categoryId,
                costPrice: costPrice !== undefined ? parseFloat(costPrice) : undefined,
                salePrice: salePrice !== undefined ? parseFloat(salePrice) : undefined,
                wholesalePrice: wholesalePrice ? parseFloat(wholesalePrice) : null,
                unit,
                unitName,
                minStock: minStock !== undefined ? parseFloat(minStock) : undefined,
                maxStock: maxStock ? parseFloat(maxStock) : null,
                isPerishable,
                shelfLife: shelfLife ? parseInt(shelfLife) : null,
                expirationAlertDays: expirationAlertDays ? parseInt(expirationAlertDays) : undefined,
                isFeatured,
                image: image !== undefined ? image : undefined,
                taxRate: taxRate !== undefined ? parseFloat(taxRate) : undefined,
            },
            include: { category: true }
        })

        return NextResponse.json({ success: true, data: product })
    } catch (error) {
        console.error('Update product error:', error)
        return NextResponse.json({ success: false, error: 'Error al actualizar producto' }, { status: 500 })
    }
}

// DELETE - Delete product
export async function DELETE(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        // Role check
        if (!hasPermission(user.role, ['manager'])) {
            return NextResponse.json({ success: false, error: 'Sin permisos para esta acción' }, { status: 403 })
        }

        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) {
            return NextResponse.json({ success: false, error: 'ID requerido' }, { status: 400 })
        }

        const existing = await db.product.findFirst({
            where: { id, companyId: user.companyId }
        })
        if (!existing) {
            return NextResponse.json({ success: false, error: 'Producto no encontrado' }, { status: 404 })
        }

        await db.product.delete({ where: { id } })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Delete product error:', error)
        return NextResponse.json({ success: false, error: 'Error al eliminar producto' }, { status: 500 })
    }
}
