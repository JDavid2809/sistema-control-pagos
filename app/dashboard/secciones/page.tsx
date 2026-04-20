import { createClient } from '@/lib/supabase/server'
import { SeccionesTable } from '@/components/dashboard/secciones/secciones-table'
import { SeccionForm } from '@/components/dashboard/secciones/seccion-form'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Plus } from 'lucide-react'

export default async function SeccionesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: secciones } = await supabase
    .from('secciones')
    .select('*')
    .order('nombre', { ascending: true })

  const { data: profile } = await supabase
    .from('profiles')
    .select('rol')
    .eq('id', user?.id)
    .single()

  const canWrite = profile?.rol === 'admin' || profile?.rol === 'capturista'

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Secciones / Manzanas</h1>
          <p className="text-muted-foreground">
            Administra las secciones o manzanas de la comunidad
          </p>
        </div>
        {canWrite && (
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Nueva Seccion
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nueva Seccion</DialogTitle>
                <DialogDescription>
                  Crea una nueva seccion o manzana en el sistema
                </DialogDescription>
              </DialogHeader>
              <SeccionForm />
            </DialogContent>
          </Dialog>
        )}
      </div>

      <SeccionesTable secciones={secciones || []} canWrite={canWrite} />
    </div>
  )
}
