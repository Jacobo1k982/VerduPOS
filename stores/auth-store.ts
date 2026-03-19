import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, Company, Branch } from '@/types'

interface AuthState {
    user: (User & { company?: Company; branchId?: string; branch?: Branch }) | null
    token: string | null
    isAuthenticated: boolean
    isLoading: boolean

    setUser: (user: AuthState['user']) => void
    setToken: (token: string | null) => void
    setLoading: (loading: boolean) => void
    login: (user: AuthState['user'], token: string) => void
    logout: () => void
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: true,

            setUser: (user) => set({
                user,
                isAuthenticated: !!user,
                isLoading: false
            }),

            setToken: (token) => set({ token }),

            setLoading: (loading) => set({ isLoading: loading }),

            login: (user, token) => set({
                user,
                token,
                isAuthenticated: true,
                isLoading: false
            }),

            logout: () => set({
                user: null,
                token: null,
                isAuthenticated: false,
                isLoading: false
            }),
        }),
        {
            name: 'verdupos-auth',
            partialize: (state) => ({
                user: state.user,
                token: state.token,
                isAuthenticated: state.isAuthenticated
            }),
        }
    )
)
