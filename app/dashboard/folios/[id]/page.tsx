import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ArrowLeft, Phone, Mail, MapPin, FileText, Printer } from 'lucide-react'
import Link from 'next/link'
import { PagoForm } from '@/components/dashboard/pagos/pago-form'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Plus } from 'lucide-react'

interface FolioDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function FolioDetailPage({ params }: FolioDetailPageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [folioResult, pagosResult, profileResult] = await Promise.all([
    supabase
      .from('folios')
      .select('*, seccion:secciones(*)')
      .eq('id', id)
      .single(),
    supabase
      .from('pagos')
      .select('*')
      .eq('folio_id', id)
      .order('fecha_vencimiento', { ascending: false }),
    supabase.from('profiles').select('rol').eq('id', user?.id).single(),
  ])

  if (!folioResult.data) {
    notFound()
  }

  const folio = folioResult.data
  const pagos = pagosResult.data || []
  const canWrite = profileResult.data?.rol === 'admin' || profileResult.data?.rol === 'capturista'

  const estadoBadgeVariant: Record<string, 'default' | 'secondary' | 'destructive'> = {
    activo: 'default',
    suspendido: 'secondary',
    cancelado: 'destructive',
  }

  const pagoEstadoBadgeVariant: Record<string, 'default' | 'secondary' | 'destructive'> = {
    pagado: 'default',
    pendiente: 'secondary',
    vencido: 'destructive',
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
    }).format(amount)
  }

  const totalAdeudo = pagos
    .filter((p) => p.estado !== 'pagado')
    .reduce((sum, p) => sum + Number(p.monto), 0)

  const totalPagado = pagos
    .filter((p) => p.estado === 'pagado')
    .reduce((sum, p) => sum + Number(p.monto), 0)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/folios">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Folio {folio.numero_folio}</h1>
          <p className="text-muted-foreground">{folio.titular}</p>
        </div>
        <Badge variant={estadoBadgeVariant[folio.estado]} className="ml-auto">
          {folio.estado}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Info del Folio */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Informacion del Folio
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 mt-1 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Direccion</p>
                <p className="text-sm text-muted-foreground">
                  {folio.direccion || 'No especificada'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 mt-1 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Telefono</p>
                <p className="text-sm text-muted-foreground">
                  {folio.telefono || 'No especificado'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="h-4 w-4 mt-1 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Correo</p>
                <p className="text-sm text-muted-foreground">
                  {folio.email || 'No especificado'}
                </p>
              </div>
            </div>
            {folio.seccion && (
              <div>
                <p className="text-sm font-medium">Seccion</p>
                <p className="text-sm text-muted-foreground">{folio.seccion.nombre}</p>
              </div>
            )}
            {folio.notas && (
              <div>
                <p className="text-sm font-medium">Notas</p>
                <p className="text-sm text-muted-foreground">{folio.notas}</p>
              </div>
            )}
            <div className="border-t pt-4 mt-2">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-muted-foreground">Total Pagado</span>
                <span className="font-medium text-green-600">{formatCurrency(totalPagado)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Adeudo Actual</span>
                <span className="font-medium text-destructive">{formatCurrency(totalAdeudo)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Historial de Pagos */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Historial de Pagos</CardTitle>
              <CardDescription>{pagos.length} pagos registrados</CardDescription>
            </div>
            {canWrite && (
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Registrar Pago
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Nuevo Pago</DialogTitle>
                    <DialogDescription>
                      Registra un nuevo pago para el folio {folio.numero_folio}
                    </DialogDescription>
                  </DialogHeader>
                  <PagoForm folioId={folio.id} />
                </DialogContent>
              </Dialog>
            )}
          </CardHeader>
          <CardContent>
            {pagos.length === 0 ? (
              <div className="flex h-[200px] items-center justify-center rounded-lg border border-dashed">
                <div className="text-center">
                  <p className="text-lg font-medium">No hay pagos registrados</p>
                  <p className="text-sm text-muted-foreground">
                    Registra el primer pago para este folio
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Concepto</TableHead>
                      <TableHead>Monto</TableHead>
                      <TableHead>Vencimiento</TableHead>
                      <TableHead>Fecha Pago</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagos.map((pago) => (
                      <TableRow key={pago.id}>
                        <TableCell>{pago.concepto}</TableCell>
                        <TableCell className="font-medium">
                          {formatCurrency(Number(pago.monto))}
                        </TableCell>
                        <TableCell>
                          {new Date(pago.fecha_vencimiento).toLocaleDateString('es-MX')}
                        </TableCell>
                        <TableCell>
                          {pago.fecha_pago
                            ? new Date(pago.fecha_pago).toLocaleDateString('es-MX')
                            : '-'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={pagoEstadoBadgeVariant[pago.estado]}>
                            {pago.estado}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {pago.estado === 'pagado' && (
                            <Button variant="ghost" size="icon" title="Imprimir recibo">
                              <Printer className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
