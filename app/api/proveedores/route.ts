// ==========================================
// API DE PROVEEDORES
// Gestión de proveedores para compras
// ==========================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser, hasPermission } from '@/lib/auth';

// GET - Listar proveedores
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const busqueda = searchParams.get('busqueda');
        const soloActivos = searchParams.get('activos') !== 'false';

        const where: any = {};

        if (soloActivos) where.isActive = true;

        if (busqueda) {
            where.OR = [
                { name: { contains: busqueda } },
                { contactName: { contains: busqueda } },
                { email: { contains: busqueda } },
                { phone: { contains: busqueda } }
            ];
        }

        const proveedores = await db.supplier.findMany({
            where,
            include: {
                _count: {
                    select: { purchases: true }
                }
            },
            orderBy: { name: 'asc' }
        });

        // Calcular estadísticas por proveedor
        const proveedoresConStats = await Promise.all(
            proveedores.map(async (proveedor) => {
                const compras = await db.purchase.findMany({
                    where: { supplierId: proveedor.id, status: 'received' },
                    select: { total: true }
                });

                const totalCompras = compras.reduce((acc, c) => acc + c.total, 0);

                return {
                    ...proveedor,
                    totalCompras,
                    cantidadCompras: compras.length
                };
            })
        );

        return NextResponse.json({
            success: true,
            data: proveedoresConStats
        });
    } catch (error) {
        console.error('Error al obtener proveedores:', error);
        return NextResponse.json(
            { success: false, error: 'Error al obtener proveedores' },
            { status: 500 }
        );
    }
}

// POST - Crear proveedor
export async function POST(request: NextRequest) {
    try {

        const me = await getCurrentUser()
        if (!me) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        if (!hasPermission(me.role, ['manager'])) {
            return NextResponse.json({ success: false, error: 'Sin permisos para esta acción' }, { status: 403 })
        }

        const body = await request.json();
        const {
            name,
            contactName,
            email,
            phone,
            address,
            city,
            state,
            taxId,
            paymentTerms,
            notes,
            companyId
        } = body;

        // Validaciones
        if (!name) {
            return NextResponse.json(
                { success: false, error: 'El nombre del proveedor es requerido' },
                { status: 400 }
            );
        }

        // Verificar si ya existe un proveedor con el mismo nombre
        const existente = await db.supplier.findFirst({
            where: {
                name,
                companyId: companyId || 'default-company'
            }
        });

        if (existente) {
            return NextResponse.json(
                { success: false, error: 'Ya existe un proveedor con ese nombre' },
                { status: 400 }
            );
        }

        const proveedor = await db.supplier.create({
            data: {
                name,
                contactName: contactName || null,
                email: email || null,
                phone: phone || null,
                address: address || null,
                city: city || null,
                state: state || null,
                taxId: taxId || null,
                paymentTerms: paymentTerms || null,
                notes: notes || null,
                companyId: companyId || 'default-company'
            }
        });

        return NextResponse.json({
            success: true,
            data: proveedor,
            message: 'Proveedor creado exitosamente'
        });
    } catch (error) {
        console.error('Error al crear proveedor:', error);
        return NextResponse.json(
            { success: false, error: 'Error al crear proveedor' },
            { status: 500 }
        );
    }
}

// PUT - Actualizar proveedor
export async function PUT(request: NextRequest) {
    try {

        const me = await getCurrentUser()
        if (!me) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        if (!hasPermission(me.role, ['manager'])) {
            return NextResponse.json({ success: false, error: 'Sin permisos para esta acción' }, { status: 403 })
        }

        const body = await request.json();
        const { id, ...data } = body;

        if (!id) {
            return NextResponse.json(
                { success: false, error: 'ID de proveedor requerido' },
                { status: 400 }
            );
        }

        const proveedor = await db.supplier.update({
            where: { id },
            data: {
                name: data.name,
                contactName: data.contactName || null,
                email: data.email || null,
                phone: data.phone || null,
                address: data.address || null,
                city: data.city || null,
                state: data.state || null,
                taxId: data.taxId || null,
                paymentTerms: data.paymentTerms || null,
                notes: data.notes || null,
                isActive: data.isActive
            }
        });

        return NextResponse.json({
            success: true,
            data: proveedor,
            message: 'Proveedor actualizado exitosamente'
        });
    } catch (error) {
        console.error('Error al actualizar proveedor:', error);
        return NextResponse.json(
            { success: false, error: 'Error al actualizar proveedor' },
            { status: 500 }
        );
    }
}

// DELETE - Eliminar proveedor (soft delete)
export async function DELETE(request: NextRequest) {
    try {

        const me = await getCurrentUser()
        if (!me) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
        if (!hasPermission(me.role, ['manager'])) {
            return NextResponse.json({ success: false, error: 'Sin permisos para esta acción' }, { status: 403 })
        }

        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json(
                { success: false, error: 'ID de proveedor requerido' },
                { status: 400 }
            );
        }

        // Verificar si tiene compras asociadas
        const comprasAsociadas = await db.purchase.count({
            where: { supplierId: id }
        });

        if (comprasAsociadas > 0) {
            // Soft delete - marcar como inactivo
            const proveedor = await db.supplier.update({
                where: { id },
                data: { isActive: false }
            });

            return NextResponse.json({
                success: true,
                message: 'Proveedor desactivado (tiene compras asociadas)'
            });
        }

        // Si no tiene compras, eliminar completamente
        await db.supplier.delete({
            where: { id }
        });

        return NextResponse.json({
            success: true,
            message: 'Proveedor eliminado exitosamente'
        });
    } catch (error) {
        console.error('Error al eliminar proveedor:', error);
        return NextResponse.json(
            { success: false, error: 'Error al eliminar proveedor' },
            { status: 500 }
        );
    }
}
