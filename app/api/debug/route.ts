import { NextResponse } from 'next/server'

// Esta ruta fue deshabilitada por seguridad.
// En producción no debe existir información sensible expuesta.
export async function GET() {
    if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    return NextResponse.json({
        success: true,
        message: 'Debug solo disponible en desarrollo',
        env: process.env.NODE_ENV,
    })
}
