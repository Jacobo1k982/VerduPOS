// ==========================================
// TIPOS DEL SISTEMA POS - VERDULERÍA
// Sistema Multi-Tenant SaaS
// ==========================================

// ==========================================
// PLATAFORMA Y MULTI-TENANT
// ==========================================

export type Plan = {
    id: string
    name: string
    slug: string
    description: string | null
    price: number
    annualPrice: number | null
    currency: string
    maxBranches: number
    maxUsers: number
    maxProducts: number
    maxCustomers: number
    features: string | null
    isActive: boolean
    createdAt: Date
    updatedAt: Date
}

export type Company = {
    id: string
    name: string
    slug: string
    legalName: string | null
    taxId: string | null
    email: string
    phone: string | null
    website: string | null
    logo: string | null
    planId: string | null
    address: string | null
    city: string | null
    state: string | null
    country: string
    postalCode: string | null
    timezone: string
    currency: string
    taxRate: number
    isActive: boolean
    trialEndsAt: Date | null
    createdAt: Date
    updatedAt: Date
}

export type Subscription = {
    id: string
    companyId: string
    planId: string
    status: string
    currentPeriodStart: Date
    currentPeriodEnd: Date
    paymentMethod: string | null
    paymentId: string | null
    canceledAt: Date | null
    cancelAtPeriodEnd: boolean
    createdAt: Date
    updatedAt: Date
}

export type Branch = {
    id: string
    companyId: string
    name: string
    code: string | null
    address: string | null
    city: string | null
    state: string | null
    phone: string | null
    isActive: boolean
    isMain: boolean
    schedule: string | null
    createdAt: Date
    updatedAt: Date
}

// ==========================================
// USUARIOS Y AUTENTICACIÓN
// ==========================================

export type User = {
    id: string
    companyId: string
    email: string
    password: string
    name: string
    avatar: string | null
    phone: string | null
    role: 'owner' | 'admin' | 'manager' | 'staff' | 'cashier'
    isActive: boolean
    emailVerified: Date | null
    lastLoginAt: Date | null
    preferences: string | null
    createdAt: Date
    updatedAt: Date
}

export type UserBranch = {
    id: string
    userId: string
    branchId: string
    role: string
    createdAt: Date
}

export type Session = {
    id: string
    userId: string
    token: string
    userAgent: string | null
    ipAddress: string | null
    expiresAt: Date
    createdAt: Date
}

// ==========================================
// PRODUCTOS Y CATÁLOGO
// ==========================================

export type Category = {
    id: string
    companyId: string
    name: string
    slug: string | null
    description: string | null
    image: string | null
    color: string | null
    icon: string | null
    sortOrder: number
    isActive: boolean
    createdAt: Date
    updatedAt: Date
}

export type Product = {
    id: string
    companyId: string
    categoryId: string | null
    name: string
    description: string | null
    sku: string | null
    barcode: string | null
    image: string | null
    costPrice: number
    salePrice: number
    wholesalePrice: number | null
    unit: 'piece' | 'kg' | 'lb' | 'bunch' | 'pack'
    unitName: string | null
    weightPerUnit: number | null
    trackStock: boolean
    minStock: number
    maxStock: number | null
    isPerishable: boolean
    shelfLife: number | null
    expirationAlertDays: number | null
    isActive: boolean
    taxRate: number       // 0 = exento, 1 = 1%, 2 = 2%, 13 = 13%
    isFeatured: boolean
    createdAt: Date
    updatedAt: Date
    category?: Category
}

// ==========================================
// INVENTARIO
// ==========================================

export type InventoryItem = {
    id: string
    branchId: string
    productId: string
    quantity: number
    reserved: number
    available: number
    avgCost: number
    location: string | null
    batchNumber: string | null
    expiryDate: Date | null
    createdAt: Date
    updatedAt: Date
}

export type InventoryMovement = {
    id: string
    branchId: string
    productId: string
    type: 'purchase' | 'sale' | 'adjustment' | 'transfer_in' | 'transfer_out' | 'loss' | 'return'
    quantity: number
    referenceType: string | null
    referenceId: string | null
    unitCost: number | null
    totalCost: number | null
    reason: string | null
    notes: string | null
    userId: string | null
    createdAt: Date
}

// ==========================================
// PROVEEDORES Y COMPRAS
// ==========================================

export type Supplier = {
    id: string
    companyId: string
    name: string
    contactName: string | null
    email: string | null
    phone: string | null
    address: string | null
    city: string | null
    state: string | null
    taxId: string | null
    paymentTerms: string | null
    notes: string | null
    isActive: boolean
    createdAt: Date
    updatedAt: Date
    totalCompras?: number
    cantidadCompras?: number
}

export type Purchase = {
    id: string
    companyId: string
    branchId: string | null
    supplierId: string | null
    orderNumber: string
    status: 'pending' | 'ordered' | 'received' | 'canceled'
    orderDate: Date
    expectedDate: Date | null
    receivedDate: Date | null
    subtotal: number
    taxAmount: number
    total: number
    notes: string | null
    createdAt: Date
    updatedAt: Date
    supplier?: Supplier
    items?: PurchaseItem[]
}

export type PurchaseItem = {
    id: string
    purchaseId: string
    productId: string
    quantity: number
    unitCost: number
    total: number
    receivedQty: number
    createdAt: Date
    product?: Product
}

// ==========================================
// CLIENTES
// ==========================================

export type Customer = {
    id: string
    companyId: string
    name: string
    email: string | null
    phone: string | null
    address: string | null
    city: string | null
    points: number
    totalSpent: number
    totalOrders: number
    creditLimit: number
    creditUsed: number
    isActive: boolean
    firstPurchase: Date | null
    lastPurchase: Date | null
    createdAt: Date
    updatedAt: Date
}

// ==========================================
// VENTAS Y POS
// ==========================================

export type Sale = {
    id: string
    companyId: string
    branchId: string
    customerId: string | null
    userId: string
    receiptNumber: string | null
    invoiceNumber: string | null
    status: 'pending' | 'completed' | 'canceled' | 'refunded'
    saleDate: Date
    subtotal: number
    discountAmount: number
    discountReason: string | null
    taxAmount: number
    total: number
    notes: string | null
    posTerminal: string | null
    createdAt: Date
    updatedAt: Date
    customer?: Customer
    user?: User
    items?: SaleItem[]
    payments?: Payment[]
}

export type SaleItem = {
    id: string
    saleId: string
    productId: string
    quantity: number
    unitPrice: number
    discountPercent: number
    discountAmount: number
    total: number
    weight: number | null
    weightUnit: string | null
    unitCost: number
    notes: string | null
    createdAt: Date
    product?: Product
}

export type Payment = {
    id: string
    saleId: string
    method: 'cash' | 'card' | 'transfer' | 'credit' | 'mixed'
    amount: number
    reference: string | null
    tendered: number | null
    change: number | null
    dueDate: Date | null
    status: 'completed' | 'pending' | 'partial'
    createdAt: Date
}

// ==========================================
// CAJA
// ==========================================

export type CashRegister = {
    id: string
    branchId: string
    userId: string
    name: string
    terminalId: string | null
    openingBalance: number
    openedAt: Date
    closingBalance: number | null
    expectedBalance: number | null
    difference: number | null
    closedAt: Date | null
    status: 'open' | 'closed'
    totalSales: number
    totalCash: number
    totalCard: number
    totalOther: number
    totalRefunds: number
    notes: string | null
    createdAt: Date
    updatedAt: Date
}

export type CashMovement = {
    id: string
    cashRegisterId: string
    type: 'sale' | 'refund' | 'withdrawal' | 'deposit' | 'adjustment'
    amount: number
    reason: string | null
    reference: string | null
    createdAt: Date
}

// ==========================================
// AUDITORÍA Y LOGS
// ==========================================

export type AuditLog = {
    id: string
    companyId: string
    userId: string | null
    action: string
    entity: string
    entityId: string | null
    oldData: string | null
    newData: string | null
    ipAddress: string | null
    userAgent: string | null
    createdAt: Date
}

// ==========================================
// NOTIFICACIONES
// ==========================================

export type Notification = {
    id: string
    companyId: string
    userId: string | null
    type: string
    title: string
    message: string
    data: string | null
    isRead: boolean
    readAt: Date | null
    createdAt: Date
}

// ==========================================
// CONFIGURACIÓN
// ==========================================

export type Setting = {
    id: string
    companyId: string
    settings: string
    createdAt: Date
    updatedAt: Date
}

// ==========================================
// TIPOS DE FORMULARIO
// ==========================================

export type FormularioProveedor = {
    name: string
    contactName?: string
    email?: string
    phone?: string
    address?: string
    city?: string
    state?: string
    taxId?: string
    paymentTerms?: string
    notes?: string
}

export type FormularioProducto = {
    name: string
    sku?: string
    barcode?: string
    description?: string
    categoryId?: string
    costPrice: number
    salePrice: number
    wholesalePrice?: number
    unit: 'piece' | 'kg' | 'lb' | 'bunch' | 'pack'
    unitName?: string
    minStock: number
    maxStock?: number
    isPerishable?: boolean
    shelfLife?: number
}

export type FormularioVenta = {
    customerId?: string
    items: SaleItem[]
    payments: Payment[]
    discountAmount?: number
    discountReason?: string
    notes?: string
}


// ==========================================
// CARRITO POS
// ==========================================

export type CartItem = {
    product: Product & { stock?: number }
    quantity: number
    unitPrice: number
    weight?: number
    discountPercent: number
    discountAmount: number
    notes?: string
    total: number
}

// ==========================================
// TIPOS DE API
// ==========================================

export type ApiResponse<T> = {
    success: boolean
    data?: T
    error?: string
    message?: string
}

export type PaginatedResponse<T> = {
    success: boolean
    data: T[]
    pagination: {
        page: number
        limit: number
        total: number
        totalPages: number
    }
}

// ==========================================
// REPORTES / DASHBOARD
// ==========================================

export type SalesChartPoint = {
    date: string
    sales: number
    orders: number
}

export type TopProduct = {
    product: Product
    quantity: number
    total: number
}

export type CategorySales = {
    category: string
    total: number
    percentage: number
}

export type DashboardMetrics = {
    todaySales: number
    todayOrders: number
    monthSales: number
    monthOrders: number
    lastMonthSales: number
    topProducts: TopProduct[]
    salesByCategory: CategorySales[]
    lowStockProducts: (Product & { stock: number })[]
    recentSales: Sale[]
    salesChart: SalesChartPoint[]
}
