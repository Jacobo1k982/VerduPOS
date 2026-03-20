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

/**
 * Safely parses a fetch Response as JSON.
 * If the response is not ok (4xx / 5xx) or the body is not valid JSON
 * (e.g. Next.js returned an HTML error page), throws a descriptive Error
 * instead of the cryptic "SyntaxError: Unexpected token '<'".
 */
export async function safeJson<T = unknown>(res: Response): Promise<T> {
    const contentType = res.headers.get('content-type') ?? ''

    if (!contentType.includes('application/json')) {
        throw new Error(
            `La API respondió con ${res.status} ${res.statusText} ` +
            `pero el contenido no es JSON (${contentType}). ` +
            `URL: ${res.url}`
        )
    }

    const data = await res.json() as T

    if (!res.ok) {
        const msg =
            (data as Record<string, unknown>)?.error as string ||
            (data as Record<string, unknown>)?.message as string ||
            `Error ${res.status}: ${res.statusText}`
        throw new Error(msg)
    }

    return data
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
