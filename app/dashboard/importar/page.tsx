import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ImportForm } from '@/components/dashboard/import-export/import-form'

export default async function ImportarPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('rol')
    .eq('id', user?.id)
    .single()

  // Solo admin y capturista pueden importar
  if (profile?.rol !== 'admin' && profile?.rol !== 'capturista') {
    redirect('/dashboard')
  }

  const { data: secciones } = await supabase
    .from('secciones')
    .select('id, nombre')
    .order('nombre')

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Importar Datos</h1>
        <p className="text-muted-foreground">
          Carga datos masivos desde archivos Excel
        </p>
      </div>

      <ImportForm secciones={secciones || []} />
    </div>
  )
}
