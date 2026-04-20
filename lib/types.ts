export type UserRole = 'admin' | 'capturista' | 'lectura'
export type FolioEstado = 'activo' | 'suspendido' | 'cancelado'
export type PagoEstado = 'pagado' | 'pendiente' | 'vencido'
export type MetodoPago = 'efectivo' | 'transferencia' | 'tarjeta'

export interface Profile {
  id: string
  nombre: string
  apellidos: string | null
  telefono: string | null
  rol: UserRole
  activo: boolean
  created_at: string
  updated_at: string
}

export interface Seccion {
  id: string
  nombre: string
  descripcion: string | null
  created_at: string
  updated_at: string
}

export interface Folio {
  id: string
  numero_folio: string | null
  titular: string
  direccion: string | null
  seccion_id: string | null
  telefono: string | null
  email: string | null
  estado: FolioEstado
  fecha_alta: string
  notas: string | null
  created_at: string
  updated_at: string
  // Joined
  seccion?: Seccion
}

export interface Pago {
  id: string
  folio_id: string
  monto: number
  fecha_pago: string | null
  fecha_vencimiento: string
  concepto: string
  estado: PagoEstado
  metodo_pago: MetodoPago | null
  referencia: string | null
  recibido_por: string | null
  notas: string | null
  created_at: string
  updated_at: string
  // Joined
  folio?: Folio
  recibidor?: Profile
}

export interface DashboardStats {
  totalFolios: number
  foliosActivos: number
  totalRecaudado: number
  pagosPendientes: number
  pagosVencidos: number
  totalMorosos: number
}
