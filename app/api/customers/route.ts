import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// GET - List customers
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const search = searchParams.get('search')

        const where: Record<string, unknown> = {
            companyId: user.companyId,
            isActive: true
        }

        if (search) {
            where.OR = [
                { name: { contains: search } },
                { phone: { contains: search } },
                { email: { contains: search } }
            ]
        }

        const customers = await db.customer.findMany({
            where,
            orderBy: { name: 'asc' }
        })

        return NextResponse.json({
            success: true,
            data: customers
        })
    } catch (error) {
        console.error('Get customers error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al obtener clientes'
        }, { status: 500 })
    }
}

// POST - Create customer
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        const body = await request.json()
        const { name, email, phone, address, city, creditLimit } = body

        // Check if customer with phone exists
        if (phone) {
            const existing = await db.customer.findFirst({
                where: {
                    companyId: user.companyId,
                    phone
                }
            })

            if (existing) {
                return NextResponse.json({
                    success: false,
                    error: 'Ya existe un cliente con ese teléfono'
                }, { status: 400 })
            }
        }

        const customer = await db.customer.create({
            data: {
                companyId: user.companyId,
                name,
                email,
                phone,
                address,
                city,
                creditLimit: creditLimit ? parseFloat(creditLimit) : 0
            }
        })

        return NextResponse.json({
            success: true,
            data: customer
        })
    } catch (error) {
        console.error('Create customer error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al crear cliente'
        }, { status: 500 })
    }
}
