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
import { MoreHorizontal, Pencil, Trash2, Eye, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Folio, Seccion } from '@/lib/types'
import { useState, useMemo, useEffect } from 'react'
import { FolioForm } from './folio-form'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { usePagination, paginateItems } from '@/hooks/use-pagination'

interface FoliosTableProps {
  folios: Folio[]
  secciones: Seccion[]
  canWrite: boolean
}

const estadoBadgeVariant: Record<string, 'default' | 'secondary' | 'destructive'> = {
  activo: 'default',
  suspendido: 'secondary',
  cancelado: 'destructive',
}

export function FoliosTable({ folios, secciones, canWrite }: FoliosTableProps) {
  const [editingFolio, setEditingFolio] = useState<Folio | null>(null)
  const [deletingFolio, setDeletingFolio] = useState<Folio | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [search, setSearch] = useState('')
  const [seccionFilter, setSeccionFilter] = useState<string>('todas')
  const router = useRouter()

  const filteredFolios = useMemo(() => {
    let filtered = folios

    // Filtrar por sección
    if (seccionFilter !== 'todas') {
      if (seccionFilter === 'sin_seccion') {
        filtered = filtered.filter((f) => !f.seccion_id)
      } else {
        filtered = filtered.filter((f) => f.seccion_id === seccionFilter)
      }
    }

    // Filtrar por búsqueda
    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(
        (folio) =>
          (folio.numero_folio || '').toLowerCase().includes(searchLower) ||
          folio.titular.toLowerCase().includes(searchLower) ||
          folio.direccion?.toLowerCase().includes(searchLower)
      )
    }

    return filtered
  }, [folios, search, seccionFilter])

  const pagination = usePagination({ totalItems: filteredFolios.length, pageSize: 50 })

  // Resetear a página 1 cuando cambia la búsqueda o filtro
  useEffect(() => {
    pagination.reset()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, seccionFilter])

  const pagedFolios = paginateItems(filteredFolios, pagination.startIndex, pagination.endIndex)

  const handleDelete = async () => {
    if (!deletingFolio) return

    setIsDeleting(true)
    const supabase = createClient()

    const { error } = await supabase
      .from('folios')
      .delete()
      .eq('id', deletingFolio.id)

    setIsDeleting(false)
    setDeletingFolio(null)

    if (!error) {
      router.refresh()
    }
  }

  return (
    <>
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por folio, titular o direccion..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={seccionFilter} onValueChange={setSeccionFilter}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Filtrar por sección" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas las secciones</SelectItem>
            <SelectItem value="sin_seccion">Sin sección</SelectItem>
            {secciones.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.nombre}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">
          {filteredFolios.length} de {folios.length} usuarios
        </p>
      </div>

      {filteredFolios.length === 0 ? (
        <div className="flex h-[400px] items-center justify-center rounded-lg border border-dashed">
          <div className="text-center">
            <p className="text-lg font-medium">
              {folios.length === 0 ? 'No hay folios registrados' : 'No se encontraron resultados'}
            </p>
            <p className="text-sm text-muted-foreground">
              {folios.length === 0
                ? 'Crea un nuevo folio para comenzar'
                : 'Intenta con otra busqueda'}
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
                <TableHead>Seccion</TableHead>
                <TableHead>Direccion</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha Alta</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagedFolios.map((folio) => (
                <TableRow key={folio.id}>
                  <TableCell className="font-mono font-medium">
                    {folio.numero_folio || <span className="text-muted-foreground italic text-xs">Sin folio</span>}
                  </TableCell>
                  <TableCell>{folio.titular}</TableCell>
                  <TableCell>{folio.seccion?.nombre || '-'}</TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {folio.direccion || '-'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={estadoBadgeVariant[folio.estado]}>
                      {folio.estado}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(folio.fecha_alta).toLocaleDateString('es-MX')}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/folios/${folio.id}`}>
                            <Eye className="mr-2 h-4 w-4" />
                            Ver Detalle
                          </Link>
                        </DropdownMenuItem>
                        {canWrite && (
                          <>
                            <DropdownMenuItem onClick={() => setEditingFolio(folio)}>
                              <Pencil className="mr-2 h-4 w-4" />
                              Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeletingFolio(folio)}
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
      {filteredFolios.length > 50 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Página {pagination.currentPage} de {pagination.totalPages}
            {' '}({pagination.startIndex + 1}–{Math.min(pagination.endIndex, filteredFolios.length)} de {filteredFolios.length})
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

      <Dialog open={!!editingFolio} onOpenChange={() => setEditingFolio(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar Folio</DialogTitle>
            <DialogDescription>Modifica los datos del folio</DialogDescription>
          </DialogHeader>
          {editingFolio && (
            <FolioForm
              folio={editingFolio}
              secciones={secciones}
              onSuccess={() => setEditingFolio(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deletingFolio} onOpenChange={() => setDeletingFolio(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Folio</AlertDialogTitle>
            <AlertDialogDescription>
              Esta seguro de eliminar el folio &quot;{deletingFolio?.numero_folio}&quot;?
              Se eliminaran todos los pagos asociados. Esta accion no se puede deshacer.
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
