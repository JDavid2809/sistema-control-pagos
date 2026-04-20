'use client'

import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import { AlertTriangle } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

interface Moroso {
  id: string
  monto: number
  fecha_vencimiento: string
  concepto: string
  folio: {
    id: string
    numero_folio: string
    titular: string
    telefono: string | null
  } | null
}

interface MorososListProps {
  morosos: Moroso[]
}

export function MorososList({ morosos }: MorososListProps) {
  if (morosos.length === 0) {
    return (
      <div className="flex h-[300px] flex-col items-center justify-center gap-2 text-muted-foreground">
        <AlertTriangle className="h-8 w-8" />
        <p>No hay morosos registrados</p>
      </div>
    )
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
    }).format(amount)
  }

  return (
    <div className="space-y-4">
      {morosos.map((moroso) => (
        <div
          key={moroso.id}
          className="flex items-center justify-between rounded-lg border p-3"
        >
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="font-medium">
                {moroso.folio?.numero_folio || 'Sin folio'}
              </span>
              <span className="text-sm text-muted-foreground">
                {moroso.folio?.titular || 'Sin titular'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>{moroso.concepto}</span>
              <span>-</span>
              <span className="text-destructive">
                Vencido hace{' '}
                {formatDistanceToNow(new Date(moroso.fecha_vencimiento), {
                  locale: es,
                })}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-semibold text-destructive">
              {formatCurrency(Number(moroso.monto))}
            </span>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/dashboard/folios/${moroso.folio?.id}`}>Ver</Link>
            </Button>
          </div>
        </div>
      ))}
      {morosos.length >= 10 && (
        <div className="text-center">
          <Button variant="link" asChild>
            <Link href="/dashboard/pagos?estado=vencido">Ver todos los morosos</Link>
          </Button>
        </div>
      )}
    </div>
  )
}
