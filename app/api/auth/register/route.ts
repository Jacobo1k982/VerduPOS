import { NextRequest, NextResponse } from 'next/server'
import { registerCompany, setAuthCookie } from '@/lib/auth'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { companyName, email, password, name, phone } = body

        // Validate required fields
        if (!companyName || !email || !password || !name) {
            return NextResponse.json({
                success: false,
                error: 'Todos los campos son requeridos'
            }, { status: 400 })
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(email)) {
            return NextResponse.json({
                success: false,
                error: 'Email inválido'
            }, { status: 400 })
        }

        // Validate password length
        if (password.length < 6) {
            return NextResponse.json({
                success: false,
                error: 'La contraseña debe tener al menos 6 caracteres'
            }, { status: 400 })
        }

        const result = await registerCompany({
            companyName,
            email,
            password,
            name,
            phone
        })

        if (!result.success) {
            return NextResponse.json({
                success: false,
                error: result.error
            }, { status: 400 })
        }

        // Set auth cookie
        if (result.token) {
            await setAuthCookie(result.token)
        }

        return NextResponse.json({
            success: true,
            user: result.user,
            token: result.token
        })
    } catch (error) {
        console.error('Registration error:', error)
        return NextResponse.json({
            success: false,
            error: 'Error al registrar la empresa'
        }, { status: 500 })
    }
}
