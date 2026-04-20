'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Download, FileSpreadsheet, AlertCircle, CheckCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import * as XLSX from 'xlsx'

type ExportType = 'secciones' | 'folios' | 'pagos' | 'morosos'

export function ExportForm() {
  const [selectedTypes, setSelectedTypes] = useState<ExportType[]>(['folios', 'pagos'])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleToggle = (type: ExportType) => {
    setSelectedTypes((prev) =>
      prev.includes(type)
        ? prev.filter((t) => t !== type)
        : [...prev, type]
    )
  }

  const handleExport = async () => {
    if (selectedTypes.length === 0) {
      setError('Selecciona al menos un tipo de datos para exportar')
      return
    }

    setIsLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const supabase = createClient()
      const workbook = XLSX.utils.book_new()

      if (selectedTypes.includes('secciones')) {
        const { data: secciones } = await supabase
          .from('secciones')
          .select('*')
          .order('nombre')

        const seccionesSheet = XLSX.utils.json_to_sheet(
          (secciones || []).map((s) => ({
            Nombre: s.nombre,
            Descripcion: s.descripcion || '',
            'Fecha Creacion': new Date(s.created_at).toLocaleDateString('es-MX'),
          }))
        )
        XLSX.utils.book_append_sheet(workbook, seccionesSheet, 'Secciones')
      }

      if (selectedTypes.includes('folios')) {
        const { data: folios } = await supabase
          .from('folios')
          .select('*, seccion:secciones(nombre)')
          .order('numero_folio')

        const foliosSheet = XLSX.utils.json_to_sheet(
          (folios || []).map((f) => ({
            Folio: f.numero_folio,
            Titular: f.titular,
            Direccion: f.direccion || '',
            Seccion: f.seccion?.nombre || '',
            Telefono: f.telefono || '',
            Email: f.email || '',
            Estado: f.estado,
            'Fecha Alta': new Date(f.fecha_alta).toLocaleDateString('es-MX'),
            Notas: f.notas || '',
          }))
        )
        XLSX.utils.book_append_sheet(workbook, foliosSheet, 'Folios')
      }

      if (selectedTypes.includes('pagos')) {
        const { data: pagos } = await supabase
          .from('pagos')
          .select('*, folio:folios(numero_folio, titular)')
          .order('fecha_vencimiento', { ascending: false })

        const pagosSheet = XLSX.utils.json_to_sheet(
          (pagos || []).map((p) => ({
            Folio: p.folio?.numero_folio || '',
            Titular: p.folio?.titular || '',
            Monto: p.monto,
            Concepto: p.concepto,
            'Fecha Vencimiento': new Date(p.fecha_vencimiento).toLocaleDateString('es-MX'),
            'Fecha Pago': p.fecha_pago ? new Date(p.fecha_pago).toLocaleDateString('es-MX') : '',
            Estado: p.estado,
            'Metodo Pago': p.metodo_pago || '',
            Referencia: p.referencia || '',
            Notas: p.notas || '',
          }))
        )
        XLSX.utils.book_append_sheet(workbook, pagosSheet, 'Pagos')
      }

      if (selectedTypes.includes('morosos')) {
        const { data: morosos } = await supabase
          .from('pagos')
          .select('*, folio:folios(numero_folio, titular, telefono, direccion)')
          .eq('estado', 'vencido')
          .order('fecha_vencimiento', { ascending: true })

        const morososSheet = XLSX.utils.json_to_sheet(
          (morosos || []).map((p) => ({
            Folio: p.folio?.numero_folio || '',
            Titular: p.folio?.titular || '',
            Telefono: p.folio?.telefono || '',
            Direccion: p.folio?.direccion || '',
            'Monto Adeudo': p.monto,
            Concepto: p.concepto,
            'Fecha Vencimiento': new Date(p.fecha_vencimiento).toLocaleDateString('es-MX'),
            'Dias Vencido': Math.floor(
              (new Date().getTime() - new Date(p.fecha_vencimiento).getTime()) / (1000 * 60 * 60 * 24)
            ),
          }))
        )
        XLSX.utils.book_append_sheet(workbook, morososSheet, 'Morosos')
      }

      // Generar y descargar
      const date = new Date().toISOString().split('T')[0]
      XLSX.writeFile(workbook, `sistema-agua-${date}.xlsx`)

      setSuccess('Archivo exportado exitosamente')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al exportar datos')
    } finally {
      setIsLoading(false)
    }
  }

  const exportOptions = [
    { id: 'secciones' as ExportType, label: 'Secciones / Manzanas', description: 'Lista de todas las secciones' },
    { id: 'folios' as ExportType, label: 'Folios', description: 'Todos los folios con sus datos' },
    { id: 'pagos' as ExportType, label: 'Pagos', description: 'Historial completo de pagos' },
    { id: 'morosos' as ExportType, label: 'Reporte de Morosos', description: 'Folios con pagos vencidos' },
  ]

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Seleccionar Datos</CardTitle>
          <CardDescription>
            Elige que informacion deseas exportar
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {exportOptions.map((option) => (
            <div
              key={option.id}
              className="flex items-start gap-3 rounded-lg border p-4 cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => handleToggle(option.id)}
            >
              <Checkbox
                id={option.id}
                checked={selectedTypes.includes(option.id)}
                onCheckedChange={() => handleToggle(option.id)}
              />
              <div className="flex-1">
                <Label htmlFor={option.id} className="cursor-pointer font-medium">
                  {option.label}
                </Label>
                <p className="text-sm text-muted-foreground">{option.description}</p>
              </div>
            </div>
          ))}

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert>
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertTitle>Exito</AlertTitle>
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          <Button
            onClick={handleExport}
            disabled={selectedTypes.length === 0 || isLoading}
            className="w-full"
          >
            <Download className="mr-2 h-4 w-4" />
            {isLoading ? 'Exportando...' : 'Exportar a Excel'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Informacion</CardTitle>
          <CardDescription>
            Sobre la exportacion de datos
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <FileSpreadsheet className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-medium">Formato Excel</p>
                <p className="text-sm text-muted-foreground">
                  Los datos se exportan en formato .xlsx compatible con Microsoft Excel, Google Sheets y otras aplicaciones.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Download className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-medium">Multiples Hojas</p>
                <p className="text-sm text-muted-foreground">
                  Cada tipo de dato se guarda en una hoja separada dentro del mismo archivo.
                </p>
              </div>
            </div>
            <div className="rounded-lg bg-muted/50 p-4">
              <p className="text-sm font-medium">Seleccionado:</p>
              <p className="text-sm text-muted-foreground">
                {selectedTypes.length === 0
                  ? 'Ninguno'
                  : selectedTypes.map((t) => exportOptions.find((o) => o.id === t)?.label).join(', ')}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
