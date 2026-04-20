'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, AlertCircle, Zap } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface GenerarCargosFormProps {
  foliosActivos: { id: string; numero_folio: string; titular: string }[]
}

export function GenerarCargosForm({ foliosActivos }: GenerarCargosFormProps) {
  // Fecha de vencimiento default: último día del mes actual
  const today = new Date()
  const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)
  const defaultVencimiento = lastDayOfMonth.toISOString().split('T')[0]

  // Concepto default con el mes actual
  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ]
  const defaultConcepto = `Pago mensual ${meses[today.getMonth()]} ${today.getFullYear()}`

  const [monto, setMonto] = useState('')
  const [concepto, setConcepto] = useState(defaultConcepto)
  const [fechaVencimiento, setFechaVencimiento] = useState(defaultVencimiento)
  const [notas, setNotas] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultado, setResultado] = useState<{ generados: number; total: number } | null>(null)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!monto || parseFloat(monto) <= 0) {
      setError('El monto debe ser mayor a 0')
      return
    }

    const confirmMsg = `¿Generar ${foliosActivos.length} cargos de $${monto} con concepto "${concepto}"?\n\nEsta acción creará un pago pendiente para cada folio activo.`
    if (!window.confirm(confirmMsg)) return

    setIsLoading(true)
    setError(null)
    setResultado(null)

    try {
      const supabase = createClient()

      const pagosData = foliosActivos.map((folio) => ({
        folio_id: folio.id,
        monto: parseFloat(monto),
        concepto,
        fecha_vencimiento: fechaVencimiento,
        estado: 'pendiente' as const,
        notas: notas || null,
      }))

      // Insertar en lotes de 100 para evitar límites de la API
      const BATCH_SIZE = 100
      let totalInsertados = 0

      for (let i = 0; i < pagosData.length; i += BATCH_SIZE) {
        const lote = pagosData.slice(i, i + BATCH_SIZE)
        const { data, error } = await supabase
          .from('pagos')
          .insert(lote)
          .select('id')

        if (error) throw error
        totalInsertados += data?.length || 0
      }

      setResultado({ generados: totalInsertados, total: foliosActivos.length })
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al generar cargos')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            Configurar Cargo Masivo
          </CardTitle>
          <CardDescription>
            Genera un cargo de agua para todos los {foliosActivos.length} folios activos de un solo click.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="monto">Monto por Folio (MXN)</Label>
                <Input
                  id="monto"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={monto}
                  onChange={(e) => setMonto(e.target.value)}
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="fecha_vencimiento">Fecha de Vencimiento</Label>
                <Input
                  id="fecha_vencimiento"
                  type="date"
                  value={fechaVencimiento}
                  onChange={(e) => setFechaVencimiento(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="concepto">Concepto</Label>
              <Input
                id="concepto"
                value={concepto}
                onChange={(e) => setConcepto(e.target.value)}
                placeholder="Ej: Pago mensual Enero 2025"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="notas">Notas (opcional)</Label>
              <Textarea
                id="notas"
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Observaciones adicionales..."
                rows={2}
              />
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {resultado && (
              <Alert>
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertTitle>¡Cargos generados!</AlertTitle>
                <AlertDescription>
                  Se generaron <strong>{resultado.generados}</strong> de{' '}
                  <strong>{resultado.total}</strong> cargos exitosamente.
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              disabled={isLoading || foliosActivos.length === 0}
              className="w-full"
            >
              {isLoading
                ? 'Generando cargos...'
                : `Generar ${foliosActivos.length} cargos`}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Resumen</CardTitle>
          <CardDescription>
            Folios activos que recibirán el cargo
          </CardDescription>
        </CardHeader>
        <CardContent>
          {foliosActivos.length === 0 ? (
            <div className="flex h-[200px] items-center justify-center rounded-lg border border-dashed">
              <p className="text-sm text-muted-foreground">
                No hay folios activos en el sistema
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                <span className="text-sm font-medium">Total de folios activos</span>
                <Badge>{foliosActivos.length}</Badge>
              </div>
              {monto && parseFloat(monto) > 0 && (
                <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                  <span className="text-sm font-medium">Total a facturar</span>
                  <span className="font-bold">
                    {new Intl.NumberFormat('es-MX', {
                      style: 'currency',
                      currency: 'MXN',
                    }).format(parseFloat(monto) * foliosActivos.length)}
                  </span>
                </div>
              )}
              <div className="max-h-[280px] overflow-y-auto rounded-lg border divide-y text-sm">
                {foliosActivos.slice(0, 10).map((folio) => (
                  <div key={folio.id} className="flex items-center justify-between px-3 py-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      {folio.numero_folio}
                    </span>
                    <span className="truncate max-w-[180px]">{folio.titular}</span>
                  </div>
                ))}
                {foliosActivos.length > 10 && (
                  <div className="px-3 py-2 text-center text-muted-foreground">
                    ... y {foliosActivos.length - 10} más
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
