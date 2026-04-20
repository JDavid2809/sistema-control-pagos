import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FileText, Users, CreditCard, AlertTriangle, DollarSign, CheckCircle } from 'lucide-react'
import { DashboardCharts } from '@/components/dashboard/charts'
import { MorososList } from '@/components/dashboard/morosos-list'

async function getDashboardStats() {
  const supabase = await createClient()

  const [foliosResult, pagosResult] = await Promise.all([
    supabase.from('folios').select('id, estado'),
    supabase.from('pagos').select('id, monto, estado, folio_id'),
  ])

  const folios = foliosResult.data || []
  const pagos = pagosResult.data || []

  const totalFolios = folios.length
  const foliosActivos = folios.filter((f) => f.estado === 'activo').length

  const pagosPagados = pagos.filter((p) => p.estado === 'pagado')
  const pagosPendientes = pagos.filter((p) => p.estado === 'pendiente')
  const pagosVencidos = pagos.filter((p) => p.estado === 'vencido')

  const totalRecaudado = pagosPagados.reduce((sum, p) => sum + Number(p.monto), 0)
  const totalPendiente = pagosPendientes.reduce((sum, p) => sum + Number(p.monto), 0)
  const totalVencido = pagosVencidos.reduce((sum, p) => sum + Number(p.monto), 0)

  // Folios con pagos vencidos (morosos)
  const foliosMorosos = new Set(pagosVencidos.map((p) => p.folio_id))

  return {
    totalFolios,
    foliosActivos,
    totalRecaudado,
    totalPendiente,
    totalVencido,
    pagosPendientes: pagosPendientes.length,
    pagosVencidos: pagosVencidos.length,
    totalMorosos: foliosMorosos.size,
  }
}

async function getMonthlyPayments() {
  const supabase = await createClient()
  
  const { data: pagos } = await supabase
    .from('pagos')
    .select('monto, fecha_pago, estado')
    .eq('estado', 'pagado')
    .not('fecha_pago', 'is', null)
    .order('fecha_pago', { ascending: true })

  // Agrupar por mes
  const monthlyData: Record<string, number> = {}
  
  pagos?.forEach((pago) => {
    if (pago.fecha_pago) {
      const date = new Date(pago.fecha_pago)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      monthlyData[monthKey] = (monthlyData[monthKey] || 0) + Number(pago.monto)
    }
  })

  // Convertir a array para el grafico
  return Object.entries(monthlyData)
    .slice(-6)
    .map(([month, total]) => ({
      month: formatMonth(month),
      total,
    }))
}

function formatMonth(monthKey: string) {
  const [year, month] = monthKey.split('-')
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
  return `${months[parseInt(month) - 1]} ${year.slice(2)}`
}

async function getMorosos() {
  const supabase = await createClient()

  const { data: pagosVencidos } = await supabase
    .from('pagos')
    .select(`
      id,
      monto,
      fecha_vencimiento,
      concepto,
      folio:folios(id, numero_folio, titular, telefono)
    `)
    .eq('estado', 'vencido')
    .order('fecha_vencimiento', { ascending: true })
    .limit(10)

  // Supabase devuelve folio como array, hay que aplanarlo
  return (pagosVencidos || []).map((p) => ({
    ...p,
    folio: Array.isArray(p.folio) ? p.folio[0] || null : p.folio,
  }))
}

export default async function DashboardPage() {
  const [stats, monthlyPayments, morosos] = await Promise.all([
    getDashboardStats(),
    getMonthlyPayments(),
    getMorosos(),
  ])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
    }).format(amount)
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Resumen del sistema de pagos de agua</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Folios</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalFolios}</div>
            <p className="text-xs text-muted-foreground">
              {stats.foliosActivos} activos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Recaudado</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalRecaudado)}</div>
            <p className="text-xs text-muted-foreground">
              En pagos completados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pagos Pendientes</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pagosPendientes}</div>
            <p className="text-xs text-muted-foreground">
              {formatCurrency(stats.totalPendiente)} por cobrar
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pagos Vencidos</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats.pagosVencidos}</div>
            <p className="text-xs text-muted-foreground">
              {formatCurrency(stats.totalVencido)} en adeudos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Morosos</CardTitle>
            <Users className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats.totalMorosos}</div>
            <p className="text-xs text-muted-foreground">
              Folios con pagos vencidos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tasa de Cobranza</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.totalRecaudado + stats.totalPendiente + stats.totalVencido > 0
                ? Math.round(
                    (stats.totalRecaudado /
                      (stats.totalRecaudado + stats.totalPendiente + stats.totalVencido)) *
                      100
                  )
                : 0}
              %
            </div>
            <p className="text-xs text-muted-foreground">
              Pagos completados
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Morosos */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recaudacion Mensual</CardTitle>
            <CardDescription>Pagos recibidos en los ultimos 6 meses</CardDescription>
          </CardHeader>
          <CardContent>
            <DashboardCharts data={monthlyPayments} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Morosos</CardTitle>
            <CardDescription>Folios con pagos vencidos</CardDescription>
          </CardHeader>
          <CardContent>
            <MorososList morosos={morosos} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
