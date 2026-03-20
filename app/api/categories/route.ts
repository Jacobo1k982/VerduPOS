import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, hasPermission } from '@/lib/auth'

// GET - List categories
export async function GET() {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        }

        const categories = await db.category.findMany({
            where: {
                companyId: user.companyId,
                isActive: true
            },
            include: {
                _count: {
                    select: { products: { where: { isActive: true } } }
                }
            },
            orderBy: { sortOrder: 'asc' }
        })

        const categoriesWithCount = categories.map((c: Record<string, unknown>) => ({
            ...c,
            productCount: c._count?.products ?? 0,
            _count: undefined
        }))

        return NextResponse.json({
            success: true,
            data: categoriesWithCount
        })
    } catch (error) {
        console.error('Get categories error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al obtener categorías'
        }, { status: 500 })
    }
}

// POST - Create category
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
        const { name, description, color, icon, image } = body

        // Check if category already exists
        const existing = await db.category.findFirst({
            where: {
                companyId: user.companyId,
                name: { equals: name, mode: 'insensitive' }
            }
        })

        if (existing) {
            return NextResponse.json({
                success: false,
                error: 'Ya existe una categoría con ese nombre'
            }, { status: 400 })
        }

        // Get max sort order
        const maxSort = await db.category.findFirst({
            where: { companyId: user.companyId },
            orderBy: { sortOrder: 'desc' },
            select: { sortOrder: true }
        })

        const category = await db.category.create({
            data: {
                companyId: user.companyId,
                name,
                description,
                color,
                icon,
                image,
                sortOrder: (maxSort?.sortOrder ?? -1) + 1
            }
        })

        return NextResponse.json({
            success: true,
            data: category
        })
    } catch (error) {
        console.error('Create category error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al crear categoría'
        }, { status: 500 })
    }
}
