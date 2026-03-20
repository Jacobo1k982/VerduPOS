import { db } from '@/lib/db'
import { hash } from 'bcryptjs'
import { NextResponse } from 'next/server'

// =============================================
// CREDENCIALES POR DEFECTO - CAMBIAR EN PRODUCCIÓN
// =============================================
// Credenciales de setup — usar variables de entorno en producción
// En .env: SETUP_ADMIN_EMAIL y SETUP_ADMIN_PASSWORD
const DEFAULT_ADMIN_EMAIL = process.env.SETUP_ADMIN_EMAIL || 'admin@verdupos.com'
const DEFAULT_ADMIN_PASSWORD = process.env.SETUP_ADMIN_PASSWORD || 'Admin123!'

export async function GET() {
    try {
        // 1. Crear planes si no existen
        const plansCount = await db.plan.count()

        if (plansCount === 0) {
            console.log('Creating plans...')
            await db.plan.createMany({
                data: [
                    {
                        name: 'Starter',
                        slug: 'starter',
                        description: 'Perfecto para comenzar tu verdulería',
                        price: 7000,
                        annualPrice: 70000,
                        currency: 'CRC',
                        maxBranches: 1,
                        maxUsers: 2,
                        maxProducts: 1000,
                        maxCustomers: 500,
                    },
                    {
                        name: 'Pro',
                        slug: 'pro',
                        description: 'Para negocios en crecimiento',
                        price: 18000,
                        annualPrice: 180000,
                        currency: 'CRC',
                        maxBranches: 3,
                        maxUsers: 10,
                        maxProducts: 1000,
                        maxCustomers: 5000,
                    },
                    {
                        name: 'Enterprise',
                        slug: 'enterprise',
                        description: 'Para cadenas y grandes operaciones',
                        price: 45000,
                        annualPrice: 450000,
                        currency: 'CRC',
                        maxBranches: -1,
                        maxUsers: -1,
                        maxProducts: -1,
                        maxCustomers: -1,
                    }
                ]
            })
            console.log('Plans created successfully')
        }

        // 2. Verificar si ya existe el admin
        const existingAdmin = await db.user.findUnique({
            where: { email: DEFAULT_ADMIN_EMAIL }
        })

        if (existingAdmin) {
            return NextResponse.json({
                success: true,
                message: '✅ El sistema ya está configurado',
                alreadyExists: true,
                loginCredentials: {
                    email: DEFAULT_ADMIN_EMAIL,
                    password: '(ya creado - usa la contraseña que definiste)',
                },
                user: {
                    id: existingAdmin.id,
                    email: existingAdmin.email,
                    name: existingAdmin.name,
                    role: existingAdmin.role,
                }
            })
        }

        // 3. Crear empresa de la plataforma
        console.log('Creating company...')
        const starterPlan = await db.plan.findFirst({
            where: { slug: 'starter' }
        })

        const company = await db.company.create({
            data: {
                name: 'VerduPOS Demo',
                slug: 'verdupos-demo',
                email: DEFAULT_ADMIN_EMAIL,
                isActive: true,
                planId: starterPlan?.id,
            }
        })
        console.log('Company created:', company.id)

        // 4. Crear sucursal principal
        const branch = await db.branch.create({
            data: {
                companyId: company.id,
                name: 'Sucursal Principal',
                code: '001',
                isMain: true,
            }
        })
        console.log('Branch created:', branch.id)

        // 5. Crear usuario administrador
        console.log('Creating admin user...')
        const hashedPassword = await hash(DEFAULT_ADMIN_PASSWORD, 12)

        const admin = await db.user.create({
            data: {
                companyId: company.id,
                email: DEFAULT_ADMIN_EMAIL,
                password: hashedPassword,
                name: 'Administrador',
                role: 'owner',
                isActive: true,
                emailVerified: new Date(),
            }
        })
        console.log('Admin created:', admin.id)

        // 6. Asignar usuario a sucursal
        await db.userBranch.create({
            data: {
                userId: admin.id,
                branchId: branch.id,
                role: 'admin',
            }
        })

        // 7. Crear categorías de demostración
        console.log('Creating categories...')
        const categories = await Promise.all([
            db.category.create({
                data: {
                    companyId: company.id,
                    name: 'Verduras',
                    color: '#22c55e',
                    sortOrder: 1,
                }
            }),
            db.category.create({
                data: {
                    companyId: company.id,
                    name: 'Frutas',
                    color: '#f59e0b',
                    sortOrder: 2,
                }
            }),
            db.category.create({
                data: {
                    companyId: company.id,
                    name: 'Legumbres',
                    color: '#8b5cf6',
                    sortOrder: 3,
                }
            }),
            db.category.create({
                data: {
                    companyId: company.id,
                    name: 'Hierbas',
                    color: '#10b981',
                    sortOrder: 4,
                }
            }),
        ])

        // 8. Crear productos de demostración
        console.log('Creating products...')
        const products = [
            { name: 'Tomate', categoryIndex: 0, price: 25, cost: 15, unit: 'kg', shelfLife: 7 },
            { name: 'Cebolla', categoryIndex: 0, price: 18, cost: 10, unit: 'kg', shelfLife: 14 },
            { name: 'Papa', categoryIndex: 0, price: 15, cost: 8, unit: 'kg', shelfLife: 21 },
            { name: 'Zanahoria', categoryIndex: 0, price: 20, cost: 12, unit: 'kg', shelfLife: 14 },
            { name: 'Lechuga', categoryIndex: 0, price: 12, cost: 6, unit: 'piece', shelfLife: 5 },
            { name: 'Pepino', categoryIndex: 0, price: 22, cost: 13, unit: 'kg', shelfLife: 7 },
            { name: 'Manzana', categoryIndex: 1, price: 45, cost: 25, unit: 'kg', shelfLife: 14 },
            { name: 'Plátano', categoryIndex: 1, price: 22, cost: 12, unit: 'kg', shelfLife: 5 },
            { name: 'Naranja', categoryIndex: 1, price: 30, cost: 18, unit: 'kg', shelfLife: 14 },
            { name: 'Limón', categoryIndex: 1, price: 35, cost: 20, unit: 'kg', shelfLife: 21 },
            { name: 'Frijol', categoryIndex: 2, price: 28, cost: 18, unit: 'kg', shelfLife: null },
            { name: 'Garbanzo', categoryIndex: 2, price: 32, cost: 20, unit: 'kg', shelfLife: null },
            { name: 'Cilantro', categoryIndex: 3, price: 8, cost: 4, unit: 'bunch', shelfLife: 3 },
            { name: 'Perejil', categoryIndex: 3, price: 7, cost: 3, unit: 'bunch', shelfLife: 4 },
        ]

        for (const product of products) {
            await db.product.create({
                data: {
                    companyId: company.id,
                    categoryId: categories[product.categoryIndex].id,
                    name: product.name,
                    costPrice: product.cost,
                    salePrice: product.price,
                    unit: product.unit as 'kg' | 'piece' | 'bunch',
                    isPerishable: product.shelfLife !== null,
                    shelfLife: product.shelfLife,
                    minStock: 5,
                    trackStock: true,
                }
            })
        }

        console.log('Setup completed successfully!')

        return NextResponse.json({
            success: true,
            message: '🎉 ¡Sistema configurado exitosamente!',
            alreadyExists: false,
            created: {
                company: company.name,
                branch: branch.name,
                categories: categories.length,
                products: products.length,
            },
            admin: {
                id: admin.id,
                email: admin.email,
                name: admin.name,
                role: admin.role,
            },
            loginCredentials: {
                email: DEFAULT_ADMIN_EMAIL,
                password: process.env.NODE_ENV === 'development' ? DEFAULT_ADMIN_PASSWORD : '***',
            },
            warning: '⚠️ IMPORTANTE: Cambia estas credenciales en producción editando src/app/api/setup/route.ts'
        })
    } catch (error) {
        console.error('Setup error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al configurar la plataforma',
            details: error instanceof Error ? error.message : 'Error desconocido',
            stack: process.env.NODE_ENV === 'development' && error instanceof Error ? error.stack : undefined,
        }, { status: 500 })
    }
}
