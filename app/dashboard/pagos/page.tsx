import { createClient } from '@/lib/supabase/server'
import { PagosTable } from '@/components/dashboard/pagos/pagos-table'
import { PagoFormDialog } from '@/components/dashboard/pagos/pago-form-dialog'

interface PagosPageProps {
  searchParams: Promise<{ estado?: string }>
}

export default async function PagosPage({ searchParams }: PagosPageProps) {
  const supabase = await createClient()
  const { estado } = await searchParams
  const { data: { user } } = await supabase.auth.getUser()

  const [pagosResult, foliosResult, profileResult] = await Promise.all([
    supabase
      .from('pagos')
      .select('*, folio:folios(id, numero_folio, titular)')
      .order('fecha_vencimiento', { ascending: false }),
    supabase.from('folios').select('id, numero_folio, titular').order('numero_folio'),
    supabase.from('profiles').select('rol').eq('id', user?.id).single(),
  ])

  const pagos = pagosResult.data || []
  const folios = foliosResult.data || []
  const canWrite = profileResult.data?.rol === 'admin' || profileResult.data?.rol === 'capturista'

  // Validar que el estado sea uno de los valores permitidos
  const validEstados = ['pagado', 'pendiente', 'vencido']
  const initialEstado = estado && validEstados.includes(estado) ? estado : undefined

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Pagos</h1>
          <p className="text-muted-foreground">
            Administra los pagos de los folios de agua
          </p>
        </div>
        {canWrite && <PagoFormDialog folios={folios} />}
      </div>

      <PagosTable pagos={pagos} folios={folios} canWrite={canWrite} initialEstado={initialEstado} />
    </div>
  )
}

