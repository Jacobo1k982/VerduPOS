'use client'

import { useEffect, useState, useRef } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useCurrency } from '@/hooks/use-currency'
import {
    Wallet, CreditCard, Banknote, Smartphone,
    Clock, CheckCircle, AlertTriangle, TrendingUp,
    TrendingDown, Printer, DollarSign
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
    totalTransfer: number
    totalOther: number
    totalRefunds: number
    user: { id: string; name: string }
}

export default function CashPage() {
    const { user, isAuthenticated } = useAuthStore()
    const { format } = useCurrency()
    const [openCR, setOpenCR]       = useState<CashRegister | null>(null)
    const [lastClosed, setLastClosed] = useState<CashRegister | null>(null)
    const [isLoading, setIsLoading]  = useState(true)
    const [showOpen,  setShowOpen]   = useState(false)
    const [showClose, setShowClose]  = useState(false)
    const [showReport, setShowReport] = useState(false)
    const [showMovement, setShowMovement] = useState<'income' | 'expense' | null>(null)
    const [openingBalance, setOpeningBalance] = useState('')
    const [closingBalance, setClosingBalance] = useState('')
    const [movementAmount, setMovementAmount] = useState('')
    const [movementReason, setMovementReason] = useState('')
    const [isProcessing, setIsProcessing] = useState(false)
    const reportRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!isAuthenticated) return
        loadData()
    }, [isAuthenticated])

    const loadData = async () => {
        try {
            const res  = await fetch('/api/cash')
            const data = await res.json()
            if (data.success) {
                setOpenCR(data.data.openCashRegister)
                setLastClosed(data.data.lastClosedCashRegister)
            }
        } catch (e) { console.error(e) }
        finally { setIsLoading(false) }
    }

    const handleOpen = async () => {
        setIsProcessing(true)
        try {
            const res  = await fetch('/api/cash', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'open', openingBalance: parseFloat(openingBalance) || 0 })
            })
            const data = await res.json()
            if (data.success) { setOpenCR(data.data); setShowOpen(false); setOpeningBalance('') }
        } catch (e) { console.error(e) }
        finally { setIsProcessing(false) }
    }

    const handleClose = async () => {
        if (!openCR) return
        setIsProcessing(true)
        try {
            const res  = await fetch('/api/cash', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'close',
                    cashRegisterId: openCR.id,
                    closingBalance: parseFloat(closingBalance) || 0
                })
            })
            const data = await res.json()
            if (data.success) {
                setLastClosed(data.data)
                setOpenCR(null)
                setShowClose(false)
                setClosingBalance('')
                setShowReport(true)
                loadData()
            }
        } catch (e) { console.error(e) }
        finally { setIsProcessing(false) }
    }

    const handleMovement = async () => {
        if (!openCR || !movementAmount) return
        setIsProcessing(true)
        try {
            const res  = await fetch('/api/cash', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: showMovement === 'income' ? 'deposit' : 'withdrawal',
                    cashRegisterId: openCR.id,
                    amount: parseFloat(movementAmount) || 0,
                    reason: movementReason
                })
            })
            const data = await res.json()
            if (data.success) { setShowMovement(null); setMovementAmount(''); setMovementReason(''); loadData() }
        } catch (e) { console.error(e) }
        finally { setIsProcessing(false) }
    }

    const printReport = (cr: CashRegister) => {
        const win = window.open('', '_blank', 'width=400,height=600')
        if (!win || !reportRef.current) return
        win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Cierre de Caja</title>
        <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Courier New',monospace;font-size:12px;padding:16px;width:300px}
        .center{text-align:center}.bold{font-weight:bold}.row{display:flex;justify-content:space-between;margin:3px 0}
        .sep{border-top:1px dashed #000;margin:8px 0}.big{font-size:16px;font-weight:bold}.ok{color:green}.bad{color:red}
        @media print{body{width:100%}}</style></head><body>
        ${reportRef.current.innerHTML}
        <script>window.onload=function(){window.print();window.close()}<\/script></body></html>`)
        win.document.close()
    }

    // Computed
    const expectedBalance = openCR
        ? (openCR.openingBalance ?? 0) + (openCR.totalCash ?? 0) + (openCR.totalTransfer ?? 0)
        : 0
    const diff = openCR && closingBalance
        ? parseFloat(closingBalance) - expectedBalance
        : 0

    if (!isAuthenticated) return null

    const CRCard = ({ cr, closed = false }: { cr: CashRegister; closed?: boolean }) => (
        <div ref={closed ? reportRef : undefined} className="font-mono text-xs space-y-1.5">
            <div className="text-center space-y-0.5">
                <p className="font-bold text-sm">{user?.company?.name ?? 'VerduPOS'}</p>
                <p>{closed ? 'REPORTE DE CIERRE DE CAJA' : 'CAJA ABIERTA'}</p>
                <p>{closed && cr.closedAt
                    ? new Date(cr.closedAt).toLocaleString('es-CR')
                    : new Date(cr.openedAt).toLocaleString('es-CR')
                }</p>
                <p>Cajero: {cr.user?.name ?? "—"}</p>
            </div>
            <Separator className="border-dashed" />
            <div className="space-y-0.5">
                <div className="flex justify-between"><span>Saldo inicial</span><span>{format(cr.openingBalance)}</span></div>
                <div className="flex justify-between text-green-600 font-medium"><span>Total ventas</span><span>{format(cr.totalSales)}</span></div>
            </div>
            <Separator className="border-dashed" />
            <p className="text-muted-foreground text-center">Desglose por método</p>
            <div className="space-y-0.5">
                <div className="flex justify-between items-center">
                    <span className="flex items-center gap-1"><Banknote className="h-3 w-3" /> Efectivo</span>
                    <span>{format(cr.totalCash ?? 0)}</span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="flex items-center gap-1"><Smartphone className="h-3 w-3 text-blue-500" /> SINPE</span>
                    <span>{format(cr.totalTransfer ?? 0)}</span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="flex items-center gap-1"><CreditCard className="h-3 w-3 text-purple-500" /> Tarjeta</span>
                    <span>{format(cr.totalCard ?? 0)}</span>
                </div>
                {cr.totalOther > 0 && (
                    <div className="flex justify-between items-center">
                        <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" /> Otros</span>
                        <span>{format(cr.totalOther ?? 0)}</span>
                    </div>
                )}
            </div>
            {closed && (
                <>
                    <Separator className="border-dashed" />
                    <div className="space-y-0.5">
                        <div className="flex justify-between"><span>Saldo esperado</span><span>{format(cr.expectedBalance ?? 0)}</span></div>
                        <div className="flex justify-between"><span>Saldo contado</span><span className="font-bold">{format(cr.closingBalance ?? 0)}</span></div>
                        <div className={`flex justify-between font-bold ${(cr.difference ?? 0) >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                            <span>Diferencia</span>
                            <span>{(cr.difference ?? 0) >= 0 ? '+' : ''}{format(cr.difference ?? 0)}</span>
                        </div>
                    </div>
                </>
            )}
        </div>
    )

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Control de Caja</h1>
                    <p className="text-muted-foreground">Apertura, cierre y movimientos</p>
                </div>
                {openCR ? (
                    <Button variant="destructive" onClick={() => setShowClose(true)}>
                        Cerrar Caja
                    </Button>
                ) : (
                    <Button className="bg-gradient-to-r from-green-500 to-emerald-600" onClick={() => setShowOpen(true)}>
                        <Wallet className="h-4 w-4 mr-2" /> Abrir Caja
                    </Button>
                )}
            </div>

            {isLoading ? (
                <div className="grid gap-6 lg:grid-cols-2">
                    {[...Array(2)].map((_, i) => (
                        <Card key={i} className="animate-pulse h-64" />
                    ))}
                </div>
            ) : openCR ? (
                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Status card */}
                    <Card className="border-0 shadow-lg">
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle className="flex items-center gap-2">
                                        <Wallet className="h-5 w-5 text-green-500" /> {openCR.name}
                                    </CardTitle>
                                    <CardDescription>Cajero: {openCR.user?.name ?? "—"}</CardDescription>
                                </div>
                                <Badge className="bg-green-500"><Clock className="h-3 w-3 mr-1" />Abierta</Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="p-3 bg-muted rounded-lg">
                                    <p className="text-xs text-muted-foreground">Saldo Inicial</p>
                                    <p className="text-xl font-bold">{format(openCR.openingBalance)}</p>
                                </div>
                                <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                                    <p className="text-xs text-muted-foreground">Ventas Totales</p>
                                    <p className="text-xl font-bold text-green-600">{format(openCR.totalSales)}</p>
                                </div>
                            </div>
                            <Separator />
                            {/* Method breakdown */}
                            <div className="space-y-2 text-sm">
                                {[
                                    { label: 'Efectivo',  icon: Banknote,    val: openCR.totalCash     ?? 0, color: 'text-green-600' },
                                    { label: 'SINPE',     icon: Smartphone,  val: openCR.totalTransfer ?? 0, color: 'text-blue-600'  },
                                    { label: 'Tarjeta',   icon: CreditCard,  val: openCR.totalCard     ?? 0, color: 'text-purple-600'},
                                ].map(({ label, icon: Icon, val, color }) => (
                                    <div key={label} className="flex items-center justify-between">
                                        <span className="flex items-center gap-2 text-muted-foreground">
                                            <Icon className={`h-4 w-4 ${color}`} />{label}
                                        </span>
                                        <span className="font-medium">{format(val)}</span>
                                    </div>
                                ))}
                            </div>
                            <Separator />
                            <div className="p-3 bg-muted rounded-lg text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Saldo esperado en caja</span>
                                    <span className="font-bold">{format(expectedBalance)}</span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Abierta: {new Date(openCR.openedAt).toLocaleString('es-CR')}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Quick actions */}
                    <Card className="border-0 shadow-lg">
                        <CardHeader>
                            <CardTitle>Movimientos de Caja</CardTitle>
                            <CardDescription>Ingresos y retiros manuales</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <Button variant="outline" className="h-20 flex-col gap-1" onClick={() => setShowMovement('income')}>
                                    <TrendingUp className="h-6 w-6 text-green-500" />
                                    <span className="text-sm">Ingreso</span>
                                </Button>
                                <Button variant="outline" className="h-20 flex-col gap-1" onClick={() => setShowMovement('expense')}>
                                    <TrendingDown className="h-6 w-6 text-red-500" />
                                    <span className="text-sm">Retiro</span>
                                </Button>
                            </div>
                            <div className="p-4 bg-muted rounded-lg">
                                <p className="text-sm text-muted-foreground mb-3">
                                    Al cerrar la caja deberás contar el efectivo y registrar el monto final para obtener el reporte de cuadre.
                                </p>
                                <Button className="w-full" variant="destructive" onClick={() => setShowClose(true)}>
                                    Cerrar Caja
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            ) : (
                <Card className="border-0 shadow-lg">
                    <CardContent className="flex flex-col items-center justify-center py-14 gap-4">
                        <div className="h-16 w-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                            <AlertTriangle className="h-8 w-8 text-amber-500" />
                        </div>
                        <div className="text-center">
                            <h2 className="text-xl font-semibold">No hay caja abierta</h2>
                            <p className="text-muted-foreground text-sm mt-1">Abre la caja para comenzar a registrar ventas</p>
                        </div>
                        <Button className="bg-gradient-to-r from-green-500 to-emerald-600" onClick={() => setShowOpen(true)}>
                            <Wallet className="h-4 w-4 mr-2" /> Abrir Caja
                        </Button>
                    </CardContent>
                </Card>
            )}

            {/* Last closed */}
            {lastClosed && (
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-base flex items-center gap-2">
                                <CheckCircle className="h-4 w-4 text-muted-foreground" />
                                Último Cierre
                            </CardTitle>
                            <Button size="sm" variant="outline" onClick={() => { setShowReport(true) }}>
                                <Printer className="h-3.5 w-3.5 mr-1.5" /> Ver reporte
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-between text-sm">
                            <div>
                                <p className="text-muted-foreground text-xs">
                                    {new Date(lastClosed.closedAt!).toLocaleString('es-CR')}
                                </p>
                                <p className="font-medium mt-0.5">Ventas: {format(lastClosed.totalSales)}</p>
                            </div>
                            <Badge variant={(lastClosed.difference ?? 0) === 0 ? 'secondary' : (lastClosed.difference ?? 0) > 0 ? 'default' : 'destructive'}>
                                Dif: {(lastClosed.difference ?? 0) >= 0 ? '+' : ''}{format(lastClosed.difference ?? 0)}
                            </Badge>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* ── DIALOGS ─────────────────────────────────────────────── */}

            {/* Open cash */}
            <Dialog open={showOpen} onOpenChange={setShowOpen}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Abrir Caja</DialogTitle>
                        <DialogDescription>Ingresa el efectivo con que arranca la caja</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3">
                        <Label>Saldo inicial en efectivo</Label>
                        <Input type="number" value={openingBalance} onChange={e => setOpeningBalance(e.target.value)} placeholder="0" autoFocus />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowOpen(false)}>Cancelar</Button>
                        <Button onClick={handleOpen} disabled={isProcessing} className="bg-gradient-to-r from-green-500 to-emerald-600">
                            {isProcessing ? 'Abriendo...' : 'Abrir Caja'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Close cash */}
            <Dialog open={showClose} onOpenChange={setShowClose}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Cerrar Caja</DialogTitle>
                        <DialogDescription>Cuenta el efectivo físico e ingresa el total</DialogDescription>
                    </DialogHeader>
                    {openCR && (
                        <div className="space-y-4">
                            <div className="p-3 bg-muted rounded-lg space-y-1.5 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Saldo inicial</span>
                                    <span>{format(openCR.openingBalance)}</span>
                                </div>
                                <div className="flex justify-between text-green-600">
                                    <span>+ Efectivo ventas</span>
                                    <span>{format(openCR.totalCash)}</span>
                                </div>
                                <Separator />
                                <div className="flex justify-between font-bold">
                                    <span>Saldo esperado</span>
                                    <span>{format(expectedBalance)}</span>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label>Efectivo contado en caja</Label>
                                <Input type="number" value={closingBalance} onChange={e => setClosingBalance(e.target.value)} placeholder="0" autoFocus />
                            </div>
                            {closingBalance && (
                                <div className={`p-3 rounded-lg text-sm font-medium text-center ${diff >= 0 ? 'bg-green-50 dark:bg-green-900/20 text-green-700' : 'bg-red-50 dark:bg-red-900/20 text-red-700'}`}>
                                    Diferencia: {diff >= 0 ? '+' : ''}{format(diff)}
                                    {diff === 0 && ' ✓ Caja cuadrada'}
                                    {diff > 0  && ' — Sobrante'}
                                    {diff < 0  && ' — Faltante'}
                                </div>
                            )}
                        </div>
                    )}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowClose(false)}>Cancelar</Button>
                        <Button variant="destructive" onClick={handleClose} disabled={isProcessing || !closingBalance}>
                            {isProcessing ? 'Cerrando...' : 'Cerrar Caja'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Movement (income/expense) */}
            <Dialog open={!!showMovement} onOpenChange={() => setShowMovement(null)}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>{showMovement === 'income' ? 'Ingreso a Caja' : 'Retiro de Caja'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <Label>Monto</Label>
                            <Input type="number" value={movementAmount} onChange={e => setMovementAmount(e.target.value)} placeholder="0" autoFocus />
                        </div>
                        <div className="space-y-1">
                            <Label>Motivo</Label>
                            <Input value={movementReason} onChange={e => setMovementReason(e.target.value)} placeholder="Ej: Cambio, compra de insumos..." />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowMovement(null)}>Cancelar</Button>
                        <Button onClick={handleMovement} disabled={isProcessing || !movementAmount}>
                            Registrar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Closing report */}
            <Dialog open={showReport} onOpenChange={setShowReport}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <div className="flex items-center justify-between">
                            <DialogTitle>Reporte de Cierre</DialogTitle>
                            <Button size="sm" variant="outline" onClick={() => lastClosed && printReport(lastClosed)}>
                                <Printer className="h-3.5 w-3.5 mr-1.5" /> Imprimir
                            </Button>
                        </div>
                    </DialogHeader>
                    {lastClosed && <CRCard cr={lastClosed} closed />}
                    <DialogFooter>
                        <Button onClick={() => setShowReport(false)}>Cerrar</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
