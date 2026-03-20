import { NextRequest, NextResponse } from 'next/server'

// Rutas públicas — no requieren autenticación
const PUBLIC_API_ROUTES = [
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/logout',
    '/api/setup',
    '/api/seed',
]

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl

    // Solo interceptar rutas /api/
    if (!pathname.startsWith('/api/')) {
        return NextResponse.next()
    }

    // Bloquear debug en producción
    if (pathname.startsWith('/api/debug') && process.env.NODE_ENV === 'production') {
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    // Permitir rutas públicas
    if (PUBLIC_API_ROUTES.some(route => pathname.startsWith(route))) {
        return NextResponse.next()
    }

    // Extraer token
    const token = extractToken(request)

    if (!token) {
        return NextResponse.json(
            { success: false, error: 'No autorizado — token requerido' },
            { status: 401 }
        )
    }

    // Verificar JWT con Web Crypto API (nativo en Edge Runtime, sin dependencias)
    const valid = await verifyJWT(token)

    if (!valid) {
        return NextResponse.json(
            { success: false, error: 'Token inválido o expirado' },
            { status: 401 }
        )
    }

    return NextResponse.next()
}

function extractToken(request: NextRequest): string | null {
    const authHeader = request.headers.get('authorization')
    if (authHeader?.startsWith('Bearer ')) return authHeader.slice(7)
    return request.cookies.get('auth-token')?.value ?? null
}

async function verifyJWT(token: string): Promise<boolean> {
    try {
        const parts = token.split('.')
        if (parts.length !== 3) return false

        const secret = process.env.JWT_SECRET || 'verdurapos-secret-key-2024'

        // Importar clave HMAC con Web Crypto API
        const key = await crypto.subtle.importKey(
            'raw',
            new TextEncoder().encode(secret),
            { name: 'HMAC', hash: 'SHA-256' },
            false,
            ['verify']
        )

        // Verificar firma
        const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
        const sig  = base64UrlDecode(parts[2])
        const valid = await crypto.subtle.verify('HMAC', key, sig, data)
        if (!valid) return false

        // Verificar expiración
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
        if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return false

        return true
    } catch {
        return false
    }
}

function base64UrlDecode(str: string): Uint8Array {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/').padEnd(str.length + (4 - str.length % 4) % 4, '=')
    return Uint8Array.from(atob(b64), c => c.charCodeAt(0))
}

export const config = {
    matcher: '/api/:path*',
}
