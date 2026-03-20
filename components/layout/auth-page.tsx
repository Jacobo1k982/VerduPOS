'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Store, Loader2, AlertCircle, CheckCircle, Database, RefreshCw } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'

export function AuthPage() {
    const { login } = useAuthStore()
    const [mode, setMode] = useState<'login' | 'register' | 'setup'>('login')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [debugInfo, setDebugInfo] = useState<{
        users: number
        plans: number
        companies: number
    } | null>(null)

    // Login form
    const [loginEmail, setLoginEmail] = useState('')
    const [loginPassword, setLoginPassword] = useState('')

    // Register form
    const [registerData, setRegisterData] = useState({
        companyName: '',
        name: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
    })

    // Check system status on load
    useEffect(() => {
        checkSystemStatus()
    }, [])

    const checkSystemStatus = async () => {
        try {
            const response = await fetch('/api/debug')

            // Check if response is OK and is JSON
            if (!response.ok) {
                // Silent fail during hot reload - just show login form
                return
            }

            const contentType = response.headers.get('content-type')
            if (!contentType || !contentType.includes('application/json')) {
                // Silent fail - just show login form
                return
            }

            const data = await response.json()
            if (data.success) {
                setDebugInfo({
                    users: data.database.users,
                    plans: data.database.plans,
                    companies: data.database.companies,
                })
                // If no users, show setup
                if (data.database.users === 0) {
                    setMode('setup')
                }
            }
        } catch {
            // Silent fail during hot reload - just show login form
        }
    }

    const handleSetup = async () => {
        setLoading(true)
        setError('')
        try {
            const response = await fetch('/api/setup')
            const data = await response.json()

            if (data.success) {
                setLoginEmail(data.loginCredentials.email)
                setLoginPassword(data.loginCredentials.password)
                setMode('login')
                setError('')
                alert(`¡Sistema configurado!\n\nEmail: ${data.loginCredentials.email}\nPassword: ${data.loginCredentials.password}\n\nAhora puedes iniciar sesión.`)
                checkSystemStatus()
            } else {
                setError(data.error || 'Error al configurar')
            }
        } catch (err) {
            setError('Error de conexión')
        } finally {
            setLoading(false)
        }
    }

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            console.log('Attempting login with:', loginEmail)

            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: loginEmail, password: loginPassword })
            })

            console.log('Response status:', response.status)
            console.log('Response headers:', Object.fromEntries(response.headers.entries()))

            // Check if response is JSON
            const contentType = response.headers.get('content-type')
            console.log('Content-Type:', contentType)

            if (!contentType || !contentType.includes('application/json')) {
                setError('Error: El servidor no respondió correctamente. Intenta recargar la página.')
                return
            }

            const data = await response.json()
            console.log('Response data:', data)

            if (data.success && data.user && data.token) {
                // Update auth store with user data and token
                login(data.user, data.token)
                console.log('Login successful, reloading...')
                // Reload to refresh the app state
                window.location.reload()
            } else {
                setError(data.error || 'Credenciales incorrectas')
            }
        } catch (err) {
            console.error('Login error details:', err)
            setError('Error de conexión al servidor. Verifica tu conexión e intenta de nuevo.')
        } finally {
            setLoading(false)
        }
    }

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault()

        if (registerData.password !== registerData.confirmPassword) {
            setError('Las contraseñas no coinciden')
            return
        }

        if (registerData.password.length < 6) {
            setError('La contraseña debe tener al menos 6 caracteres')
            return
        }

        setLoading(true)
        setError('')

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(registerData)
            })

            const data = await response.json()

            if (data.success && data.user && data.token) {
                // Update auth store with user data and token
                login(data.user, data.token)
                window.location.reload()
            } else {
                setError(data.error || 'Error al registrar')
            }
        } catch (err) {
            setError('Error de conexión')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4">
            <div className="w-full max-w-md">
                {/* Logo */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 mb-4">
                        <Store className="h-8 w-8 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold">VerduPOS</h1>
                    <p className="text-muted-foreground mt-1">Sistema POS para Verdulerías</p>
                </div>

                {/* Debug Info */}
                {debugInfo && (
                    <Card className="mb-4 border-blue-200 bg-blue-50 dark:bg-blue-950/20">
                        <CardContent className="p-4">
                            <div className="flex items-center gap-2 mb-2">
                                <Database className="h-4 w-4 text-blue-500" />
                                <span className="font-medium text-sm">Estado del Sistema</span>
                            </div>
                            <div className="flex gap-4 text-sm">
                                <span>Usuarios: {debugInfo.users}</span>
                                <span>Empresas: {debugInfo.companies}</span>
                                <span>Planes: {debugInfo.plans}</span>
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="mt-2"
                                onClick={checkSystemStatus}
                            >
                                <RefreshCw className="h-3 w-3 mr-1" />
                                Actualizar
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {/* Setup Mode */}
                {mode === 'setup' && (
                    <Card className="border-0 shadow-xl border-amber-200">
                        <CardHeader className="text-center">
                            <div className="flex justify-center mb-2">
                                <AlertCircle className="h-10 w-10 text-amber-500" />
                            </div>
                            <CardTitle>Configuración Inicial</CardTitle>
                            <CardDescription>
                                No hay usuarios registrados. Necesitas configurar el sistema.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p className="text-sm text-muted-foreground text-center">
                                Esto creará el usuario administrador con las credenciales por defecto.
                            </p>
                            <Button
                                className="w-full bg-gradient-to-r from-green-500 to-emerald-600"
                                onClick={handleSetup}
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Configurando...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle className="mr-2 h-4 w-4" />
                                        Configurar Sistema
                                    </>
                                )}
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {/* Login Mode */}
                {mode === 'login' && (
                    <Card className="border-0 shadow-xl">
                        <CardHeader className="text-center">
                            <CardTitle>Iniciar Sesión</CardTitle>
                            <CardDescription>Ingresa tus credenciales</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleLogin} className="space-y-4">
                                {error && (
                                    <div className="p-3 text-sm text-red-500 bg-red-50 dark:bg-red-950/50 rounded-lg">
                                        {error}
                                    </div>
                                )}

                                <div className="space-y-2">
                                    <Label>Email</Label>
                                    <Input
                                        type="email"
                                        placeholder="tu@email.com"
                                        value={loginEmail}
                                        onChange={(e) => setLoginEmail(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Contraseña</Label>
                                    <Input
                                        type="password"
                                        placeholder="••••••••"
                                        value={loginPassword}
                                        onChange={(e) => setLoginPassword(e.target.value)}
                                        required
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    className="w-full bg-gradient-to-r from-green-500 to-emerald-600"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Iniciando...
                                        </>
                                    ) : (
                                        'Iniciar Sesión'
                                    )}
                                </Button>

                                <div className="text-center text-sm space-y-2">
                                    <button
                                        type="button"
                                        onClick={() => setMode('register')}
                                        className="text-primary hover:underline block w-full"
                                    >
                                        ¿No tienes cuenta? Registra tu negocio
                                    </button>
                                    {debugInfo && debugInfo.users === 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setMode('setup')}
                                            className="text-amber-600 hover:underline block w-full"
                                        >
                                            Configurar sistema
                                        </button>
                                    )}
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {/* Register Mode */}
                {mode === 'register' && (
                    <Card className="border-0 shadow-xl">
                        <CardHeader className="text-center">
                            <CardTitle>Registrar Negocio</CardTitle>
                            <CardDescription>Tu prueba gratuita de 14 días</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleRegister} className="space-y-4">
                                {error && (
                                    <div className="p-3 text-sm text-red-500 bg-red-50 dark:bg-red-950/50 rounded-lg">
                                        {error}
                                    </div>
                                )}

                                <div className="space-y-2">
                                    <Label>Nombre del Negocio</Label>
                                    <Input
                                        placeholder="Verdulería Don José"
                                        value={registerData.companyName}
                                        onChange={(e) => setRegisterData({ ...registerData, companyName: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Tu Nombre</Label>
                                    <Input
                                        placeholder="José García"
                                        value={registerData.name}
                                        onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Email</Label>
                                        <Input
                                            type="email"
                                            placeholder="tu@email.com"
                                            value={registerData.email}
                                            onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Teléfono</Label>
                                        <Input
                                            placeholder="5512345678"
                                            value={registerData.phone}
                                            onChange={(e) => setRegisterData({ ...registerData, phone: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label>Contraseña (mín. 6 caracteres)</Label>
                                    <Input
                                        type="password"
                                        placeholder="••••••••"
                                        value={registerData.password}
                                        onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Confirmar Contraseña</Label>
                                    <Input
                                        type="password"
                                        placeholder="••••••••"
                                        value={registerData.confirmPassword}
                                        onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                                        required
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    className="w-full bg-gradient-to-r from-green-500 to-emerald-600"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Registrando...
                                        </>
                                    ) : (
                                        'Crear Cuenta'
                                    )}
                                </Button>

                                <button
                                    type="button"
                                    onClick={() => setMode('login')}
                                    className="w-full text-sm text-center text-muted-foreground hover:text-foreground"
                                >
                                    Ya tengo cuenta
                                </button>
                            </form>
                        </CardContent>
                    </Card>
                )}

                <p className="text-center text-xs text-muted-foreground mt-6">
                    VerduPOS v1.0 - Sistema POS para Verdulerías<br />
                    By jacana-dev - {new Date().getFullYear()}
                </p>
            </div>
        </div>
    )
}
