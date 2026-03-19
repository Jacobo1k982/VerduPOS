'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
    Settings, Store, Users, CreditCard, Bell,
    Shield, Database, Globe
} from 'lucide-react'

export default function SettingsPage() {
    const { user, isAuthenticated } = useAuthStore()
    const [isLoading, setIsLoading] = useState(false)

    if (!isAuthenticated || !user) return null

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold">Configuración</h1>
                <p className="text-muted-foreground">Administra tu cuenta y preferencias</p>
            </div>

            <Tabs defaultValue="general">
                <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
                    <TabsTrigger value="general">General</TabsTrigger>
                    <TabsTrigger value="subscription">Suscripción</TabsTrigger>
                    <TabsTrigger value="users">Usuarios</TabsTrigger>
                    <TabsTrigger value="integrations">Integraciones</TabsTrigger>
                </TabsList>

                <TabsContent value="general" className="space-y-6 mt-6">
                    {/* Company Info */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Store className="h-5 w-5" />
                                Información del Negocio
                            </CardTitle>
                            <CardDescription>Datos básicos de tu empresa</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="space-y-2">
                                    <Label>Nombre del Negocio</Label>
                                    <Input defaultValue={user.company?.name} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Razón Social</Label>
                                    <Input defaultValue={user.company?.legalName} placeholder="Opcional" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Email</Label>
                                    <Input defaultValue={user.company?.email} type="email" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Teléfono</Label>
                                    <Input defaultValue={user.company?.phone} />
                                </div>
                                <div className="space-y-2">
                                    <Label>RFC / NIT</Label>
                                    <Input defaultValue={user.company?.taxId} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Sitio Web</Label>
                                    <Input defaultValue={user.company?.website} placeholder="https://" />
                                </div>
                            </div>
                            <Button>Guardar Cambios</Button>
                        </CardContent>
                    </Card>

                    {/* Address */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Globe className="h-5 w-5" />
                                Dirección
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="space-y-2 md:col-span-2">
                                    <Label>Dirección</Label>
                                    <Input defaultValue={user.company?.address} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Ciudad</Label>
                                    <Input defaultValue={user.company?.city} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Estado</Label>
                                    <Input defaultValue={user.company?.state} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Código Postal</Label>
                                    <Input defaultValue={user.company?.postalCode} />
                                </div>
                                <div className="space-y-2">
                                    <Label>País</Label>
                                    <Input defaultValue={user.company?.country} />
                                </div>
                            </div>
                            <Button>Guardar Dirección</Button>
                        </CardContent>
                    </Card>

                    {/* POS Settings */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Settings className="h-5 w-5" />
                                Configuración del POS
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="space-y-2">
                                    <Label>Moneda</Label>
                                    <Input defaultValue={user.company?.currency} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Tasa de IVA (%)</Label>
                                    <Input defaultValue={user.company?.taxRate} type="number" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Zona Horaria</Label>
                                    <Input defaultValue={user.company?.timezone} />
                                </div>
                            </div>
                            <Button>Guardar Configuración</Button>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="subscription" className="space-y-6 mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <CreditCard className="h-5 w-5" />
                                Plan Actual
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center justify-between p-6 border rounded-lg bg-gradient-to-r from-green-500/10 to-emerald-500/10">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-xl font-bold">Plan Starter</h3>
                                        <Badge>Actual</Badge>
                                    </div>
                                    <p className="text-muted-foreground mt-1">$199 MXN / mes</p>
                                </div>
                                <Button variant="outline">Cambiar Plan</Button>
                            </div>

                            <div className="mt-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <span>Sucursales</span>
                                    <span className="font-medium">1 de 1</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span>Usuarios</span>
                                    <span className="font-medium">1 de 2</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span>Productos</span>
                                    <span className="font-medium">0 de 100</span>
                                </div>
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
                                    { name: 'Starter', price: 199, branches: 1, users: 2, products: 100, current: true },
                                    { name: 'Pro', price: 499, branches: 3, users: 10, products: 1000, current: false },
                                    { name: 'Enterprise', price: 999, branches: 'Ilimitadas', users: 'Ilimitados', products: 'Ilimitados', current: false },
                                ].map((plan) => (
                                    <div
                                        key={plan.name}
                                        className={`p-4 border rounded-lg ${plan.current ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : ''}`}
                                    >
                                        <h4 className="font-bold">{plan.name}</h4>
                                        <p className="text-2xl font-bold mt-2">${plan.price}<span className="text-sm font-normal">/mes</span></p>
                                        <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                                            <li>{plan.branches} sucursales</li>
                                            <li>{plan.users} usuarios</li>
                                            <li>{plan.products} productos</li>
                                        </ul>
                                        <Button
                                            className="w-full mt-4"
                                            variant={plan.current ? 'outline' : 'default'}
                                            disabled={plan.current}
                                        >
                                            {plan.current ? 'Plan Actual' : 'Seleccionar'}
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="users" className="space-y-6 mt-6">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle className="flex items-center gap-2">
                                        <Users className="h-5 w-5" />
                                        Usuarios
                                    </CardTitle>
                                    <CardDescription>Administra los usuarios de tu negocio</CardDescription>
                                </div>
                                <Button>
                                    <Users className="h-4 w-4 mr-2" />
                                    Invitar Usuario
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="divide-y">
                                <div className="flex items-center justify-between py-4">
                                    <div className="flex items-center gap-4">
                                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                                            {user.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                            <p className="font-medium">{user.name}</p>
                                            <p className="text-sm text-muted-foreground">{user.email}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <Badge>Propietario</Badge>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="integrations" className="space-y-6 mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Database className="h-5 w-5" />
                                Hardware
                            </CardTitle>
                            <CardDescription>Configuración de dispositivos</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between p-4 border rounded-lg">
                                <div>
                                    <p className="font-medium">Impresora Térmica</p>
                                    <p className="text-sm text-muted-foreground">Para tickets de venta</p>
                                </div>
                                <Button variant="outline">Configurar</Button>
                            </div>
                            <div className="flex items-center justify-between p-4 border rounded-lg">
                                <div>
                                    <p className="font-medium">Báscula</p>
                                    <p className="text-sm text-muted-foreground">Para productos por peso</p>
                                </div>
                                <Button variant="outline">Configurar</Button>
                            </div>
                            <div className="flex items-center justify-between p-4 border rounded-lg">
                                <div>
                                    <p className="font-medium">Lector de Código de Barras</p>
                                    <p className="text-sm text-muted-foreground">Escáner USB/Bluetooth</p>
                                </div>
                                <Button variant="outline">Configurar</Button>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Bell className="h-5 w-5" />
                                Notificaciones
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium">Alertas de Stock Bajo</p>
                                    <p className="text-sm text-muted-foreground">Notificar cuando el inventario esté bajo</p>
                                </div>
                                <Switch defaultChecked />
                            </div>
                            <Separator />
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium">Reportes Diarios</p>
                                    <p className="text-sm text-muted-foreground">Resumen de ventas por email</p>
                                </div>
                                <Switch defaultChecked />
                            </div>
                            <Separator />
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium">Productos por Vencer</p>
                                    <p className="text-sm text-muted-foreground">Alertar productos próximos a caducar</p>
                                </div>
                                <Switch defaultChecked />
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
