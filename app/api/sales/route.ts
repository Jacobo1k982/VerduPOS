import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// GET - List sales
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const branchId = searchParams.get('branchId') || user.branchId
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')
        const status = searchParams.get('status')
        const limit = parseInt(searchParams.get('limit') || '50')
        const offset = parseInt(searchParams.get('offset') || '0')

        const where: Record<string, unknown> = {
            companyId: user.companyId
        }

        if (branchId) {
            where.branchId = branchId
        }

        if (status) {
            where.status = status
        }

        if (startDate || endDate) {
            where.saleDate = {}
            if (startDate) {
                (where.saleDate as Record<string, unknown>).gte = new Date(startDate)
            }
            if (endDate) {
                (where.saleDate as Record<string, unknown>).lte = new Date(endDate)
            }
        }

        const [sales, total] = await Promise.all([
            db.sale.findMany({
                where,
                include: {
                    items: {
                        include: {
                            product: true
                        }
                    },
                    payments: true,
                    customer: true,
                    user: {
                        select: { id: true, name: true }
                    }
                },
                orderBy: { saleDate: 'desc' },
                take: limit,
                skip: offset
            }),
            db.sale.count({ where })
        ])

        return NextResponse.json({
            success: true,
            data: sales,
            total,
            page: Math.floor(offset / limit) + 1,
            pageSize: limit,
            totalPages: Math.ceil(total / limit)
        })
    } catch (error) {
        console.error('Get sales error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al obtener ventas'
        }, { status: 500 })
    }
}

// POST - Create sale
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        const body = await request.json()
        const {
            branchId,
            customerId,
            items,
            payments,
            discountAmount,
            discountReason,
            notes,
            posTerminal
        } = body

        const branch = branchId || user.branchId
        if (!branch) {
            return NextResponse.json({
                success: false,
                error: 'Se requiere una sucursal'
            }, { status: 400 })
        }

        // Calculate totals
        let subtotal = 0
        const saleItems = []

        for (const item of items) {
            const product = await db.product.findFirst({
                where: {
                    id: item.productId,
                    companyId: user.companyId
                }
            })

            if (!product) {
                return NextResponse.json({
                    success: false,
                    error: `Producto no encontrado: ${item.productId}`
                }, { status: 400 })
            }

            const itemTotal = item.quantity * item.unitPrice - (item.discountAmount || 0)
            subtotal += itemTotal

            saleItems.push({
                productId: item.productId,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                discountPercent: item.discountPercent || 0,
                discountAmount: item.discountAmount || 0,
                total: itemTotal,
                weight: item.weight,
                weightUnit: item.weightUnit,
                unitCost: product.costPrice,
                notes: item.notes
            })

            // Update inventory
            if (product.trackStock) {
                const inventory = await db.inventoryItem.findFirst({
                    where: {
                        branchId: branch,
                        productId: item.productId
                    }
                })

                if (inventory) {
                    await db.inventoryItem.update({
                        where: { id: inventory.id },
                        data: {
                            quantity: { decrement: item.quantity },
                            available: { decrement: item.quantity }
                        }
                    })

                    // Create movement
                    await db.inventoryMovement.create({
                        data: {
                            branchId: branch,
                            productId: item.productId,
                            type: 'sale',
                            quantity: -item.quantity,
                            referenceType: 'sale',
                            unitCost: product.costPrice,
                            totalCost: item.quantity * product.costPrice
                        }
                    })
                }
            }
        }

        // Get company tax rate
        const company = await db.company.findUnique({
            where: { id: user.companyId }
        })

        const taxRate = company?.taxRate || 0
        const discount = discountAmount || 0
        const taxableAmount = subtotal - discount
        const taxAmount = (taxableAmount * taxRate) / 100
        const total = taxableAmount + taxAmount

        // ── Verificar caja abierta (antes de crear la venta) ─────────────
        const openCashRegister = await db.cashRegister.findFirst({
            where: { branchId: branch, status: 'open' }
        })

        if (!openCashRegister) {
            return NextResponse.json({
                success: false,
                error: 'No hay caja abierta. Abrí la caja antes de realizar ventas.'
            }, { status: 400 })
        }

        // Generate receipt number
        const today = new Date()
        const todayStr = today.toISOString().split('T')[0].replace(/-/g, '')
        const todaySales = await db.sale.count({
            where: {
                companyId: user.companyId,
                branchId: branch,
                saleDate: {
                    gte: new Date(today.setHours(0, 0, 0, 0))
                }
            }
        })
        const receiptNumber = `${todayStr}-${String(todaySales + 1).padStart(4, '0')}`

        // Create sale with items and payments
        const sale = await db.sale.create({
            data: {
                companyId: user.companyId,
                branchId: branch,
                customerId,
                userId: user.id,
                receiptNumber,
                status: 'completed',
                subtotal,
                discountAmount: discount,
                discountReason,
                taxAmount,
                total,
                notes,
                posTerminal,
                items: {
                    create: saleItems
                },
                payments: {
                    create: payments.map((p: Record<string, unknown>) => ({
                        method: p.method,
                        amount: parseFloat(p.amount as string) || 0,
                        reference: (p.sinpeRef as string) || (p.reference as string) || null,
                        tendered: p.tendered ? parseFloat(p.tendered as string) : null,
                        change: p.change ? parseFloat(p.change as string) : null,
                        status: 'completed'
                    }))
                }
            },
            include: {
                items: { include: { product: true } },
                payments: true,
                customer: true
            }
        })

        // Update customer stats
        if (customerId) {
            await db.customer.update({
                where: { id: customerId },
                data: {
                    totalSpent: { increment: total },
                    totalOrders: { increment: 1 },
                    lastPurchase: new Date(),
                    points: { increment: Math.floor(total) }
                }
            })
        }

        // ── Actualizar caja abierta ─────────────────────────────────────
        if (openCashRegister) {
            const cashPayment = payments.find((p: Record<string, unknown>) => p.method === 'cash')
            const cardPayment = payments.find((p: Record<string, unknown>) => p.method === 'card')
            const transferPayment = payments.find((p: Record<string, unknown>) => p.method === 'transfer')

            const updateData: Record<string, unknown> = {
                totalSales: { increment: total },
                totalCash: { increment: cashPayment ? parseFloat(cashPayment.amount as string) || 0 : 0 },
                totalCard: { increment: cardPayment ? parseFloat(cardPayment.amount as string) || 0 : 0 },
            }
            // totalTransfer only if column exists (requires: npx prisma db push)
            if (transferPayment) {
                try {
                    updateData.totalTransfer = { increment: parseFloat(transferPayment.amount as string) || 0 }
                } catch { /* column may not exist yet */ }
            }
            await db.cashRegister.update({
                where: { id: openCashRegister.id },
                data: updateData as any
            })

            // Create cash movement for cash payment
            if (cashPayment) {
                await db.cashMovement.create({
                    data: {
                        cashRegisterId: openCashRegister.id,
                        type: 'sale',
                        amount: parseFloat(cashPayment.amount as string) || 0,
                        reference: sale.id
                    }
                })
            }
        }

        return NextResponse.json({
            success: true,
            data: sale
        })
    } catch (error) {
        const msg = error instanceof Error ? error.message : String(error)
        console.error('Create sale error:', msg, error)
        return NextResponse.json({
            success: false,
            error: process.env.NODE_ENV === 'development' ? msg : 'Error al crear venta'
        }, { status: 500 })
    }
}