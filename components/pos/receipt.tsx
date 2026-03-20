'use client'

import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Printer, X } from 'lucide-react'
import { useCurrency } from '@/hooks/use-currency'

export interface ReceiptData {
    receiptNumber: string
    date: Date
    cashierName: string
    companyName: string
    items: {
        name: string
        quantity: number
        unit: string
        unitPrice: number
        discount: number
        total: number
        notes?: string
    }[]
    subtotal: number
    taxBreakdown: { rate: number; base: number; tax: number }[]
    totalTax: number
    discountAmount: number
    total: number
    payments: {
        method: string
        amount: number
        tendered?: number
        change?: number
        reference?: string
    }[]
    customerName?: string
}

interface ReceiptProps {
    open: boolean
    onClose: () => void
    data: ReceiptData
}

const METHOD_LABELS: Record<string, string> = {
    cash:     'Efectivo',
    card:     'Tarjeta',
    transfer: 'SINPE Móvil',
}

export function Receipt({ open, onClose, data }: ReceiptProps) {
    const { format } = useCurrency()
    const printRef = useRef<HTMLDivElement>(null)

    const handlePrint = () => {
        const content = printRef.current
        if (!content) return

        const win = window.open('', '_blank', 'width=400,height=700')
        if (!win) return

        win.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <title>Tiquete ${data.receiptNumber}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { font-family: 'Courier New', monospace; font-size: 12px; width: 280px; padding: 8px; }
                    .center { text-align: center; }
                    .bold { font-weight: bold; }
                    .large { font-size: 16px; }
                    .small { font-size: 10px; }
                    .row { display: flex; justify-content: space-between; }
                    .separator { border-top: 1px dashed #000; margin: 6px 0; }
                    .total-row { font-size: 14px; font-weight: bold; }
                    .note { font-style: italic; color: #555; margin-left: 8px; }
                    @media print { body { width: 100%; } }
                </style>
            </head>
            <body>
                ${content.innerHTML}
                <script>window.onload = function() { window.print(); window.close(); }<\/script>
            </body>
            </html>
        `)
        win.document.close()
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-sm p-0 overflow-hidden">
                <DialogTitle className="sr-only">Tiquete de venta</DialogTitle>
                {/* Toolbar */}
                <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/40">
                    <span className="text-sm font-medium">Tiquete #{data.receiptNumber}</span>
                    <div className="flex gap-2">
                        <Button size="sm" onClick={handlePrint} className="gap-1.5">
                            <Printer className="h-3.5 w-3.5" />
                            Imprimir
                        </Button>
                        <Button size="sm" variant="ghost" onClick={onClose}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                {/* Receipt preview */}
                <div className="overflow-y-auto max-h-[70vh] p-4">
                    <div
                        ref={printRef}
                        className="font-mono text-xs leading-relaxed"
                        style={{ fontFamily: "'Courier New', monospace" }}
                    >
                        {/* Header */}
                        <div className="text-center mb-3">
                            <p className="font-bold text-base">{data.companyName}</p>
                            <p className="text-muted-foreground text-[10px]">Régimen Simplificado</p>
                            <p className="text-[10px]">{new Date(data.date).toLocaleString('es-CR', {
                                day: '2-digit', month: '2-digit', year: 'numeric',
                                hour: '2-digit', minute: '2-digit'
                            })}</p>
                            <p className="text-[10px]">Tiquete: <span className="font-bold">{data.receiptNumber}</span></p>
                            <p className="text-[10px]">Cajero: {data.cashierName}</p>
                            {data.customerName && <p className="text-[10px]">Cliente: {data.customerName}</p>}
                        </div>

                        <Separator className="my-2 border-dashed" />

                        {/* Items */}
                        <div className="space-y-1">
                            {data.items.map((item, i) => (
                                <div key={i}>
                                    <div className="flex justify-between">
                                        <span className="flex-1 truncate pr-2">{item.name}</span>
                                        <span className="font-bold shrink-0">{format(item.total)}</span>
                                    </div>
                                    <div className="text-muted-foreground text-[10px] pl-2">
                                        {item.quantity} {item.unit === 'kg' ? 'kg' : item.unit === 'lb' ? 'lb' : 'x'} {format(item.unitPrice)}
                                        {item.discount > 0 && ` · desc. ${format(item.discount)}`}
                                    </div>
                                    {item.notes && (
                                        <div className="text-[10px] italic text-muted-foreground pl-2">
                                            → {item.notes}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        <Separator className="my-2 border-dashed" />

                        {/* Totals */}
                        <div className="space-y-0.5">
                            <div className="flex justify-between text-[11px]">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span>{format(data.subtotal)}</span>
                            </div>
                            {data.taxBreakdown.filter(g => g.rate > 0).map(g => (
                                <div key={g.rate} className="flex justify-between text-[10px] text-muted-foreground">
                                    <span>IVA {g.rate}%</span>
                                    <span>{format(g.tax)}</span>
                                </div>
                            ))}
                            {data.discountAmount > 0 && (
                                <div className="flex justify-between text-[11px] text-green-600">
                                    <span>Descuento</span>
                                    <span>-{format(data.discountAmount)}</span>
                                </div>
                            )}
                        </div>

                        <Separator className="my-2" />

                        <div className="flex justify-between font-bold text-sm">
                            <span>TOTAL</span>
                            <span>{format(data.total)}</span>
                        </div>

                        <Separator className="my-2 border-dashed" />

                        {/* Payments */}
                        <div className="space-y-1">
                            {data.payments.map((p, i) => (
                                <div key={i}>
                                    <div className="flex justify-between text-[11px]">
                                        <span>{METHOD_LABELS[p.method] ?? p.method}</span>
                                        <span>{format(p.amount)}</span>
                                    </div>
                                    {p.method === 'cash' && p.tendered && p.tendered > 0 && (
                                        <>
                                            <div className="flex justify-between text-[10px] text-muted-foreground pl-2">
                                                <span>Recibido</span>
                                                <span>{format(p.tendered)}</span>
                                            </div>
                                            <div className="flex justify-between text-[10px] font-medium pl-2">
                                                <span>Vuelto</span>
                                                <span>{format(p.change ?? 0)}</span>
                                            </div>
                                        </>
                                    )}
                                    {p.method === 'transfer' && p.reference && (
                                        <div className="text-[10px] text-muted-foreground pl-2">
                                            Conf. SINPE: <span className="font-bold">{p.reference}</span>
                                        </div>
                                    )}
                                    {p.method === 'card' && p.reference && (
                                        <div className="text-[10px] text-muted-foreground pl-2">
                                            Ref: {p.reference}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        <Separator className="my-2 border-dashed" />

                        {/* Footer */}
                        <div className="text-center text-[10px] text-muted-foreground space-y-0.5">
                            <p>¡Gracias por su compra!</p>
                            <p>Conserve este tiquete como comprobante</p>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
