'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import type { Pago, MetodoPago } from '@/lib/types'
import { useRouter } from 'next/navigation'

interface MarcarPagadoDialogProps {
  pago: Pago | null
  onClose: () => void
}

export function MarcarPagadoDialog({ pago, onClose }: MarcarPagadoDialogProps) {
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('efectivo')
  const [referencia, setReferencia] = useState('')
  const [fechaPago, setFechaPago] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pago) return

    setIsLoading(true)
    setError(null)

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    try {
      const { error } = await supabase
        .from('pagos')
        .update({
          estado: 'pagado',
          fecha_pago: fechaPago,
          metodo_pago: metodoPago,
          referencia: referencia || null,
          recibido_por: user?.id ?? null,
        })
        .eq('id', pago.id)

      if (error) throw error

      router.refresh()
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al actualizar')
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setMetodoPago('efectivo')
      setReferencia('')
      setFechaPago(new Date().toISOString().split('T')[0])
      setError(null)
      onClose()
    }
  }

  return (
    <Dialog open={!!pago} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar Pago</DialogTitle>
          <DialogDescription>
            Completa los datos del pago para el folio{' '}
            <span className="font-medium font-mono">
              {pago?.concepto}
            </span>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid gap-2">
            <Label htmlFor="fecha_pago">Fecha de Pago</Label>
            <Input
              id="fecha_pago"
              type="date"
              value={fechaPago}
              onChange={(e) => setFechaPago(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="metodo_pago">Método de Pago</Label>
            <Select
              value={metodoPago}
              onValueChange={(v) => setMetodoPago(v as MetodoPago)}
            >
              <SelectTrigger id="metodo_pago">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="efectivo">Efectivo</SelectItem>
                <SelectItem value="transferencia">Transferencia</SelectItem>
                <SelectItem value="tarjeta">Tarjeta</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="referencia">
              Referencia{' '}
              <span className="text-muted-foreground font-normal">
                (opcional)
              </span>
            </Label>
            <Input
              id="referencia"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              placeholder="Número de recibo o referencia"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Guardando...' : 'Confirmar Pago'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
