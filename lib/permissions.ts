// ==========================================
// PERMISOS POR ROL — VerduPOS
// ==========================================
// Jerarquía: owner > admin > manager > staff > cashier

export type Role = 'owner' | 'admin' | 'manager' | 'staff' | 'cashier'

const HIERARCHY: Role[] = ['owner', 'admin', 'manager', 'staff', 'cashier']

/** Devuelve true si el rol del usuario es igual o superior al requerido */
export function canAccess(userRole: string, minRole: Role): boolean {
    const userLevel = HIERARCHY.indexOf(userRole as Role)
    const minLevel  = HIERARCHY.indexOf(minRole)
    if (userLevel === -1 || minLevel === -1) return false
    return userLevel <= minLevel
}

// ── Qué puede hacer cada rol ───────────────────────────────────────────────

export const ROLE_PERMISSIONS = {
    // POS — todos los roles con acceso al sistema
    pos:           (r: string) => canAccess(r, 'cashier'),

    // Productos — ver: staff+; crear/editar/borrar: manager+
    viewProducts:  (r: string) => canAccess(r, 'staff'),
    editProducts:  (r: string) => canAccess(r, 'manager'),

    // Inventario — ver: staff+; ajustar: manager+
    viewInventory: (r: string) => canAccess(r, 'staff'),
    editInventory: (r: string) => canAccess(r, 'manager'),

    // Clientes — ver y crear: staff+
    viewCustomers: (r: string) => canAccess(r, 'staff'),

    // Proveedores — manager+
    viewSuppliers: (r: string) => canAccess(r, 'manager'),

    // Caja — abrir/cerrar: staff+; ver historial: manager+
    manageCash:    (r: string) => canAccess(r, 'staff'),

    // Reportes y exportar — manager+
    viewReports:   (r: string) => canAccess(r, 'manager'),
    exportData:    (r: string) => canAccess(r, 'manager'),

    // Usuarios y configuración — admin+
    manageUsers:   (r: string) => canAccess(r, 'admin'),
    viewSettings:  (r: string) => canAccess(r, 'admin'),
} as const

// ── Menú del sidebar por rol ──────────────────────────────────────────────

export interface MenuItem {
    href: string
    label: string
    minRole: Role
}

export const MENU_ITEMS: MenuItem[] = [
    { href: '/',          label: 'Dashboard',       minRole: 'manager'  },
    { href: '/pos',       label: 'Punto de Venta',  minRole: 'cashier'  },
    { href: '/products',  label: 'Productos',        minRole: 'staff'    },
    { href: '/inventory', label: 'Inventario',       minRole: 'staff'    },
    { href: '/customers', label: 'Clientes',         minRole: 'staff'    },
    { href: '/suppliers', label: 'Proveedores',      minRole: 'manager'  },
    { href: '/cash',      label: 'Caja',             minRole: 'staff'    },
    { href: '/reports',   label: 'Reportes',         minRole: 'manager'  },
    { href: '/settings',  label: 'Configuración',    minRole: 'admin'    },
]

export const ROLE_LABELS: Record<Role, string> = {
    owner:   'Propietario',
    admin:   'Administrador',
    manager: 'Gerente',
    staff:   'Empleado',
    cashier: 'Cajero',
}

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
    owner:   'Acceso total. No se puede desactivar.',
    admin:   'Gestiona usuarios, configuración y reportes.',
    manager: 'Productos, inventario, proveedores y reportes.',
    staff:   'Ventas, clientes, inventario y caja.',
    cashier: 'Solo punto de venta y caja.',
}
