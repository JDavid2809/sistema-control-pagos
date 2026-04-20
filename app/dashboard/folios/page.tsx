import { createClient } from '@/lib/supabase/server'
import { FoliosTable } from '@/components/dashboard/folios/folios-table'
import { FolioForm } from '@/components/dashboard/folios/folio-form'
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

export default async function FoliosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [foliosResult, seccionesResult, profileResult] = await Promise.all([
    supabase
      .from('folios')
      .select('*, seccion:secciones(*)')
      .order('numero_folio', { ascending: true }),
    supabase.from('secciones').select('*').order('nombre'),
    supabase.from('profiles').select('rol').eq('id', user?.id).single(),
  ])

  const folios = foliosResult.data || []
  const secciones = seccionesResult.data || []
  const canWrite = profileResult.data?.rol === 'admin' || profileResult.data?.rol === 'capturista'

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Usuarios / Folios</h1>
          <p className="text-muted-foreground">
            Administra los usuarios y sus folios de agua en el sistema
          </p>
        </div>
        {canWrite && (
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Nuevo Folio
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Nuevo Folio</DialogTitle>
                <DialogDescription>
                  Registra una nueva toma de agua en el sistema
                </DialogDescription>
              </DialogHeader>
              <FolioForm secciones={secciones} />
            </DialogContent>
          </Dialog>
        )}
      </div>

      <FoliosTable folios={folios} secciones={secciones} canWrite={canWrite} />
    </div>
  )
}
