'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { MoreHorizontal, Pencil, Trash2, Search, CheckCircle, Printer, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Pago, PagoEstado } from '@/lib/types'
import { useState, useMemo, useEffect } from 'react'
import { PagoForm } from './pago-form'
import { MarcarPagadoDialog } from './marcar-pagado-dialog'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { usePagination, paginateItems } from '@/hooks/use-pagination'

interface PagosTableProps {
  pagos: (Pago & { folio: { id: string; numero_folio: string; titular: string } | null })[]
  folios: { id: string; numero_folio: string; titular: string }[]
  canWrite: boolean
}

const estadoBadgeVariant: Record<string, 'default' | 'secondary' | 'destructive'> = {
  pagado: 'default',
  pendiente: 'secondary',
  vencido: 'destructive',
}

export function PagosTable({ pagos, folios, canWrite, initialEstado }: PagosTableProps & { initialEstado?: string }) {
  const [editingPago, setEditingPago] = useState<Pago | null>(null)
  const [deletingPago, setDeletingPago] = useState<Pago | null>(null)
  const [marcandoPagado, setMarcandoPagado] = useState<Pago | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [search, setSearch] = useState('')
  const [estadoFilter, setEstadoFilter] = useState<PagoEstado | 'todos'>(
    (initialEstado as PagoEstado) || 'todos'
  )
  const router = useRouter()

  const filteredPagos = useMemo(() => {
    let filtered = pagos

    if (estadoFilter !== 'todos') {
      filtered = filtered.filter((pago) => pago.estado === estadoFilter)
    }

    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(
        (pago) =>
          pago.folio?.numero_folio.toLowerCase().includes(searchLower) ||
          pago.folio?.titular.toLowerCase().includes(searchLower) ||
          pago.concepto.toLowerCase().includes(searchLower)
      )
    }

    return filtered
  }, [pagos, search, estadoFilter])

  const pagination = usePagination({ totalItems: filteredPagos.length, pageSize: 50 })

  // Resetear a página 1 cuando cambia el filtro o búsqueda
  useEffect(() => {
    pagination.reset()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, estadoFilter])

  const pagedPagos = paginateItems(filteredPagos, pagination.startIndex, pagination.endIndex)

  const handleDelete = async () => {
    if (!deletingPago) return

    setIsDeleting(true)
    const supabase = createClient()

    const { error } = await supabase
      .from('pagos')
      .delete()
      .eq('id', deletingPago.id)

    setIsDeleting(false)
    setDeletingPago(null)

    if (!error) {
      router.refresh()
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
    }).format(amount)
  }

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por folio, titular o concepto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={estadoFilter}
          onValueChange={(v) => setEstadoFilter(v as PagoEstado | 'todos')}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filtrar por estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los estados</SelectItem>
            <SelectItem value="pagado">Pagado</SelectItem>
            <SelectItem value="pendiente">Pendiente</SelectItem>
            <SelectItem value="vencido">Vencido</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">
          {filteredPagos.length} de {pagos.length} pagos
        </p>
      </div>

      {filteredPagos.length === 0 ? (
        <div className="flex h-[400px] items-center justify-center rounded-lg border border-dashed">
          <div className="text-center">
            <p className="text-lg font-medium">
              {pagos.length === 0 ? 'No hay pagos registrados' : 'No se encontraron resultados'}
            </p>
            <p className="text-sm text-muted-foreground">
              {pagos.length === 0
                ? 'Registra un nuevo pago para comenzar'
                : 'Intenta con otra busqueda o filtro'}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Folio</TableHead>
                <TableHead>Titular</TableHead>
                <TableHead>Concepto</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Vencimiento</TableHead>
                <TableHead>Fecha Pago</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagedPagos.map((pago) => (
                <TableRow key={pago.id}>
                  <TableCell>
                    <Link
                      href={`/dashboard/folios/${pago.folio_id}`}
                      className="font-mono font-medium hover:underline"
                    >
                      {pago.folio?.numero_folio || 'N/A'}
                    </Link>
                  </TableCell>
                  <TableCell>{pago.folio?.titular || 'N/A'}</TableCell>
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
                    <Badge variant={estadoBadgeVariant[pago.estado]}>
                      {pago.estado}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {pago.estado !== 'pagado' && canWrite && (
                          <DropdownMenuItem onClick={() => setMarcandoPagado(pago)}>
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Marcar como Pagado
                          </DropdownMenuItem>
                        )}
                        {pago.estado === 'pagado' && (
                          <DropdownMenuItem>
                            <Printer className="mr-2 h-4 w-4" />
                            Imprimir Recibo
                          </DropdownMenuItem>
                        )}
                        {canWrite && (
                          <>
                            <DropdownMenuItem onClick={() => setEditingPago(pago)}>
                              <Pencil className="mr-2 h-4 w-4" />
                              Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeletingPago(pago)}
                              className="text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Eliminar
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Controles de paginación */}
      {filteredPagos.length > 50 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Página {pagination.currentPage} de {pagination.totalPages}
            {' '}({pagination.startIndex + 1}–{Math.min(pagination.endIndex, filteredPagos.length)} de {filteredPagos.length})
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={pagination.goToPrev}
              disabled={!pagination.hasPrev}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={pagination.goToNext}
              disabled={!pagination.hasNext}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <MarcarPagadoDialog
        pago={marcandoPagado}
        onClose={() => setMarcandoPagado(null)}
      />

      <Dialog open={!!editingPago} onOpenChange={() => setEditingPago(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Pago</DialogTitle>
            <DialogDescription>Modifica los datos del pago</DialogDescription>
          </DialogHeader>
          {editingPago && (
            <PagoForm
              pago={editingPago}
              folioId={editingPago.folio_id}
              onSuccess={() => setEditingPago(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deletingPago} onOpenChange={() => setDeletingPago(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Pago</AlertDialogTitle>
            <AlertDialogDescription>
              Esta seguro de eliminar este pago? Esta accion no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Eliminando...' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
