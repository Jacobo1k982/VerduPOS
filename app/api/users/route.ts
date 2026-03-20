import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, hashPassword, hasPermission } from '@/lib/auth'

// GET — List users of the company
export async function GET() {
    try {
        const me = await getCurrentUser()
        if (!me) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })

        const users = await db.user.findMany({
            where: { companyId: me.companyId },
            select: {
                id: true, name: true, email: true, role: true,
                isActive: true, lastLoginAt: true, createdAt: true,
                branches: { select: { branch: { select: { id: true, name: true } }, role: true } }
            },
            orderBy: { createdAt: 'asc' }
        })

        return NextResponse.json({ success: true, data: users })
    } catch (e) {
        console.error(e)
        return NextResponse.json({ success: false, error: 'Error al obtener usuarios' }, { status: 500 })
    }
}

// POST — Create new user
export async function POST(request: NextRequest) {
    try {
        const me = await getCurrentUser()
        if (!me) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        if (!hasPermission(me.role, ['owner', 'admin'])) {
            return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 })
        }

        const { name, email, password, role } = await request.json()
        if (!name || !email || !password || !role) {
            return NextResponse.json({ success: false, error: 'Todos los campos son requeridos' }, { status: 400 })
        }
        if (password.length < 6) {
            return NextResponse.json({ success: false, error: 'La contraseña debe tener al menos 6 caracteres' }, { status: 400 })
        }

        // Check plan user limit
        const subscription = await db.subscription.findFirst({
            where: { companyId: me.companyId },
            include: { plan: true }
        })
        if (subscription?.plan?.maxUsers > 0) {
            const count = await db.user.count({ where: { companyId: me.companyId, isActive: true } })
            if (count >= subscription.plan.maxUsers) {
                return NextResponse.json({
                    success: false,
                    error: `Límite de usuarios alcanzado (${subscription.plan.maxUsers}). Actualizá tu plan.`
                }, { status: 400 })
            }
        }

        const existing = await db.user.findUnique({ where: { email } })
        if (existing) return NextResponse.json({ success: false, error: 'El email ya está registrado' }, { status: 400 })

        const hashed = await hashPassword(password)

        // Get main branch
        const branch = await db.branch.findFirst({ where: { companyId: me.companyId, isMain: true } })

        const user = await db.$transaction(async (tx) => {
            const u = await tx.user.create({
                data: { companyId: me.companyId, name, email, password: hashed, role }
            })
            if (branch) {
                await tx.userBranch.create({
                    data: { userId: u.id, branchId: branch.id, role }
                })
            }
            return u
        })

        return NextResponse.json({
            success: true,
            data: { id: user.id, name: user.name, email: user.email, role: user.role }
        })
    } catch (e) {
        console.error(e)
        return NextResponse.json({ success: false, error: 'Error al crear usuario' }, { status: 500 })
    }
}

// PUT — Update user (role, status, password)
export async function PUT(request: NextRequest) {
    try {
        const me = await getCurrentUser()
        if (!me) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        if (!hasPermission(me.role, ['owner', 'admin'])) {
            return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 })
        }

        const { id, name, role, isActive, newPassword } = await request.json()
        if (!id) return NextResponse.json({ success: false, error: 'ID requerido' }, { status: 400 })

        // Cannot modify owner unless you are the owner
        const target = await db.user.findFirst({ where: { id, companyId: me.companyId } })
        if (!target) return NextResponse.json({ success: false, error: 'Usuario no encontrado' }, { status: 404 })
        if (target.role === 'owner' && me.role !== 'owner') {
            return NextResponse.json({ success: false, error: 'No podés modificar al propietario' }, { status: 403 })
        }

        const updateData: Record<string, unknown> = {}
        if (name)               updateData.name     = name
        if (role)               updateData.role     = role
        if (isActive !== undefined) updateData.isActive = isActive
        if (newPassword && newPassword.length >= 6) {
            updateData.password = await hashPassword(newPassword)
        }

        const updated = await db.user.update({ where: { id }, data: updateData })

        return NextResponse.json({
            success: true,
            data: { id: updated.id, name: updated.name, email: updated.email, role: updated.role, isActive: updated.isActive }
        })
    } catch (e) {
        console.error(e)
        return NextResponse.json({ success: false, error: 'Error al actualizar usuario' }, { status: 500 })
    }
}

// DELETE — Deactivate user (soft delete)
export async function DELETE(request: NextRequest) {
    try {
        const me = await getCurrentUser()
        if (!me) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        if (!hasPermission(me.role, ['owner', 'admin'])) {
            return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 })
        }

        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')
        if (!id) return NextResponse.json({ success: false, error: 'ID requerido' }, { status: 400 })
        if (id === me.id) return NextResponse.json({ success: false, error: 'No podés desactivarte a vos mismo' }, { status: 400 })

        const target = await db.user.findFirst({ where: { id, companyId: me.companyId } })
        if (!target) return NextResponse.json({ success: false, error: 'Usuario no encontrado' }, { status: 404 })
        if (target.role === 'owner') return NextResponse.json({ success: false, error: 'No podés desactivar al propietario' }, { status: 403 })

        await db.user.update({ where: { id }, data: { isActive: false } })

        return NextResponse.json({ success: true })
    } catch (e) {
        console.error(e)
        return NextResponse.json({ success: false, error: 'Error al desactivar usuario' }, { status: 500 })
    }
}
