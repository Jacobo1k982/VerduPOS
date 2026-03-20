'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { RoleGuard } from '@/components/layout/role-guard'
import { ROLE_LABELS, ROLE_DESCRIPTIONS } from '@/lib/permissions'
import { useCurrency } from '@/hooks/use-currency'
import { toast } from 'sonner'
import {
    Settings, Store, Users, CreditCard, Shield,
    Plus, Pencil, Trash2, Download, FileText,
    CheckCircle, Eye, EyeOff, UserCheck, UserX
} from 'lucide-react'

interface AppUser {
    id: string
    name: string
    email: string
    role: string
    isActive: boolean
    lastLoginAt: string | null
    createdAt: string
}

const ROLE_COLORS: Record<string, string> = {
    owner:   'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
    admin:   'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    manager: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    staff:   'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
    cashier: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
}

export default function SettingsPage() {
    const { user, isAuthenticated } = useAuthStore()
    const { format } = useCurrency()

    // Users state
    const [users,        setUsers]        = useState<AppUser[]>([])
    const [loadingUsers, setLoadingUsers] = useState(true)
    const [showUserForm, setShowUserForm] = useState(false)
    const [editingUser,  setEditingUser]  = useState<AppUser | null>(null)
    const [showPassword, setShowPassword] = useState(false)
    const [savingUser,   setSavingUser]   = useState(false)

    const [userForm, setUserForm] = useState({
        name: '', email: '', password: '', role: 'cashier', newPassword: ''
    })

    // Export state
    const [exportFrom,   setExportFrom]   = useState('')
    const [exportTo,     setExportTo]     = useState('')
    const [exporting,    setExporting]    = useState<string | null>(null)

    useEffect(() => {
        if (!isAuthenticated) return
        loadUsers()
        // Default export range: current month
        const now = new Date()
        setExportFrom(`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-01`)
        setExportTo(now.toISOString().split('T')[0])
    }, [isAuthenticated])

    const loadUsers = async () => {
        setLoadingUsers(true)
        try {
            const res  = await fetch('/api/users')
            const data = await res.json()
            if (data.success) setUsers(data.data)
        } catch (e) { console.error(e) }
        finally { setLoadingUsers(false) }
    }

    const openNewUser = () => {
        setEditingUser(null)
        setUserForm({ name: '', email: '', password: '', role: 'cashier', newPassword: '' })
        setShowPassword(false)
        setShowUserForm(true)
    }

    const openEditUser = (u: AppUser) => {
        setEditingUser(u)
        setUserForm({ name: u.name, email: u.email, password: '', role: u.role, newPassword: '' })
        setShowPassword(false)
        setShowUserForm(true)
    }

    const saveUser = async () => {
        if (!userForm.name || !userForm.email || (!editingUser && !userForm.password)) {
            toast.error('Completá todos los campos requeridos')
            return
        }
        setSavingUser(true)
        try {
            const body = editingUser
                ? { id: editingUser.id, name: userForm.name, role: userForm.role, newPassword: userForm.newPassword || undefined }
                : { name: userForm.name, email: userForm.email, password: userForm.password, role: userForm.role }

            const res  = await fetch('/api/users', {
                method: editingUser ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            })
            const data = await res.json()
            if (data.success) {
                toast.success(editingUser ? 'Usuario actualizado' : 'Usuario creado')
                setShowUserForm(false)
                loadUsers()
            } else {
                toast.error(data.error)
            }
        } catch (e) { toast.error('Error al guardar') }
        finally { setSavingUser(false) }
    }

    const toggleUserActive = async (u: AppUser) => {
        try {
            const res  = await fetch('/api/users', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: u.id, isActive: !u.isActive })
            })
            const data = await res.json()
            if (data.success) {
                toast.success(u.isActive ? 'Usuario desactivado' : 'Usuario activado')
                loadUsers()
            } else toast.error(data.error)
        } catch (e) { toast.error('Error') }
    }

    const handleExport = async (type: string) => {
        setExporting(type)
        try {
            const params = new URLSearchParams({ type })
            if (exportFrom) params.set('from', exportFrom)
            if (exportTo)   params.set('to',   exportTo)

            const res = await fetch(`/api/export?${params}`)
            if (!res.ok) { toast.error('Error al exportar'); return }

            const blob     = await res.blob()
            const url      = URL.createObjectURL(blob)
            const a        = document.createElement('a')
            a.href         = url
            a.download     = res.headers.get('content-disposition')?.split('filename="')[1]?.replace('"','') ?? `export_${type}.csv`
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            URL.revokeObjectURL(url)
            toast.success('Archivo descargado')
        } catch (e) { toast.error('Error al descargar') }
        finally { setExporting(null) }
    }

    const isOwnerOrAdmin = user?.role === 'owner' || user?.role === 'admin'

    if (!isAuthenticated || !user) return null

    return (
        <RoleGuard minRole="admin">
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">Configuración</h1>
                <p className="text-muted-foreground">Administrá tu cuenta y preferencias</p>
            </div>

            <Tabs defaultValue="users">
                <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
                    <TabsTrigger value="users">Usuarios</TabsTrigger>
                    <TabsTrigger value="export">Exportar</TabsTrigger>
                    <TabsTrigger value="subscription">Suscripción</TabsTrigger>
                </TabsList>

                {/* ── USUARIOS ──────────────────────────────────────── */}
                <TabsContent value="users" className="space-y-4 mt-6">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle className="flex items-center gap-2">
                                        <Users className="h-5 w-5" /> Usuarios del negocio
                                    </CardTitle>
                                    <CardDescription>Gestioná quién puede acceder al sistema</CardDescription>
                                </div>
                                {isOwnerOrAdmin && (
                                    <Button onClick={openNewUser} size="sm">
                                        <Plus className="h-4 w-4 mr-1.5" /> Nuevo usuario
                                    </Button>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent>
                            {loadingUsers ? (
                                <div className="space-y-3">
                                    {[...Array(3)].map((_, i) => (
                                        <div key={i} className="h-14 bg-muted rounded-lg animate-pulse" />
                                    ))}
                                </div>
                            ) : (
                                <div className="divide-y">
                                    {users.map(u => (
                                        <div key={u.id} className="flex items-center justify-between py-3 gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold shrink-0">
                                                    {u.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-sm font-medium truncate">{u.name}</p>
                                                        {!u.isActive && <Badge variant="destructive" className="text-[10px] px-1">Inactivo</Badge>}
                                                    </div>
                                                    <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[u.role] ?? ROLE_COLORS.staff}`}>
                                                    {ROLE_LABELS[u.role] ?? u.role}
                                                </span>
                                                {isOwnerOrAdmin && u.id !== user.id && u.role !== 'owner' && (
                                                    <div className="flex gap-1">
                                                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditUser(u)}>
                                                            <Pencil className="h-3.5 w-3.5" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleUserActive(u)}
                                                            title={u.isActive ? 'Desactivar' : 'Activar'}>
                                                            {u.isActive
                                                                ? <UserX className="h-3.5 w-3.5 text-red-500" />
                                                                : <UserCheck className="h-3.5 w-3.5 text-green-500" />}
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Roles guide */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm flex items-center gap-2">
                                <Shield className="h-4 w-4" /> Guía de roles
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                                {Object.entries(ROLE_LABELS).map(([role, label]) => (
                                    <div key={role} className="flex items-center gap-2">
                                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[role]}`}>{label}</span>
                                        <span className="text-xs text-muted-foreground">
                                            {ROLE_DESCRIPTIONS[role as keyof typeof ROLE_DESCRIPTIONS]}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* ── EXPORTAR ──────────────────────────────────────── */}
                <TabsContent value="export" className="space-y-4 mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Download className="h-5 w-5" /> Exportar datos
                            </CardTitle>
                            <CardDescription>Descargá tus datos en formato CSV compatible con Excel</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Date range */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs">Desde</Label>
                                    <Input type="date" value={exportFrom} onChange={e => setExportFrom(e.target.value)} />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Hasta</Label>
                                    <Input type="date" value={exportTo} onChange={e => setExportTo(e.target.value)} />
                                </div>
                            </div>

                            <Separator />

                            {/* Export options */}
                            <div className="space-y-2">
                                {[
                                    { type: 'sales',        icon: FileText, label: 'Ventas (resumen)', desc: 'Una fila por venta con totales' },
                                    { type: 'sales_detail', icon: FileText, label: 'Ventas (detalle)',  desc: 'Una fila por producto vendido' },
                                    { type: 'libro_ventas', icon: CheckCircle, label: 'Libro de ventas mensual', desc: 'Para declaración régimen simplificado' },
                                    { type: 'products',     icon: Store,    label: 'Catálogo de productos', desc: 'Todos los productos con precios' },
                                    { type: 'inventory',    icon: Store,    label: 'Inventario actual', desc: 'Stock actual por producto' },
                                ].map(({ type, icon: Icon, label, desc }) => (
                                    <div key={type} className="flex items-center justify-between p-3 border rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <Icon className="h-4 w-4 text-muted-foreground" />
                                            <div>
                                                <p className="text-sm font-medium">{label}</p>
                                                <p className="text-xs text-muted-foreground">{desc}</p>
                                            </div>
                                        </div>
                                        <Button size="sm" variant="outline" onClick={() => handleExport(type)}
                                            disabled={exporting === type}>
                                            {exporting === type
                                                ? 'Generando...'
                                                : <><Download className="h-3.5 w-3.5 mr-1.5" />CSV</>}
                                        </Button>
                                    </div>
                                ))}
                            </div>

                            <p className="text-xs text-muted-foreground">
                                Los archivos incluyen el marcador BOM para que Excel los abra correctamente con tildes y caracteres especiales.
                            </p>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* ── SUSCRIPCIÓN ───────────────────────────────────── */}
                <TabsContent value="subscription" className="space-y-4 mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <CreditCard className="h-5 w-5" /> Plan Actual
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xl font-bold">Plan Starter</h3>
                                    <p className="text-muted-foreground mt-1">₡7.000 CRC / mes</p>
                                </div>
                                <Button variant="outline">Cambiar Plan</Button>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Planes Disponibles</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid gap-4 md:grid-cols-3">
                                {[
                                    { name: 'Starter',   monthlyPrice: 7000,  annualPrice: 70000,   branches: 1,            users: 2,            products: '1.000',      customers: '500',       current: true  },
                                    { name: 'Pro',       monthlyPrice: 18000, annualPrice: 180000,  branches: 3,            users: 10,           products: '5.000',      customers: '5.000',     current: false },
                                    { name: 'Enterprise',monthlyPrice: 45000, annualPrice: 450000,  branches: 'Ilimitadas', users: 'Ilimitados', products: 'Ilimitados', customers: 'Ilimitados', current: false },
                                ].map(plan => (
                                    <div key={plan.name} className={`p-4 border rounded-lg ${plan.current ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : ''}`}>
                                        <h4 className="font-bold">{plan.name}</h4>
                                        <p className="text-2xl font-bold mt-2">
                                            ₡{plan.monthlyPrice.toLocaleString('es-CR')}
                                            <span className="text-sm font-normal text-muted-foreground">/mes</span>
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            ₡{plan.annualPrice.toLocaleString('es-CR')}/año
                                            <span className="text-green-600 font-medium"> (2 meses gratis)</span>
                                        </p>
                                        <ul className="text-sm mt-3 space-y-1 text-muted-foreground">
                                            <li>{plan.branches} sucursal(es)</li>
                                            <li>{plan.users} usuario(s)</li>
                                            <li>{plan.products} productos</li>
                                            <li>{plan.customers} clientes</li>
                                        </ul>
                                        <Button className="w-full mt-4" size="sm"
                                            variant={plan.current ? 'outline' : 'default'}
                                            disabled={plan.current}>
                                            {plan.current ? 'Plan Actual' : 'Seleccionar'}
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* ── DIALOG: Create / Edit user ─────────────────────── */}
            <Dialog open={showUserForm} onOpenChange={setShowUserForm}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingUser ? 'Editar usuario' : 'Nuevo usuario'}</DialogTitle>
                        <DialogDescription>
                            {editingUser ? 'Modificá los datos del usuario' : 'Creá una cuenta para un empleado'}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <Label>Nombre completo *</Label>
                            <Input value={userForm.name} onChange={e => setUserForm(f => ({ ...f, name: e.target.value }))} placeholder="Juan Pérez" />
                        </div>
                        {!editingUser && (
                            <div className="space-y-1.5">
                                <Label>Email *</Label>
                                <Input type="email" value={userForm.email} onChange={e => setUserForm(f => ({ ...f, email: e.target.value }))} placeholder="juan@negocio.com" />
                            </div>
                        )}
                        <div className="space-y-1.5">
                            <Label>{editingUser ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña *'}</Label>
                            <div className="relative">
                                <Input
                                    type={showPassword ? 'text' : 'password'}
                                    value={editingUser ? userForm.newPassword : userForm.password}
                                    onChange={e => setUserForm(f => editingUser
                                        ? { ...f, newPassword: e.target.value }
                                        : { ...f, password: e.target.value })}
                                    placeholder="Mínimo 6 caracteres"
                                />
                                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                                    onClick={() => setShowPassword(v => !v)}>
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Rol *</Label>
                            <Select value={userForm.role} onValueChange={v => setUserForm(f => ({ ...f, role: v }))}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {Object.entries(ROLE_LABELS).filter(([r]) => r !== 'owner').map(([role, label]) => (
                                        <SelectItem key={role} value={role}>{label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowUserForm(false)}>Cancelar</Button>
                        <Button onClick={saveUser} disabled={savingUser}>
                            {savingUser ? 'Guardando...' : 'Guardar'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
        </RoleGuard>
    )
}
