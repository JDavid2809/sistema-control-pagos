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
import { MoreHorizontal, Pencil, UserX, UserCheck } from 'lucide-react'
import type { Profile } from '@/lib/types'
import { useState } from 'react'
import { EditUserForm } from './edit-user-form'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface UsuariosTableProps {
  profiles: Profile[]
}

const rolBadgeVariant: Record<string, 'default' | 'secondary' | 'outline'> = {
  admin: 'default',
  capturista: 'secondary',
  lectura: 'outline',
}

export function UsuariosTable({ profiles }: UsuariosTableProps) {
  const [editingUser, setEditingUser] = useState<Profile | null>(null)
  const [togglingUser, setTogglingUser] = useState<Profile | null>(null)
  const [isToggling, setIsToggling] = useState(false)
  const router = useRouter()

  const handleToggleActive = async () => {
    if (!togglingUser) return

    setIsToggling(true)
    const supabase = createClient()

    const { error } = await supabase
      .from('profiles')
      .update({ activo: !togglingUser.activo })
      .eq('id', togglingUser.id)

    setIsToggling(false)
    setTogglingUser(null)

    if (!error) {
      router.refresh()
    }
  }

  if (profiles.length === 0) {
    return (
      <div className="flex h-[400px] items-center justify-center rounded-lg border border-dashed">
        <div className="text-center">
          <p className="text-lg font-medium">No hay usuarios registrados</p>
          <p className="text-sm text-muted-foreground">
            Crea un nuevo usuario para comenzar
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
              <TableHead>Telefono</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Fecha de Registro</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {profiles.map((profile) => (
              <TableRow key={profile.id}>
                <TableCell>
                  <div>
                    <p className="font-medium">
                      {profile.nombre} {profile.apellidos}
                    </p>
                  </div>
                </TableCell>
                <TableCell>{profile.telefono || '-'}</TableCell>
                <TableCell>
                  <Badge variant={rolBadgeVariant[profile.rol]}>
                    {profile.rol}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={profile.activo ? 'default' : 'secondary'}>
                    {profile.activo ? 'Activo' : 'Inactivo'}
                  </Badge>
                </TableCell>
                <TableCell>
                  {new Date(profile.created_at).toLocaleDateString('es-MX')}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditingUser(profile)}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setTogglingUser(profile)}>
                        {profile.activo ? (
                          <>
                            <UserX className="mr-2 h-4 w-4" />
                            Desactivar
                          </>
                        ) : (
                          <>
                            <UserCheck className="mr-2 h-4 w-4" />
                            Activar
                          </>
                        )}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!editingUser} onOpenChange={() => setEditingUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Usuario</DialogTitle>
            <DialogDescription>
              Modifica los datos del usuario
            </DialogDescription>
          </DialogHeader>
          {editingUser && (
            <EditUserForm
              profile={editingUser}
              onSuccess={() => setEditingUser(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!togglingUser} onOpenChange={() => setTogglingUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {togglingUser?.activo ? 'Desactivar Usuario' : 'Activar Usuario'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {togglingUser?.activo
                ? `Esta seguro de desactivar a ${togglingUser?.nombre}? El usuario no podra acceder al sistema.`
                : `Esta seguro de activar a ${togglingUser?.nombre}? El usuario podra acceder al sistema.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleToggleActive} disabled={isToggling}>
              {isToggling ? 'Procesando...' : togglingUser?.activo ? 'Desactivar' : 'Activar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
