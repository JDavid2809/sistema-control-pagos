'use client'

import { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle, Info } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import * as XLSX from 'xlsx'

interface ImportFormProps {
  secciones: { id: string; nombre: string }[]
}

type ImportType = 'folios' | 'secciones' | 'pagos'

interface ParsedFolio {
  numero_folio: string | null
  titular: string
  seccion_nombre: string
}

interface SheetResult {
  sheetName: string
  seccionDetectada: string
  folios: ParsedFolio[]
}

interface ParsedResult {
  sheets: SheetResult[]
  totalFolios: number
  // Para secciones/pagos (parser simple)
  headers?: string[]
  rawRows?: Record<string, unknown>[]
}

// Intenta encontrar la fila que contiene los encabezados de columna
function findHeaderRow(sheet: XLSX.WorkSheet): number {
  const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1')

  for (let row = range.s.r; row <= Math.min(range.e.r, 15); row++) {
    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddr = XLSX.utils.encode_cell({ r: row, c: col })
      const cell = sheet[cellAddr]
      if (cell) {
        const val = String(cell.v || '').toUpperCase().trim()
        if (['NOMBRE', 'TITULAR', 'USUARIO', 'CLIENTE'].includes(val)) {
          return row
        }
      }
    }
  }
  return 0
}

// Busca info de sección/manzana en las filas previas al encabezado o en el nombre de la hoja
function extractSeccionInfo(sheet: XLSX.WorkSheet, headerRow: number, sheetName: string): string {
  const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1')

  // Buscar en las filas del encabezado
  for (let row = 0; row < headerRow; row++) {
    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddr = XLSX.utils.encode_cell({ r: row, c: col })
      const cell = sheet[cellAddr]
      if (cell) {
        const val = String(cell.v || '').toUpperCase().trim()
        const seccionMatch = val.match(/SECCION\s*(\d+)/i)
        const manzanaMatch = val.match(/MANZANA\s*(\d+)/i)

        if (seccionMatch || manzanaMatch) {
          const parts: string[] = []
          if (seccionMatch) parts.push(`Seccion ${seccionMatch[1]}`)
          if (manzanaMatch) parts.push(`Manzana ${manzanaMatch[1]}`)
          return parts.join(' - ')
        }
      }
    }
  }

  // Si no se encontró en las celdas, intentar con el nombre de la hoja
  const seccionMatch = sheetName.match(/SECCION\s*(\d+)/i) || sheetName.match(/SEC\s*(\d+)/i)
  const manzanaMatch = sheetName.match(/MANZANA\s*(\d+)/i) || sheetName.match(/MZ\s*(\d+)/i)

  if (seccionMatch || manzanaMatch) {
    const parts: string[] = []
    if (seccionMatch) parts.push(`Seccion ${seccionMatch[1]}`)
    if (manzanaMatch) parts.push(`Manzana ${manzanaMatch[1]}`)
    return parts.join(' - ')
  }

  // Fallback: usar el nombre de la hoja
  return sheetName
}

// Parser que procesa UNA hoja del Excel
function parseSheet(sheet: XLSX.WorkSheet, sheetName: string): SheetResult | null {
  if (!sheet['!ref']) return null

  const headerRow = findHeaderRow(sheet)
  const seccionDetectada = extractSeccionInfo(sheet, headerRow, sheetName)

  const jsonData = XLSX.utils.sheet_to_json(sheet, {
    range: headerRow,
    defval: null,
  }) as Record<string, unknown>[]

  if (jsonData.length === 0) return null

  const headers = Object.keys(jsonData[0])

  // Detectar columna de nombre
  const nombreCol = headers.find(h => {
    const upper = h.toUpperCase().trim()
    return ['NOMBRE', 'TITULAR', 'USUARIO', 'CLIENTE'].includes(upper)
  })

  // Detectar columna de folio
  const folioCol = headers.find(h => {
    const upper = h.toUpperCase().trim()
    return ['FOLIO', 'NUMERO_FOLIO', 'NUM_FOLIO', 'NO. FOLIO', 'N° FOLIO', 'NO.FOLIO'].includes(upper)
  })

  const folios: ParsedFolio[] = jsonData
    .map((row) => {
      const titular = nombreCol
        ? String(row[nombreCol] || '').trim()
        : ''

      // Si hay folio, usarlo. Si no, DEJARLO EN NULL (no inventar datos)
      const rawFolio = folioCol
        ? String(row[folioCol] || '').trim()
        : ''

      return {
        numero_folio: rawFolio || null, // null si está vacío, NO inventar
        titular,
        seccion_nombre: seccionDetectada,
      }
    })
    .filter((f) => f.titular.length > 0)

  if (folios.length === 0) return null

  return {
    sheetName,
    seccionDetectada,
    folios,
  }
}

// Parser principal: lee TODAS las hojas del workbook
function parseAllSheets(workbook: XLSX.WorkBook): ParsedResult {
  const sheets: SheetResult[] = []

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName]
    const result = parseSheet(sheet, sheetName)
    if (result && result.folios.length > 0) {
      sheets.push(result)
    }
  }

  return {
    sheets,
    totalFolios: sheets.reduce((sum, s) => sum + s.folios.length, 0),
  }
}

export function ImportForm({ secciones }: ImportFormProps) {
  const [importType, setImportType] = useState<ImportType>('folios')
  const [file, setFile] = useState<File | null>(null)
  const [parsedResult, setParsedResult] = useState<ParsedResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const router = useRouter()

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    setFile(selectedFile)
    setError(null)
    setSuccess(null)
    setParsedResult(null)

    try {
      const data = await selectedFile.arrayBuffer()
      const workbook = XLSX.read(data)

      if (importType === 'folios') {
        const result = parseAllSheets(workbook)

        if (result.totalFolios === 0) {
          setError('No se encontraron registros con nombre/titular en ninguna hoja del archivo. Asegúrate de que cada hoja tenga una columna llamada "NOMBRE", "TITULAR", "USUARIO" o "CLIENTE".')
          return
        }

        setParsedResult(result)
      } else {
        // Para secciones y pagos, usar el parser simple (primera hoja)
        const worksheet = workbook.Sheets[workbook.SheetNames[0]]
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as Record<string, unknown>[]

        if (jsonData.length === 0) {
          setError('El archivo esta vacio')
          return
        }

        setParsedResult({
          sheets: [],
          totalFolios: 0,
          headers: Object.keys(jsonData[0]),
          rawRows: jsonData.slice(0, 5),
        })
      }
    } catch {
      setError('Error al leer el archivo. Asegurate de que sea un archivo Excel valido (.xlsx, .xls)')
    }
  }, [importType])

  const handleImport = async () => {
    if (!file) return

    setIsLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const data = await file.arrayBuffer()
      const workbook = XLSX.read(data)
      const supabase = createClient()
      let insertedCount = 0

      if (importType === 'secciones') {
        const worksheet = workbook.Sheets[workbook.SheetNames[0]]
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as Record<string, unknown>[]

        const seccionesData = jsonData.map((row) => ({
          nombre: String(row['nombre'] || row['Nombre'] || row['NOMBRE'] || ''),
          descripcion: row['descripcion'] || row['Descripcion'] || row['DESCRIPCION'] || null,
        })).filter((s) => s.nombre)

        const { error, data: inserted } = await supabase
          .from('secciones')
          .insert(seccionesData)
          .select()

        if (error) throw error
        insertedCount = inserted?.length || 0
      }

      if (importType === 'folios') {
        const result = parseAllSheets(workbook)

        if (result.totalFolios === 0) {
          throw new Error('No se encontraron registros válidos para importar')
        }

        // Procesar cada hoja (cada sección)
        for (const sheetResult of result.sheets) {
          // Buscar o crear la sección
          let seccionId: string | null = null

          const { data: existingSeccion } = await supabase
            .from('secciones')
            .select('id')
            .ilike('nombre', sheetResult.seccionDetectada)
            .single()

          if (existingSeccion) {
            seccionId = existingSeccion.id
          } else {
            const { data: newSeccion, error: seccionError } = await supabase
              .from('secciones')
              .insert({ nombre: sheetResult.seccionDetectada })
              .select('id')
              .single()

            if (seccionError) {
              console.warn('No se pudo crear la sección:', seccionError.message)
            } else {
              seccionId = newSeccion.id
            }
          }

          // Preparar folios de esta hoja
          const foliosData = sheetResult.folios.map((f) => ({
            numero_folio: f.numero_folio || null,
            titular: f.titular,
            seccion_id: seccionId,
            direccion: null,
            telefono: null,
            email: null,
            estado: 'activo' as const,
          }))

          // Insertar en lotes de 100
          const BATCH_SIZE = 100
          for (let i = 0; i < foliosData.length; i += BATCH_SIZE) {
            const lote = foliosData.slice(i, i + BATCH_SIZE)
            const { data: inserted, error } = await supabase
              .from('folios')
              .insert(lote)
              .select('id')

            if (error) throw error
            insertedCount += inserted?.length || 0
          }
        }
      }

      if (importType === 'pagos') {
        const worksheet = workbook.Sheets[workbook.SheetNames[0]]
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as Record<string, unknown>[]

        const { data: foliosDb } = await supabase
          .from('folios')
          .select('id, numero_folio')

        const folioMap = new Map(foliosDb?.map((f) => [f.numero_folio?.toLowerCase(), f.id]) || [])

        const pagosData = jsonData.map((row) => {
          const folioNumero = String(row['folio'] || row['Folio'] || row['FOLIO'] || row['numero_folio'] || '').toLowerCase()
          return {
            folio_id: folioMap.get(folioNumero),
            monto: parseFloat(String(row['monto'] || row['Monto'] || row['MONTO'] || '0')),
            concepto: String(row['concepto'] || row['Concepto'] || row['CONCEPTO'] || 'Pago'),
            fecha_vencimiento: row['fecha_vencimiento'] || row['vencimiento'] || new Date().toISOString().split('T')[0],
            fecha_pago: row['fecha_pago'] || row['pago'] || null,
            estado: (row['estado'] || row['Estado'] || 'pendiente') as 'pagado' | 'pendiente' | 'vencido',
            metodo_pago: row['metodo_pago'] || row['metodo'] || null,
          }
        }).filter((p) => p.folio_id && p.monto > 0)

        if (pagosData.length === 0) {
          throw new Error('No se encontraron folios validos para asociar los pagos')
        }

        const { error, data: inserted } = await supabase
          .from('pagos')
          .insert(pagosData)
          .select()

        if (error) throw error
        insertedCount = inserted?.length || 0
      }

      setSuccess(`Se importaron ${insertedCount} registros exitosamente`)
      setFile(null)
      setParsedResult(null)
      const fileInput = document.getElementById('file') as HTMLInputElement
      if (fileInput) fileInput.value = ''
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al importar datos')
    } finally {
      setIsLoading(false)
    }
  }

  const expectedColumns: Record<ImportType, string[]> = {
    folios: [
      'NOMBRE o TITULAR (requerido)',
      'FOLIO (opcional — se deja vacío si no existe)',
      'Sección / Manzana se detecta del encabezado de cada hoja',
      'Se leen TODAS las hojas del Excel',
    ],
    secciones: ['nombre', 'descripcion (opcional)'],
    pagos: ['folio', 'monto', 'concepto', 'fecha_vencimiento', 'estado'],
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Configuracion de Importacion</CardTitle>
          <CardDescription>
            Selecciona el tipo de datos y carga tu archivo Excel
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-2">
            <Label>Tipo de Datos</Label>
            <Select value={importType} onValueChange={(v) => { setImportType(v as ImportType); setFile(null); setParsedResult(null); setError(null); setSuccess(null) }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="folios">Usuarios / Folios</SelectItem>
                <SelectItem value="secciones">Secciones / Manzanas</SelectItem>
                <SelectItem value="pagos">Pagos</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>Formato Esperado</Label>
            <div className="rounded-lg border p-3 text-sm space-y-1">
              {expectedColumns[importType].map((col, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-muted-foreground">•</span>
                  <span className="text-xs">{col}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="file">Archivo Excel</Label>
            <label
              htmlFor="file"
              className="flex h-32 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed hover:border-primary/50 transition-colors"
            >
              {file ? (
                <>
                  <FileSpreadsheet className="h-8 w-8 text-muted-foreground mb-2" />
                  <span className="text-sm font-medium">{file.name}</span>
                  <span className="text-xs text-muted-foreground">Click para cambiar archivo</span>
                </>
              ) : (
                <>
                  <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                  <span className="text-sm font-medium">Click para seleccionar archivo</span>
                  <span className="text-xs text-muted-foreground">.xlsx, .xls</span>
                </>
              )}
            </label>
            <input
              id="file"
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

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
              <AlertTitle>Éxito</AlertTitle>
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          {/* Info de hojas detectadas */}
          {parsedResult && parsedResult.sheets.length > 0 && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>{parsedResult.sheets.length} {parsedResult.sheets.length === 1 ? 'hoja detectada' : 'hojas detectadas'}</AlertTitle>
              <AlertDescription>
                <div className="flex flex-wrap gap-1 mt-1">
                  {parsedResult.sheets.map((s, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">
                      {s.seccionDetectada} ({s.folios.length})
                    </Badge>
                  ))}
                </div>
              </AlertDescription>
            </Alert>
          )}

          <Button
            onClick={handleImport}
            disabled={!file || !parsedResult || isLoading}
            className="w-full"
          >
            {isLoading
              ? 'Importando...'
              : parsedResult
                ? `Importar ${parsedResult.totalFolios} registros`
                : 'Importar Datos'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vista Previa</CardTitle>
          <CardDescription>
            {parsedResult
              ? importType === 'folios'
                ? `${parsedResult.totalFolios} usuarios detectados en ${parsedResult.sheets.length} hojas`
                : 'Mostrando primeros registros'
              : 'Carga un archivo para ver la vista previa'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {parsedResult ? (
            importType === 'folios' ? (
              <div className="flex flex-col gap-4 max-h-[500px] overflow-y-auto">
                {parsedResult.sheets.map((sheet, si) => (
                  <div key={si} className="space-y-2">
                    <div className="flex items-center gap-2 sticky top-0 bg-background py-1">
                      <Badge>{sheet.seccionDetectada}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {sheet.folios.length} usuarios
                      </span>
                    </div>
                    <div className="rounded-lg border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[40px]">#</TableHead>
                            <TableHead>Titular</TableHead>
                            <TableHead>Folio</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {sheet.folios.slice(0, 5).map((folio, i) => (
                            <TableRow key={i}>
                              <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                              <TableCell className="font-medium">{folio.titular}</TableCell>
                              <TableCell>
                                {folio.numero_folio ? (
                                  <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                                    {folio.numero_folio}
                                  </code>
                                ) : (
                                  <span className="text-xs text-muted-foreground italic">Sin folio</span>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                          {sheet.folios.length > 5 && (
                            <TableRow>
                              <TableCell colSpan={3} className="text-center text-xs text-muted-foreground">
                                ... y {sheet.folios.length - 5} más
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border overflow-auto max-h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {parsedResult.headers?.map((header) => (
                        <TableHead key={header}>{header}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedResult.rawRows?.map((row, i) => (
                      <TableRow key={i}>
                        {parsedResult.headers?.map((header) => (
                          <TableCell key={header} className="max-w-[150px] truncate">
                            {String(row[header] ?? '')}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )
          ) : (
            <div className="flex h-[300px] items-center justify-center rounded-lg border border-dashed">
              <div className="text-center text-muted-foreground">
                <FileSpreadsheet className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No hay archivo cargado</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
