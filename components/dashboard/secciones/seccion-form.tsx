'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { createClient } from '@/lib/supabase/client'
import type { Seccion } from '@/lib/types'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface SeccionFormProps {
  seccion?: Seccion
  onSuccess?: () => void
}

export function SeccionForm({ seccion, onSuccess }: SeccionFormProps) {
  const [nombre, setNombre] = useState(seccion?.nombre || '')
  const [descripcion, setDescripcion] = useState(seccion?.descripcion || '')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      if (seccion) {
        const { error } = await supabase
          .from('secciones')
          .update({ nombre, descripcion: descripcion || null })
          .eq('id', seccion.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('secciones')
          .insert({ nombre, descripcion: descripcion || null })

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
      <div className="grid gap-2">
        <Label htmlFor="nombre">Nombre</Label>
        <Input
          id="nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej: Manzana A"
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="descripcion">Descripcion (opcional)</Label>
        <Textarea
          id="descripcion"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          placeholder="Descripcion de la seccion..."
          rows={3}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={isLoading}>
        {isLoading ? 'Guardando...' : seccion ? 'Guardar Cambios' : 'Crear Seccion'}
      </Button>
    </form>
  )
}
