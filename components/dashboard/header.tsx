'use client'

import { SidebarTrigger } from '@/components/ui/sidebar'
import { Separator } from '@/components/ui/separator'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { usePathname } from 'next/navigation'
import type { Profile } from '@/lib/types'

interface DashboardHeaderProps {
  profile: Profile
}

const pathNames: Record<string, string> = {
  '/dashboard': 'Inicio',
  '/dashboard/usuarios': 'Personal',
  '/dashboard/folios': 'Usuarios / Folios',
  '/dashboard/secciones': 'Secciones',
  '/dashboard/pagos': 'Pagos',
  '/dashboard/importar': 'Importar Excel',
  '/dashboard/exportar': 'Exportar Excel',
}

export function DashboardHeader({ profile }: DashboardHeaderProps) {
  const pathname = usePathname()
  
  const currentPage = pathNames[pathname] || 'Dashboard'
  const isSubPage = pathname !== '/dashboard'

  return (
    <header className="flex h-14 items-center gap-4 border-b bg-background px-6">
      <SidebarTrigger className="-ml-2" />
      <Separator orientation="vertical" className="h-4" />
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
          </BreadcrumbItem>
          {isSubPage && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{currentPage}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="ml-auto flex items-center gap-2">
        <span className="text-sm text-muted-foreground">
          Bienvenido, <span className="font-medium text-foreground">{profile.nombre}</span>
        </span>
      </div>
    </header>
  )
}
