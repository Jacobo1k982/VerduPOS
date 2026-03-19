'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import {
    Users, Search, Plus, Phone, Mail, MapPin,
    Star, DollarSign, ShoppingBag
} from 'lucide-react'
import type { Customer } from '@/types'

export default function CustomersPage() {
    const { isAuthenticated } = useAuthStore()
    const [customers, setCustomers] = useState<Customer[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [showDialog, setShowDialog] = useState(false)
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        address: '',
        city: ''
    })

    useEffect(() => {
        if (!isAuthenticated) return
        loadCustomers()
    }, [isAuthenticated])

    const loadCustomers = async () => {
        try {
            const response = await fetch('/api/customers')
            const data = await response.json()
            if (data.success) {
                setCustomers(data.data)
            }
        } catch (error) {
            console.error('Error loading customers:', error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            const response = await fetch('/api/customers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })
            const data = await response.json()
            if (data.success) {
                setCustomers([...customers, data.data])
                setShowDialog(false)
                setFormData({ name: '', email: '', phone: '', address: '', city: '' })
            }
        } catch (error) {
            console.error('Error creating customer:', error)
        }
    }

    const filteredCustomers = customers.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.phone?.includes(search) ||
        c.email?.toLowerCase().includes(search.toLowerCase())
    )

    if (!isAuthenticated) return null

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Clientes</h1>
                    <p className="text-muted-foreground">{customers.length} clientes registrados</p>
                </div>
                <Button
                    onClick={() => setShowDialog(true)}
                    className="bg-gradient-to-r from-green-500 to-emerald-600"
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Nuevo Cliente
                </Button>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Buscar por nombre, teléfono o email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                />
            </div>

            {/* Customers Grid */}
            {isLoading ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[...Array(6)].map((_, i) => (
                        <Card key={i} className="animate-pulse">
                            <CardContent className="p-6">
                                <div className="h-4 bg-muted rounded w-3/4 mb-4" />
                                <div className="h-3 bg-muted rounded w-1/2" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredCustomers.map((customer) => (
                        <Card key={customer.id} className="hover:shadow-lg transition-shadow">
                            <CardContent className="p-6">
                                <div className="flex items-start justify-between mb-4">
                                    <div>
                                        <h3 className="font-semibold">{customer.name}</h3>
                                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                                            <Phone className="h-3 w-3" />
                                            {customer.phone || 'Sin teléfono'}
                                        </div>
                                    </div>
                                    {customer.totalOrders > 0 && (
                                        <Badge variant="secondary" className="flex items-center gap-1">
                                            <Star className="h-3 w-3" />
                                            Cliente
                                        </Badge>
                                    )}
                                </div>

                                <div className="space-y-2 text-sm">
                                    {customer.email && (
                                        <div className="flex items-center gap-2 text-muted-foreground">
                                            <Mail className="h-3 w-3" />
                                            {customer.email}
                                        </div>
                                    )}
                                    {customer.address && (
                                        <div className="flex items-center gap-2 text-muted-foreground">
                                            <MapPin className="h-3 w-3" />
                                            {customer.city ? `${customer.address}, ${customer.city}` : customer.address}
                                        </div>
                                    )}
                                </div>

                                <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t">
                                    <div className="text-center">
                                        <DollarSign className="h-4 w-4 mx-auto text-green-500" />
                                        <p className="text-sm font-medium">${customer.totalSpent.toFixed(0)}</p>
                                        <p className="text-xs text-muted-foreground">Total</p>
                                    </div>
                                    <div className="text-center">
                                        <ShoppingBag className="h-4 w-4 mx-auto text-blue-500" />
                                        <p className="text-sm font-medium">{customer.totalOrders}</p>
                                        <p className="text-xs text-muted-foreground">Pedidos</p>
                                    </div>
                                    <div className="text-center">
                                        <Star className="h-4 w-4 mx-auto text-amber-500" />
                                        <p className="text-sm font-medium">{customer.points}</p>
                                        <p className="text-xs text-muted-foreground">Puntos</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* New Customer Dialog */}
            <Dialog open={showDialog} onOpenChange={setShowDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Nuevo Cliente</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Nombre *</Label>
                            <Input
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Teléfono</Label>
                                <Input
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Email</Label>
                                <Input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Dirección</Label>
                            <Input
                                value={formData.address}
                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Ciudad</Label>
                            <Input
                                value={formData.city}
                                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setShowDialog(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit" className="bg-gradient-to-r from-green-500 to-emerald-600">
                                Guardar
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    )
}
