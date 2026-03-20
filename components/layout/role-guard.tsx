'use client'

import { useAuthStore } from '@/stores/auth-store'
import { canAccess, ROLE_LABELS, type Role } from '@/lib/permissions'
import { ShieldX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

interface RoleGuardProps {
    minRole: Role
    children: React.ReactNode
}

export function RoleGuard({ minRole, children }: RoleGuardProps) {
    const { user } = useAuthStore()

    if (!user) return null

    if (!canAccess(user.role, minRole)) {
        return (
            <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] gap-6 text-center px-6">
                <div className="h-20 w-20 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                    <ShieldX className="h-10 w-10 text-red-500" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold">Acceso denegado</h2>
                    <p className="text-muted-foreground mt-2 max-w-sm">
                        Tu rol de <strong>{ROLE_LABELS[user.role as Role] ?? user.role}</strong> no tiene
                        permiso para acceder a esta sección.
                    </p>
                </div>
                <Button asChild variant="outline">
                    <Link href="/pos">Ir al Punto de Venta</Link>
                </Button>
            </div>
        )
    }

    return <>{children}</>
}
