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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { PagoEstado, MetodoPago } from '@/lib/types'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface PagoFormDialogProps {
  folios: { id: string; numero_folio: string; titular: string }[]
}

export function PagoFormDialog({ folios }: PagoFormDialogProps) {
  const [open, setOpen] = useState(false)
  const [folioId, setFolioId] = useState('')
  const [monto, setMonto] = useState('')
  const [concepto, setConcepto] = useState('')
  const [fechaVencimiento, setFechaVencimiento] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [fechaPago, setFechaPago] = useState('')
  const [estado, setEstado] = useState<PagoEstado>('pendiente')
  const [metodoPago, setMetodoPago] = useState<MetodoPago | ''>('')
  const [referencia, setReferencia] = useState('')
  const [notas, setNotas] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const resetForm = () => {
    setFolioId('')
    setMonto('')
    setConcepto('')
    setFechaVencimiento(new Date().toISOString().split('T')[0])
    setFechaPago('')
    setEstado('pendiente')
    setMetodoPago('')
    setReferencia('')
    setNotas('')
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    // Obtener usuario actual para registrar quién capturó el pago
    const { data: { user } } = await supabase.auth.getUser()

    try {
      const { error } = await supabase.from('pagos').insert({
        folio_id: folioId,
        monto: parseFloat(monto),
        concepto,
        fecha_vencimiento: fechaVencimiento,
        fecha_pago: fechaPago || null,
        estado,
        metodo_pago: metodoPago || null,
        referencia: referencia || null,
        notas: notas || null,
        recibido_por: estado === 'pagado' ? (user?.id ?? null) : null,
      })

      if (error) throw error

      router.refresh()
      resetForm()
      setOpen(false)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Pago
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nuevo Pago</DialogTitle>
          <DialogDescription>
            Registra un nuevo pago en el sistema
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid gap-2">
            <Label htmlFor="folio">Folio</Label>
            <Select value={folioId} onValueChange={setFolioId} required>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona un folio" />
              </SelectTrigger>
              <SelectContent>
                {folios.map((folio) => (
                  <SelectItem key={folio.id} value={folio.id}>
                    {folio.numero_folio} - {folio.titular}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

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
          <Button type="submit" disabled={isLoading || !folioId}>
            {isLoading ? 'Guardando...' : 'Registrar Pago'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
