import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
    try {
        // Check database connection
        const userCount = await db.user.count()
        const companyCount = await db.company.count()
        const planCount = await db.plan.count()

        // Get all users
        const users = await db.user.findMany({
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                isActive: true,
                createdAt: true,
            },
            orderBy: { createdAt: 'desc' }
        })

        // Get all plans
        const plans = await db.plan.findMany({
            select: {
                id: true,
                name: true,
                slug: true,
                price: true,
            }
        })

        // Get all companies
        const companies = await db.company.findMany({
            select: {
                id: true,
                name: true,
                slug: true,
                email: true,
                isActive: true,
            }
        })

        return NextResponse.json({
            success: true,
            timestamp: new Date().toISOString(),
            database: {
                connected: true,
                users: userCount,
                companies: companyCount,
                plans: planCount,
            },
            users,
            plans,
            companies,
            instructions: userCount === 0
                ? '⚠️ No hay usuarios. Visita /api/setup para crear el usuario administrador.'
                : '✅ Usuarios encontrados. Puedes iniciar sesión.',
            defaultCredentials: userCount === 0
                ? { email: 'admin@verdupos.com', password: 'Admin123!' }
                : null,
        })
    } catch (error) {
        console.error('Debug error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error de conexión a la base de datos',
            details: error instanceof Error ? error.message : 'Error desconocido',
            stack: process.env.NODE_ENV === 'development' && error instanceof Error ? error.stack : undefined,
        }, { status: 500 })
    }
}
