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
import type { Folio, Seccion, FolioEstado } from '@/lib/types'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface FolioFormProps {
  folio?: Folio
  secciones: Seccion[]
  onSuccess?: () => void
}

export function FolioForm({ folio, secciones, onSuccess }: FolioFormProps) {
  const [numeroFolio, setNumeroFolio] = useState(folio?.numero_folio || '')
  const [titular, setTitular] = useState(folio?.titular || '')
  const [direccion, setDireccion] = useState(folio?.direccion || '')
  const [seccionId, setSeccionId] = useState(folio?.seccion_id || '')
  const [telefono, setTelefono] = useState(folio?.telefono || '')
  const [email, setEmail] = useState(folio?.email || '')
  const [estado, setEstado] = useState<FolioEstado>(folio?.estado || 'activo')
  const [notas, setNotas] = useState(folio?.notas || '')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    const data = {
      numero_folio: numeroFolio,
      titular,
      direccion: direccion || null,
      seccion_id: seccionId || null,
      telefono: telefono || null,
      email: email || null,
      estado,
      notas: notas || null,
    }

    try {
      if (folio) {
        const { error } = await supabase
          .from('folios')
          .update(data)
          .eq('id', folio.id)

        if (error) throw error
      } else {
        const { error } = await supabase.from('folios').insert(data)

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
          <Label htmlFor="numero_folio">Numero de Folio</Label>
          <Input
            id="numero_folio"
            value={numeroFolio}
            onChange={(e) => setNumeroFolio(e.target.value)}
            placeholder="Ej: F-001"
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="titular">Titular</Label>
          <Input
            id="titular"
            value={titular}
            onChange={(e) => setTitular(e.target.value)}
            placeholder="Nombre del titular"
            required
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="seccion">Seccion</Label>
          <Select value={seccionId} onValueChange={setSeccionId}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona una seccion" />
            </SelectTrigger>
            <SelectContent>
              {secciones.map((seccion) => (
                <SelectItem key={seccion.id} value={seccion.id}>
                  {seccion.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="estado">Estado</Label>
          <Select value={estado} onValueChange={(v) => setEstado(v as FolioEstado)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="activo">Activo</SelectItem>
              <SelectItem value="suspendido">Suspendido</SelectItem>
              <SelectItem value="cancelado">Cancelado</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="direccion">Direccion</Label>
        <Input
          id="direccion"
          value={direccion}
          onChange={(e) => setDireccion(e.target.value)}
          placeholder="Direccion del predio"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="telefono">Telefono</Label>
          <Input
            id="telefono"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="Ej: 555-123-4567"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email">Correo Electronico</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="correo@ejemplo.com"
          />
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="notas">Notas (opcional)</Label>
        <Textarea
          id="notas"
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          placeholder="Observaciones adicionales..."
          rows={3}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={isLoading}>
        {isLoading ? 'Guardando...' : folio ? 'Guardar Cambios' : 'Crear Folio'}
      </Button>
    </form>
  )
}
