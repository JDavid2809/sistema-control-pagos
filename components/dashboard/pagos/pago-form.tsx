'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import type { Pago, PagoEstado, MetodoPago } from '@/lib/types'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface PagoFormProps {
  pago?: Pago
  folioId: string
  onSuccess?: () => void
}

export function PagoForm({ pago, folioId, onSuccess }: PagoFormProps) {
  const [monto, setMonto] = useState(pago?.monto?.toString() || '')
  const [concepto, setConcepto] = useState(pago?.concepto || '')
  const [fechaVencimiento, setFechaVencimiento] = useState(
    pago?.fecha_vencimiento || new Date().toISOString().split('T')[0]
  )
  const [fechaPago, setFechaPago] = useState(pago?.fecha_pago || '')
  const [estado, setEstado] = useState<PagoEstado>(pago?.estado || 'pendiente')
  const [metodoPago, setMetodoPago] = useState<MetodoPago | ''>(pago?.metodo_pago || '')
  const [referencia, setReferencia] = useState(pago?.referencia || '')
  const [notas, setNotas] = useState(pago?.notas || '')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    // Obtener usuario actual para registrar quién capturó el pago
    const { data: { user } } = await supabase.auth.getUser()

    const data = {
      folio_id: folioId,
      monto: parseFloat(monto),
      concepto,
      fecha_vencimiento: fechaVencimiento,
      fecha_pago: fechaPago || null,
      estado,
      metodo_pago: metodoPago || null,
      referencia: referencia || null,
      notas: notas || null,
      // Registrar quién capturó el pago cuando se marca como pagado
      recibido_por: estado === 'pagado' ? (user?.id ?? null) : null,
    }

    try {
      if (pago) {
        const { error } = await supabase
          .from('pagos')
          .update(data)
          .eq('id', pago.id)

        if (error) throw error
      } else {
        const { error } = await supabase.from('pagos').insert(data)

        if (error) throw error
      }

      router.refresh()
      onSuccess?.()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="monto">Monto</Label>
          <Input
            id="monto"
            type="number"
            step="0.01"
            min="0"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="concepto">Concepto</Label>
          <Input
            id="concepto"
            value={concepto}
            onChange={(e) => setConcepto(e.target.value)}
            placeholder="Ej: Pago mensual Enero 2024"
            required
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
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
        <div className="grid gap-2">
          <Label htmlFor="fecha_pago">Fecha de Pago</Label>
          <Input
            id="fecha_pago"
            type="date"
            value={fechaPago}
            onChange={(e) => setFechaPago(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="estado">Estado</Label>
          <Select value={estado} onValueChange={(v) => setEstado(v as PagoEstado)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pendiente">Pendiente</SelectItem>
              <SelectItem value="pagado">Pagado</SelectItem>
              <SelectItem value="vencido">Vencido</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="metodo_pago">Metodo de Pago</Label>
          <Select value={metodoPago} onValueChange={(v) => setMetodoPago(v as MetodoPago)}>
            <SelectTrigger>
              <SelectValue placeholder="Seleccionar metodo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="efectivo">Efectivo</SelectItem>
              <SelectItem value="transferencia">Transferencia</SelectItem>
              <SelectItem value="tarjeta">Tarjeta</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="referencia">Referencia (opcional)</Label>
        <Input
          id="referencia"
          value={referencia}
          onChange={(e) => setReferencia(e.target.value)}
          placeholder="Numero de referencia o recibo"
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

      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={isLoading}>
        {isLoading ? 'Guardando...' : pago ? 'Guardar Cambios' : 'Registrar Pago'}
      </Button>
    </form>
  )
}
