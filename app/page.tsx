'use client'

import { useAuthStore } from '@/stores/auth-store'
import { AppShell } from '@/components/layout/app-shell'
import { AuthPage } from '@/components/layout/auth-page'
import { useState, useEffect } from 'react'
import { DashboardPage } from '@/components/dashboard/dashboard-page'

export default function HomePage() {
  const { isAuthenticated, user, isLoading, setLoading } = useAuthStore()
  const [currentView, setCurrentView] = useState('dashboard')
  const [hydrated, setHydrated] = useState(false)

  // Wait for Zustand persist to hydrate from localStorage
  useEffect(() => {
    // Use a small timeout to ensure hydration completes
    const timer = setTimeout(() => {
      setLoading(false)
      setHydrated(true)
    }, 100)

    return () => clearTimeout(timer)
  }, [setLoading])

  // Show loading state while hydrating
  if (isLoading || !hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 animate-pulse" />
          <p className="text-muted-foreground">Cargando VerduPOS...</p>
        </div>
      </div>
    )
  }

  // If not authenticated, show auth page
  if (!isAuthenticated || !user) {
    return <AuthPage />
  }

  return (
    <AppShell>
      <MainContent view={currentView} onViewChange={setCurrentView} />
    </AppShell>
  )
}

interface MainContentProps {
  view: string
  onViewChange: (view: string) => void
}

function MainContent({ view }: MainContentProps) {
  // For now, we only show dashboard on home page
  // The POS and other views will be in separate routes
  return <DashboardPage />
}
