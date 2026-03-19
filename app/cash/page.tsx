'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
    Wallet, DollarSign, CreditCard, Banknote,
    Clock, CheckCircle, AlertTriangle, TrendingUp
} from 'lucide-react'

interface CashRegister {
    id: string
    name: string
    status: 'open' | 'closed'
    openingBalance: number
    closingBalance?: number
    expectedBalance?: number
    difference?: number
    openedAt: Date
    closedAt?: Date
    totalSales: number
    totalCash: number
    totalCard: number
    totalOther: number
    user: { id: string; name: string }
}

export default function CashPage() {
    const { user, isAuthenticated } = useAuthStore()
    const [openCashRegister, setOpenCashRegister] = useState<CashRegister | null>(null)
    const [lastClosed, setLastClosed] = useState<CashRegister | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [showOpenDialog, setShowOpenDialog] = useState(false)
    const [showCloseDialog, setShowCloseDialog] = useState(false)
    const [openingBalance, setOpeningBalance] = useState('')
    const [closingBalance, setClosingBalance] = useState('')
    const [isProcessing, setIsProcessing] = useState(false)

    useEffect(() => {
        if (!isAuthenticated) return
        loadData()
    }, [isAuthenticated])

    const loadData = async () => {
        try {
            const response = await fetch('/api/cash')
            const data = await response.json()
            if (data.success) {
                setOpenCashRegister(data.data.openCashRegister)
                setLastClosed(data.data.lastClosedCashRegister)
            }
        } catch (error) {
            console.error('Error loading cash data:', error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleOpenCash = async () => {
        setIsProcessing(true)
        try {
            const response = await fetch('/api/cash', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'open',
                    openingBalance: parseFloat(openingBalance) || 0
                })
            })

            const data = await response.json()
            if (data.success) {
                setOpenCashRegister(data.data)
                setShowOpenDialog(false)
                setOpeningBalance('')
            }
        } catch (error) {
            console.error('Error opening cash:', error)
        } finally {
            setIsProcessing(false)
        }
    }

    const handleCloseCash = async () => {
        if (!openCashRegister) return
        setIsProcessing(true)
        try {
            const response = await fetch('/api/cash', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'close',
                    cashRegisterId: openCashRegister.id,
                    closingBalance: parseFloat(closingBalance) || 0
                })
            })

            const data = await response.json()
            if (data.success) {
                setOpenCashRegister(null)
                setLastClosed(data.data)
                setShowCloseDialog(false)
                setClosingBalance('')
                loadData()
            }
        } catch (error) {
            console.error('Error closing cash:', error)
        } finally {
            setIsProcessing(false)
        }
    }

    if (!isAuthenticated) return null

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Control de Caja</h1>
                    <p className="text-muted-foreground">Gestión de apertura y cierre de caja</p>
                </div>
                {openCashRegister ? (
                    <Button
                        variant="destructive"
                        onClick={() => setShowCloseDialog(true)}
                    >
                        Cerrar Caja
                    </Button>
                ) : (
                    <Button
                        className="bg-gradient-to-r from-green-500 to-emerald-600"
                        onClick={() => setShowOpenDialog(true)}
                    >
                        <Wallet className="h-4 w-4 mr-2" />
                        Abrir Caja
                    </Button>
                )}
            </div>

            {/* Cash Register Status */}
            {isLoading ? (
                <div className="grid gap-6 lg:grid-cols-2">
                    {[...Array(2)].map((_, i) => (
                        <Card key={i} className="animate-pulse">
                            <CardHeader>
                                <div className="h-6 bg-muted rounded w-32" />
                            </CardHeader>
                            <CardContent>
                                <div className="h-32 bg-muted rounded" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : openCashRegister ? (
                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Current Cash Register */}
                    <Card className="border-0 shadow-lg">
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle className="flex items-center gap-2">
                                        <Wallet className="h-5 w-5 text-green-500" />
                                        {openCashRegister.name}
                                    </CardTitle>
                                    <CardDescription>
                                        Abierta por {openCashRegister.user.name}
                                    </CardDescription>
                                </div>
                                <Badge className="bg-green-500">
                                    <Clock className="h-3 w-3 mr-1" />
                                    Abierta
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 bg-muted rounded-lg">
                                    <p className="text-sm text-muted-foreground">Saldo Inicial</p>
                                    <p className="text-2xl font-bold">${openCashRegister.openingBalance.toFixed(2)}</p>
                                </div>
                                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                                    <p className="text-sm text-muted-foreground">Ventas Totales</p>
                                    <p className="text-2xl font-bold text-green-600">${openCashRegister.totalSales.toFixed(2)}</p>
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Banknote className="h-4 w-4 text-green-500" />
                                        <span>Efectivo</span>
                                    </div>
                                    <span className="font-medium">${openCashRegister.totalCash.toFixed(2)}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <CreditCard className="h-4 w-4 text-blue-500" />
                                        <span>Tarjeta</span>
                                    </div>
                                    <span className="font-medium">${openCashRegister.totalCard.toFixed(2)}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <DollarSign className="h-4 w-4 text-purple-500" />
                                        <span>Otros</span>
                                    </div>
                                    <span className="font-medium">${openCashRegister.totalOther.toFixed(2)}</span>
                                </div>
                            </div>

                            <Separator />

                            <div className="p-4 bg-muted rounded-lg">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm text-muted-foreground">Saldo Esperado</span>
                                    <span className="font-bold">
                                        ${(openCashRegister.openingBalance + openCashRegister.totalCash + openCashRegister.totalOther - openCashRegister.totalRefunds).toFixed(2)}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Abierta desde {new Date(openCashRegister.openedAt).toLocaleString('es-MX')}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Quick Actions */}
                    <Card className="border-0 shadow-lg">
                        <CardHeader>
                            <CardTitle>Acciones Rápidas</CardTitle>
                            <CardDescription>Movimientos de caja</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <Button variant="outline" className="h-20 flex-col">
                                    <TrendingUp className="h-6 w-6 mb-2 text-green-500" />
                                    <span>Ingreso</span>
                                </Button>
                                <Button variant="outline" className="h-20 flex-col">
                                    <TrendingUp className="h-6 w-6 mb-2 text-red-500 rotate-180" />
                                    <span>Retiro</span>
                                </Button>
                            </div>

                            <div className="p-4 bg-muted rounded-lg">
                                <p className="text-sm text-muted-foreground mb-2">Cerrar Caja</p>
                                <p className="text-sm">
                                    Al cerrar la caja, deberás contar el efectivo real y registrar el monto final.
                                </p>
                                <Button
                                    className="w-full mt-4"
                                    variant="destructive"
                                    onClick={() => setShowCloseDialog(true)}
                                >
                                    Cerrar Caja
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            ) : (
                <Card className="border-0 shadow-lg">
                    <CardContent className="flex flex-col items-center justify-center py-12">
                        <div className="h-16 w-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mb-4">
                            <AlertTriangle className="h-8 w-8 text-amber-500" />
                        </div>
                        <h2 className="text-xl font-semibold mb-2">No hay caja abierta</h2>
                        <p className="text-muted-foreground text-center mb-6">
                            Abre la caja para comenzar a registrar ventas
                        </p>
                        <Button
                            className="bg-gradient-to-r from-green-500 to-emerald-600"
                            onClick={() => setShowOpenDialog(true)}
                        >
                            <Wallet className="h-4 w-4 mr-2" />
                            Abrir Caja
                        </Button>
                    </CardContent>
                </Card>
            )}

            {/* Last Closed Cash Register */}
            {lastClosed && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <CheckCircle className="h-5 w-5 text-muted-foreground" />
                            Último Cierre de Caja
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Cerrado el {new Date(lastClosed.closedAt!).toLocaleString('es-MX')}
                                </p>
                                <p className="font-medium mt-1">
                                    Total: ${lastClosed.closingBalance?.toFixed(2)}
                                </p>
                            </div>
                            <Badge variant="outline">
                                Diferencia: ${(lastClosed.difference || 0).toFixed(2)}
                            </Badge>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Open Dialog */}
            <Dialog open={showOpenDialog} onOpenChange={setShowOpenDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Abrir Caja</DialogTitle>
                        <DialogDescription>
                            Ingresa el monto inicial en efectivo
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label>Saldo Inicial</Label>
                            <Input
                                type="number"
                                step="0.01"
                                value={openingBalance}
                                onChange={(e) => setOpeningBalance(e.target.value)}
                                placeholder="0.00"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowOpenDialog(false)}>
                            Cancelar
                        </Button>
                        <Button
                            onClick={handleOpenCash}
                            disabled={isProcessing}
                            className="bg-gradient-to-r from-green-500 to-emerald-600"
                        >
                            {isProcessing ? 'Abriendo...' : 'Abrir Caja'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Close Dialog */}
            <Dialog open={showCloseDialog} onOpenChange={setShowCloseDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Cerrar Caja</DialogTitle>
                        <DialogDescription>
                            Cuenta el efectivo y registra el monto final
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        {openCashRegister && (
                            <div className="p-4 bg-muted rounded-lg">
                                <p className="text-sm text-muted-foreground">Saldo Esperado</p>
                                <p className="text-2xl font-bold">
                                    ${(openCashRegister.openingBalance + openCashRegister.totalCash + openCashRegister.totalOther - openCashRegister.totalRefunds).toFixed(2)}
                                </p>
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label>Saldo Final (Efectivo contado)</Label>
                            <Input
                                type="number"
                                step="0.01"
                                value={closingBalance}
                                onChange={(e) => setClosingBalance(e.target.value)}
                                placeholder="0.00"
                            />
                        </div>
                        {openCashRegister && closingBalance && (
                            <div className="p-4 bg-muted rounded-lg">
                                <p className="text-sm text-muted-foreground">Diferencia</p>
                                <p className={`text-xl font-bold ${parseFloat(closingBalance) - (openCashRegister.openingBalance + openCashRegister.totalCash) >= 0
                                        ? 'text-green-500'
                                        : 'text-red-500'
                                    }`}>
                                    ${(parseFloat(closingBalance) - (openCashRegister.openingBalance + openCashRegister.totalCash)).toFixed(2)}
                                </p>
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowCloseDialog(false)}>
                            Cancelar
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleCloseCash}
                            disabled={isProcessing}
                        >
                            {isProcessing ? 'Cerrando...' : 'Cerrar Caja'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
