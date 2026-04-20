import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ExportForm } from '@/components/dashboard/import-export/export-form'

export default async function ExportarPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('rol')
    .eq('id', user?.id)
    .single()

  // Solo admin y capturista pueden exportar
  if (profile?.rol !== 'admin' && profile?.rol !== 'capturista') {
    redirect('/dashboard')
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Exportar Datos</h1>
        <p className="text-muted-foreground">
          Descarga los datos del sistema en formato Excel
        </p>
      </div>

      <ExportForm />
    </div>
  )
}
