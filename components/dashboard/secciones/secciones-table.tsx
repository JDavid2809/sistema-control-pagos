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
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import type { Seccion } from '@/lib/types'
import { useState } from 'react'
import { SeccionForm } from './seccion-form'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface SeccionesTableProps {
  secciones: Seccion[]
  canWrite: boolean
}

export function SeccionesTable({ secciones, canWrite }: SeccionesTableProps) {
  const [editingSeccion, setEditingSeccion] = useState<Seccion | null>(null)
  const [deletingSeccion, setDeletingSeccion] = useState<Seccion | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const router = useRouter()

  const handleDelete = async () => {
    if (!deletingSeccion) return

    setIsDeleting(true)
    const supabase = createClient()

    const { error } = await supabase
      .from('secciones')
      .delete()
      .eq('id', deletingSeccion.id)

    setIsDeleting(false)
    setDeletingSeccion(null)

    if (!error) {
      router.refresh()
    }
  }

  if (secciones.length === 0) {
    return (
      <div className="flex h-[400px] items-center justify-center rounded-lg border border-dashed">
        <div className="text-center">
          <p className="text-lg font-medium">No hay secciones registradas</p>
          <p className="text-sm text-muted-foreground">
            Crea una nueva seccion para comenzar
          </p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Descripcion</TableHead>
              <TableHead>Fecha de Creacion</TableHead>
              {canWrite && <TableHead className="w-[50px]"></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {secciones.map((seccion) => (
              <TableRow key={seccion.id}>
                <TableCell className="font-medium">{seccion.nombre}</TableCell>
                <TableCell>{seccion.descripcion || '-'}</TableCell>
                <TableCell>
                  {new Date(seccion.created_at).toLocaleDateString('es-MX')}
                </TableCell>
                {canWrite && (
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditingSeccion(seccion)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setDeletingSeccion(seccion)}
                          className="text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Eliminar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!editingSeccion} onOpenChange={() => setEditingSeccion(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Seccion</DialogTitle>
            <DialogDescription>
              Modifica los datos de la seccion
            </DialogDescription>
          </DialogHeader>
          {editingSeccion && (
            <SeccionForm
              seccion={editingSeccion}
              onSuccess={() => setEditingSeccion(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deletingSeccion} onOpenChange={() => setDeletingSeccion(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar Seccion</AlertDialogTitle>
            <AlertDialogDescription>
              Esta seguro de eliminar la seccion &quot;{deletingSeccion?.nombre}&quot;?
              Esta accion no se puede deshacer.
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
