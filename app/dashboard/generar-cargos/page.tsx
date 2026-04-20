import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { GenerarCargosForm } from '@/components/dashboard/pagos/generar-cargos-form'

export default async function GenerarCargosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('rol')
    .eq('id', user?.id)
    .single()

  // Solo admin y capturista pueden generar cargos
  if (profile?.rol !== 'admin' && profile?.rol !== 'capturista') {
    redirect('/dashboard')
  }

  const { data: foliosActivos } = await supabase
    .from('folios')
    .select('id, numero_folio, titular')
    .eq('estado', 'activo')
    .order('numero_folio')

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Generar Cargos Masivos</h1>
        <p className="text-muted-foreground">
          Genera el cargo mensual de agua para todos los folios activos de un solo click
        </p>
      </div>

      <GenerarCargosForm foliosActivos={foliosActivos || []} />
    </div>
  )
}
