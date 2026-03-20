'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
    LayoutDashboard,
    ShoppingCart,
    Package,
    Users,
    Truck,
    BarChart3,
    Settings,
    LogOut,
    Menu,
    X,
    Store,
    Wallet,
    Bell,
    DollarSign
} from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { useAppStore } from '@/stores/app-store'
import { CURRENCIES, type CurrencyCode } from '@/lib/currency'
import { MENU_ITEMS, canAccess, ROLE_LABELS } from '@/lib/permissions'

const MENU_ICONS: Record<string, any> = {
    '/':          LayoutDashboard,
    '/pos':       ShoppingCart,
    '/products':  Package,
    '/inventory': Package,
    '/customers': Users,
    '/suppliers': Truck,
    '/cash':      Wallet,
    '/reports':   BarChart3,
    '/settings':  Settings,
}

const CURRENCY_OPTIONS: CurrencyCode[] = ['CRC', 'USD']

export function Sidebar() {
    const [isOpen, setIsOpen] = useState(false)
    const pathname = usePathname()
    const { user, logout } = useAuthStore()
    const { currency, setCurrency } = useAppStore()

    const handleLogout = async () => {
        try {
            await fetch('/api/auth/logout', { method: 'POST' })
            logout()
            window.location.reload()
        } catch (error) {
            console.error('Logout error:', error)
        }
    }

    return (
        <>
            {/* Mobile Toggle */}
            <Button
                variant="ghost"
                size="icon"
                className="fixed top-4 left-4 z-50 lg:hidden"
                onClick={() => setIsOpen(!isOpen)}
            >
                {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>

            {/* Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={cn(
                    "fixed left-0 top-0 z-40 h-screen w-64 bg-card border-r transition-transform duration-300 lg:translate-x-0",
                    isOpen ? "translate-x-0" : "-translate-x-full"
                )}
            >
                <div className="flex flex-col h-full">
                    {/* Logo */}
                    <div className="flex items-center gap-3 px-6 py-4 border-b">
                        <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                            <Store className="h-6 w-6 text-white" />
                        </div>
                        <div>
                            <h1 className="font-bold text-lg">VerduPOS</h1>
                            <p className="text-xs text-muted-foreground">Sistema POS</p>
                        </div>
                    </div>

                    {/* Navigation */}
                    <ScrollArea className="flex-1 px-3 py-4">
                        <nav className="space-y-1">
                            {MENU_ITEMS.filter(item => canAccess(user?.role ?? 'cashier', item.minRole)).map((item) => {
                                const isActive = pathname === item.href
                                const Icon = MENU_ICONS[item.href]
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => setIsOpen(false)}
                                        className={cn(
                                            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                                            isActive
                                                ? "bg-primary text-primary-foreground"
                                                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                        )}
                                    >
                                        <Icon className="h-5 w-5" />
                                        {item.label}
                                    </Link>
                                )
                            })}
                        </nav>
                    </ScrollArea>

                    {/* Currency Selector */}
                    <div className="px-4 py-3 border-t">
                        <div className="flex items-center gap-2 mb-2">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                                Moneda
                            </span>
                        </div>
                        <div className="flex gap-2">
                            {CURRENCY_OPTIONS.map((code) => {
                                const cfg = CURRENCIES[code]
                                return (
                                    <button
                                        key={code}
                                        onClick={() => setCurrency(code)}
                                        className={cn(
                                            "flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-sm font-medium border transition-colors",
                                            currency === code
                                                ? "bg-primary text-primary-foreground border-primary"
                                                : "bg-background text-muted-foreground border-border hover:border-primary hover:text-primary"
                                        )}
                                    >
                                        <span className="font-bold">{cfg.symbol}</span>
                                        <span>{code}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* User Info */}
                    <div className="border-t p-4">
                        <div className="flex items-center gap-3 mb-3">
                            <Avatar className="h-9 w-9">
                                <AvatarFallback className="bg-primary/10 text-primary">
                                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{user?.name || 'Usuario'}</p>
                                <p className="text-xs text-muted-foreground truncate">
                                    {ROLE_LABELS[user?.role as keyof typeof ROLE_LABELS] ?? user?.role}
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Button variant="ghost" size="sm" className="flex-1">
                                <Bell className="h-4 w-4 mr-1" />
                                Alertas
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="flex-1 text-destructive hover:text-destructive"
                                onClick={handleLogout}
                            >
                                <LogOut className="h-4 w-4 mr-1" />
                                Salir
                            </Button>
                        </div>
                    </div>
                </div>
            </aside>
        </>
    )
}
