import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined
}

const databaseUrl = process.env.DATABASE_URL || 'file:./db/custom.db'

export const db =
    globalForPrisma.prisma ??
    new PrismaClient({
        datasourceUrl: databaseUrl,
        log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db