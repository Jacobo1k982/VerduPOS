import { db } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { email, password, companyName, name } = body

        // Check if already seeded
        const existingPlans = await db.plan.count()

        // Create plans if not exist
        if (existingPlans === 0) {
            await db.plan.createMany({
                data: [
                    {
                        name: 'Starter',
                        slug: 'starter',
                        description: 'Perfecto para comenzar tu verdulería',
                        price: 199,
                        annualPrice: 1990,
                        currency: 'MXN',
                        maxBranches: 1,
                        maxUsers: 2,
                        maxProducts: 100,
                        maxCustomers: 500,
                        features: JSON.stringify({
                            pos: true,
                            inventory: true,
                            reports: 'basic',
                            support: 'email'
                        })
                    },
                    {
                        name: 'Pro',
                        slug: 'pro',
                        description: 'Para negocios en crecimiento',
                        price: 499,
                        annualPrice: 4990,
                        currency: 'MXN',
                        maxBranches: 3,
                        maxUsers: 10,
                        maxProducts: 1000,
                        maxCustomers: 5000,
                        features: JSON.stringify({
                            pos: true,
                            inventory: true,
                            reports: 'advanced',
                            support: 'phone',
                            multiBranch: true,
                            suppliers: true,
                            customers: true
                        })
                    },
                    {
                        name: 'Enterprise',
                        slug: 'enterprise',
                        description: 'Para cadenas y grandes operaciones',
                        price: 999,
                        annualPrice: 9990,
                        currency: 'MXN',
                        maxBranches: -1,
                        maxUsers: -1,
                        maxProducts: -1,
                        maxCustomers: -1,
                        features: JSON.stringify({
                            pos: true,
                            inventory: true,
                            reports: 'full',
                            support: 'priority',
                            multiBranch: true,
                            suppliers: true,
                            customers: true,
                            api: true,
                            integrations: true,
                            whiteLabel: true
                        })
                    }
                ]
            })
        }

        // Create demo company if email provided
        if (email && password && companyName && name) {
            const existingUser = await db.user.findUnique({
                where: { email }
            })

            if (existingUser) {
                return NextResponse.json({
                    success: false,
                    error: 'El email ya está registrado'
                }, { status: 400 })
            }

            const hashedPassword = await hashPassword(password)
            const slug = companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

            const result = await db.$transaction(async (tx) => {
                // Create company
                const company = await tx.company.create({
                    data: {
                        name: companyName,
                        slug,
                        email,
                        taxRate: 0, // Sin IVA para verdulerías
                    }
                })

                // Create main branch
                const branch = await tx.branch.create({
                    data: {
                        companyId: company.id,
                        name: 'Sucursal Principal',
                        code: '001',
                        isMain: true,
                    }
                })

                // Create user
                const user = await tx.user.create({
                    data: {
                        companyId: company.id,
                        email,
                        password: hashedPassword,
                        name,
                        role: 'owner',
                        emailVerified: new Date(),
                    }
                })

                // Assign user to branch
                await tx.userBranch.create({
                    data: {
                        userId: user.id,
                        branchId: branch.id,
                        role: 'owner',
                    }
                })

                // Create starter subscription
                const plan = await tx.plan.findFirst({
                    where: { slug: 'starter' }
                })

                if (plan) {
                    await tx.subscription.create({
                        data: {
                            companyId: company.id,
                            planId: plan.id,
                            status: 'active',
                            currentPeriodStart: new Date(),
                            currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
                        }
                    })
                }

                // Create demo categories
                const categories = await Promise.all([
                    tx.category.create({
                        data: { companyId: company.id, name: 'Verduras', color: '#22c55e', icon: '🥬' }
                    }),
                    tx.category.create({
                        data: { companyId: company.id, name: 'Frutas', color: '#f59e0b', icon: '🍎' }
                    }),
                    tx.category.create({
                        data: { companyId: company.id, name: 'Legumbres', color: '#8b5cf6', icon: '🫘' }
                    }),
                    tx.category.create({
                        data: { companyId: company.id, name: 'Hierbas', color: '#10b981', icon: '🌿' }
                    }),
                ])

                // Create demo products
                const products = [
                    { name: 'Tomate', category: 0, price: 25, unit: 'kg', isPerishable: true, shelfLife: 7 },
                    { name: 'Cebolla', category: 0, price: 18, unit: 'kg', isPerishable: true, shelfLife: 14 },
                    { name: 'Papa', category: 0, price: 15, unit: 'kg', isPerishable: true, shelfLife: 21 },
                    { name: 'Zanahoria', category: 0, price: 20, unit: 'kg', isPerishable: true, shelfLife: 14 },
                    { name: 'Lechuga', category: 0, price: 12, unit: 'piece', isPerishable: true, shelfLife: 5 },
                    { name: 'Pepino', category: 0, price: 22, unit: 'kg', isPerishable: true, shelfLife: 7 },
                    { name: 'Chile Jalapeño', category: 0, price: 35, unit: 'kg', isPerishable: true, shelfLife: 7 },
                    { name: 'Manzana', category: 1, price: 45, unit: 'kg', isPerishable: true, shelfLife: 14 },
                    { name: 'Plátano', category: 1, price: 22, unit: 'kg', isPerishable: true, shelfLife: 5 },
                    { name: 'Naranja', category: 1, price: 30, unit: 'kg', isPerishable: true, shelfLife: 14 },
                    { name: 'Limón', category: 1, price: 35, unit: 'kg', isPerishable: true, shelfLife: 21 },
                    { name: 'Frijol', category: 2, price: 28, unit: 'kg', isPerishable: false },
                    { name: 'Garbanzo', category: 2, price: 32, unit: 'kg', isPerishable: false },
                    { name: 'Cilantro', category: 3, price: 8, unit: 'bunch', isPerishable: true, shelfLife: 3 },
                ]

                for (const product of products) {
                    await tx.product.create({
                        data: {
                            companyId: company.id,
                            name: product.name,
                            categoryId: categories[product.category].id,
                            costPrice: product.price * 0.6,
                            salePrice: product.price,
                            unit: product.unit as 'kg' | 'piece' | 'bunch',
                            isPerishable: product.isPerishable,
                            shelfLife: product.shelfLife,
                            minStock: 5,
                        }
                    })
                }

                return { user, company, branch }
            })

            return NextResponse.json({
                success: true,
                message: 'Demo company created successfully',
                user: {
                    id: result.user.id,
                    email: result.user.email,
                    name: result.user.name,
                    role: result.user.role,
                    companyId: result.company.id,
                    branchId: result.branch.id,
                    company: result.company,
                    branch: result.branch,
                }
            })
        }

        return NextResponse.json({
            success: true,
            message: 'Plans seeded successfully'
        })
    } catch (error) {
        console.error('Seed error:', error)
        return NextResponse.json({
            success: false,
            error: 'Failed to seed database'
        }, { status: 500 })
    }
}

export async function GET() {
    try {
        // Check if plans exist
        const existingPlans = await db.plan.count()

        if (existingPlans === 0) {
            // Create plans
            await db.plan.createMany({
                data: [
                    {
                        name: 'Starter',
                        slug: 'starter',
                        description: 'Perfecto para comenzar tu verdulería',
                        price: 199,
                        annualPrice: 1990,
                        currency: 'MXN',
                        maxBranches: 1,
                        maxUsers: 2,
                        maxProducts: 100,
                        maxCustomers: 500,
                    },
                    {
                        name: 'Pro',
                        slug: 'pro',
                        description: 'Para negocios en crecimiento',
                        price: 499,
                        annualPrice: 4990,
                        currency: 'MXN',
                        maxBranches: 3,
                        maxUsers: 10,
                        maxProducts: 1000,
                        maxCustomers: 5000,
                    },
                    {
                        name: 'Enterprise',
                        slug: 'enterprise',
                        description: 'Para cadenas y grandes operaciones',
                        price: 999,
                        annualPrice: 9990,
                        currency: 'MXN',
                        maxBranches: -1,
                        maxUsers: -1,
                        maxProducts: -1,
                        maxCustomers: -1,
                    }
                ]
            })

            return NextResponse.json({
                success: true,
                message: 'Plans seeded successfully'
            })
        }

        return NextResponse.json({
            success: true,
            message: 'Database already seeded'
        })
    } catch (error) {
        console.error('Seed error:', error)
        return NextResponse.json({
            success: false,
            error: 'Failed to seed database'
        }, { status: 500 })
    }
}
