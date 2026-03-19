import { db } from '@/lib/db'
import { hash, compare } from 'bcryptjs'
import { sign, verify } from 'jsonwebtoken'
import { cookies } from 'next/headers'
import type { User, Company, Branch } from '@/types'
import { NextRequest } from 'next/server'

const JWT_SECRET = process.env.JWT_SECRET || 'verdurapos-secret-key-2024'

export interface AuthUser {
    id: string
    email: string
    name: string
    role: string
    companyId: string
    company?: Company
    branchId?: string
    branch?: Branch
}

export interface AuthResult {
    success: boolean
    user?: AuthUser
    token?: string
    error?: string
}

// Hash password
export async function hashPassword(password: string): Promise<string> {
    return hash(password, 12)
}

// Verify password
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    return compare(password, hashedPassword)
}

// Generate JWT token
export function generateToken(userId: string): string {
    return sign({ userId }, JWT_SECRET, { expiresIn: '7d' })
}

// Verify JWT token
export function verifyToken(token: string): { userId: string } | null {
    try {
        return verify(token, JWT_SECRET) as { userId: string }
    } catch {
        return null
    }
}

// Register new company and owner
export async function registerCompany(data: {
    companyName: string
    email: string
    password: string
    name: string
    phone?: string
}): Promise<AuthResult> {
    try {
        // Check if email already exists
        const existingUser = await db.user.findUnique({
            where: { email: data.email }
        })

        if (existingUser) {
            return { success: false, error: 'El email ya está registrado' }
        }

        // Create slug from company name
        const slug = data.companyName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '')

        // Check if slug exists
        const slugCount = await db.company.count({
            where: { slug: { startsWith: slug } }
        })
        const finalSlug = slugCount > 0 ? `${slug}-${slugCount + 1}` : slug

        // Get starter plan
        const starterPlan = await db.plan.findFirst({
            where: { slug: 'starter' }
        })

        // Create company, branch, user and subscription in transaction
        const result = await db.$transaction(async (tx) => {
            // Create company
            const company = await tx.company.create({
                data: {
                    name: data.companyName,
                    slug: finalSlug,
                    email: data.email,
                    phone: data.phone,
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

            // Create owner user
            const hashedPassword = await hashPassword(data.password)
            const user = await tx.user.create({
                data: {
                    companyId: company.id,
                    email: data.email,
                    password: hashedPassword,
                    name: data.name,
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

            // Create subscription if plan exists
            if (starterPlan) {
                const now = new Date()
                const trialEnd = new Date(now)
                trialEnd.setDate(trialEnd.getDate() + 14) // 14 days trial

                await tx.subscription.create({
                    data: {
                        companyId: company.id,
                        planId: starterPlan.id,
                        status: 'trialing',
                        currentPeriodStart: now,
                        currentPeriodEnd: trialEnd,
                    }
                })

                await tx.company.update({
                    where: { id: company.id },
                    data: { trialEndsAt: trialEnd }
                })
            }

            return { user, company, branch }
        })

        // Generate token
        const token = generateToken(result.user.id)

        // Create session
        await db.session.create({
            data: {
                userId: result.user.id,
                token,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
            }
        })

        return {
            success: true,
            user: {
                id: result.user.id,
                email: result.user.email,
                name: result.user.name,
                role: result.user.role,
                companyId: result.company.id,
                company: result.company as Company,
                branchId: result.branch.id,
                branch: result.branch as Branch,
            },
            token,
        }
    } catch (error) {
        console.error('Registration error:', error)
        return { success: false, error: 'Error al registrar la empresa' }
    }
}

// Login
export async function login(email: string, password: string): Promise<AuthResult> {
    try {
        // Find user
        const user = await db.user.findUnique({
            where: { email },
            include: {
                company: true,
                branches: {
                    include: { branch: true },
                    take: 1,
                },
            }
        })

        if (!user || !user.isActive) {
            return { success: false, error: 'Credenciales inválidas' }
        }

        // Verify password
        const isValid = await verifyPassword(password, user.password)
        if (!isValid) {
            return { success: false, error: 'Credenciales inválidas' }
        }

        // Check company status
        if (!user.company.isActive) {
            return { success: false, error: 'La empresa está desactivada' }
        }

        // Generate token
        const token = generateToken(user.id)

        // Create session
        await db.session.create({
            data: {
                userId: user.id,
                token,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            }
        })

        // Update last login
        await db.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() }
        })

        const userBranch = user.branches[0]

        return {
            success: true,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                companyId: user.companyId,
                company: user.company as Company,
                branchId: userBranch?.branchId,
                branch: userBranch?.branch as Branch,
            },
            token,
        }
    } catch (error) {
        console.error('Login error:', error)
        return { success: false, error: 'Error al iniciar sesión' }
    }
}

// Get current user from token (supports both cookie and Authorization header)
export async function getCurrentUser(): Promise<AuthUser | null> {
    try {
        const cookieStore = await cookies()
        let token = cookieStore.get('auth-token')?.value

        if (!token) return null

        return getUserFromToken(token)
    } catch {
        return null
    }
}

// Get user from request (supports both cookie and Authorization header)
export async function getUserFromRequest(request?: NextRequest): Promise<AuthUser | null> {
    try {
        // First try to get from Authorization header
        if (request) {
            const authHeader = request.headers.get('authorization')
            if (authHeader?.startsWith('Bearer ')) {
                const token = authHeader.slice(7)
                return getUserFromToken(token)
            }
        }

        // Fallback to cookie
        return getCurrentUser()
    } catch {
        return null
    }
}

// Internal helper to get user from a token
async function getUserFromToken(token: string): Promise<AuthUser | null> {
    try {
        const decoded = verifyToken(token)
        if (!decoded) return null

        const session = await db.session.findFirst({
            where: {
                token,
                expiresAt: { gt: new Date() }
            },
            include: {
                user: {
                    include: {
                        company: true,
                        branches: {
                            include: { branch: true },
                            take: 1,
                        }
                    }
                }
            }
        })

        if (!session) return null

        const { user } = session
        const userBranch = user.branches[0]

        return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            companyId: user.companyId,
            company: user.company as Company,
            branchId: userBranch?.branchId,
            branch: userBranch?.branch as Branch,
        }
    } catch {
        return null
    }
}

// Logout
export async function logout(): Promise<void> {
    try {
        const cookieStore = await cookies()
        const token = cookieStore.get('auth-token')?.value

        if (token) {
            await db.session.deleteMany({
                where: { token }
            })
        }

        cookieStore.delete('auth-token')
    } catch (error) {
        console.error('Logout error:', error)
    }
}

// Set auth cookie
export async function setAuthCookie(token: string): Promise<void> {
    const cookieStore = await cookies()
    cookieStore.set('auth-token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60, // 7 days
    })
}

// Check permissions
export function hasPermission(userRole: string, requiredRoles: string[]): boolean {
    const roleHierarchy = ['owner', 'admin', 'manager', 'staff', 'cashier']
    const userLevel = roleHierarchy.indexOf(userRole)
    const requiredLevel = Math.min(...requiredRoles.map(r => roleHierarchy.indexOf(r)))
    return userLevel <= requiredLevel
}
