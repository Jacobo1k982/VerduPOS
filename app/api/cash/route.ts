import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// GET - Get cash register status
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const branchId = searchParams.get('branchId') || user.branchId

        if (!branchId) {
            return NextResponse.json({ success: false, error: 'Se requiere una sucursal' }, { status: 400 })
        }

        // Get current open cash register
        const openCashRegister = await db.cashRegister.findFirst({
            where: {
                branchId,
                status: 'open'
            },
            include: {
                user: {
                    select: { id: true, name: true }
                },
                movements: {
                    orderBy: { createdAt: 'desc' },
                    take: 20
                }
            }
        })

        // Get last closed cash register
        const lastClosedCashRegister = await db.cashRegister.findFirst({
            where: {
                branchId,
                status: 'closed'
            },
            orderBy: { closedAt: 'desc' }
        })

        return NextResponse.json({
            success: true,
            data: {
                openCashRegister,
                lastClosedCashRegister
            }
        })
    } catch (error) {
        console.error('Get cash register error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al obtener caja'
        }, { status: 500 })
    }
}

// POST - Open/Close cash register
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        const body = await request.json()
        const { action, branchId, openingBalance, closingBalance, notes } = body

        const branch = branchId || user.branchId
        if (!branch) {
            return NextResponse.json({ success: false, error: 'Se requiere una sucursal' }, { status: 400 })
        }

        if (action === 'open') {
            // Check if there's already an open cash register
            const existingOpen = await db.cashRegister.findFirst({
                where: { branchId: branch, status: 'open' }
            })

            if (existingOpen) {
                return NextResponse.json({
                    success: false,
                    error: 'Ya hay una caja abierta'
                }, { status: 400 })
            }

            const cashRegister = await db.cashRegister.create({
                data: {
                    branchId: branch,
                    userId: user.id,
                    openingBalance: openingBalance || 0,
                    status: 'open',
                    notes
                }
            })

            return NextResponse.json({
                success: true,
                data: cashRegister
            })
        }

        if (action === 'close') {
            const { cashRegisterId } = body

            if (!cashRegisterId) {
                return NextResponse.json({
                    success: false,
                    error: 'Se requiere el ID de la caja'
                }, { status: 400 })
            }

            const cashRegister = await db.cashRegister.findFirst({
                where: {
                    id: cashRegisterId,
                    branchId: branch,
                    status: 'open'
                }
            })

            if (!cashRegister) {
                return NextResponse.json({
                    success: false,
                    error: 'Caja no encontrada o ya cerrada'
                }, { status: 400 })
            }

            const expectedBalance = cashRegister.openingBalance + cashRegister.totalCash + cashRegister.totalOther - cashRegister.totalRefunds
            const difference = (closingBalance || 0) - expectedBalance

            const updatedCashRegister = await db.cashRegister.update({
                where: { id: cashRegisterId },
                data: {
                    closingBalance: closingBalance || 0,
                    expectedBalance,
                    difference,
                    closedAt: new Date(),
                    status: 'closed',
                    notes
                }
            })

            return NextResponse.json({
                success: true,
                data: updatedCashRegister
            })
        }

        return NextResponse.json({
            success: false,
            error: 'Acción no válida'
        }, { status: 400 })
    } catch (error) {
        console.error('Cash register action error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error en la operación de caja'
        }, { status: 500 })
    }
}
