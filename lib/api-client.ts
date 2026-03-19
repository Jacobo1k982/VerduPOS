import { useAuthStore } from '@/stores/auth-store'

// Helper to make authenticated API requests
export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
    const token = useAuthStore.getState().token

    const headers: HeadersInit = {
        ...options.headers,
    }

    // Add Content-Type for JSON requests
    if (options.body && typeof options.body === 'string') {
        headers['Content-Type'] = 'application/json'
    }

    // Add Authorization header if we have a token
    if (token) {
        headers['Authorization'] = `Bearer ${token}`
    }

    return fetch(url, {
        ...options,
        headers,
    })
}

// Convenience methods
export const api = {
    get: (url: string) => authFetch(url),

    post: (url: string, data?: unknown) => authFetch(url, {
        method: 'POST',
        body: data ? JSON.stringify(data) : undefined,
    }),

    put: (url: string, data?: unknown) => authFetch(url, {
        method: 'PUT',
        body: data ? JSON.stringify(data) : undefined,
    }),

    delete: (url: string) => authFetch(url, {
        method: 'DELETE',
    }),
}
