'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Globe, Shuffle, Trash2, RefreshCw, Info, List } from 'lucide-react'
import { cn } from '@/lib/utils'

type RestCountry = {
  cca2: string
  name: { common: string }
  region: string
  flags: { png?: string; svg?: string; alt?: string }
}

type Country = {
  code: string
  nombre: string
  region: string
  banderaUrl: string
  banderaAlt: string
}

const CONTINENTES = [
  { key: 'Africa', label: 'África' },
  { key: 'Americas', label: 'Américas' },
  { key: 'Asia', label: 'Asia' },
  { key: 'Europe', label: 'Europa' },
  { key: 'Oceania', label: 'Oceanía' },
  { key: 'Antarctic', label: 'Antártida' },
] as const

export default function PaginaPaisesAlAzar() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [todos, setTodos] = useState<Country[]>([])
  const [seleccionContinentes, setSeleccionContinentes] = useState<Set<string>>(new Set())
  const [usados, setUsados] = useState<Set<string>>(new Set())
  const [historial, setHistorial] = useState<Country[]>([])
  const [actual, setActual] = useState<Country | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)

  // Cargar países desde la API pública REST Countries
  useEffect(() => {
    const cargar = async () => {
      try {
        setLoading(true)
        setError(null)
        const res = await fetch(
          'https://restcountries.com/v3.1/all?fields=name,cca2,region,flags',
          { cache: 'no-store' }
        )
        if (!res.ok) throw new Error('No se pudo obtener la lista de países.')
        const data: RestCountry[] = await res.json()
        const normalizados: Country[] = data
          .filter((c) => Boolean(c.name?.common && c.cca2 && c.region))
          .map((c) => ({
            code: c.cca2,
            nombre: c.name.common,
            region: c.region,
            banderaUrl: c.flags.svg || c.flags.png || '',
            banderaAlt:
              c.flags.alt ||
              `Bandera de ${c.name.common}`,
          }))
          // Filtramos países sin bandera por robustez
          .filter((c) => c.banderaUrl)

        // Orden alfabético para UX consistente
        normalizados.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
        setTodos(normalizados)
      } catch (e: any) {
        setError(e?.message || 'Error desconocido al cargar países.')
      } finally {
        setLoading(false)
      }
    }
    cargar()
  }, [])

  // Lista filtrada por continentes (si no hay selección, se consideran todos)
  const filtrados = useMemo(() => {
    if (seleccionContinentes.size === 0) return todos
    return todos.filter((c) => seleccionContinentes.has(c.region))
  }, [todos, seleccionContinentes])

  // Disponibles (filtrados que aún no han salido)
  const disponibles = useMemo(() => {
    return filtrados.filter((c) => !usados.has(c.code))
  }, [filtrados, usados])

  const toggleContinente = (key: string) => {
    const next = new Set(seleccionContinentes)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setSeleccionContinentes(next)
    setMensaje(null)
    // Al cambiar filtros, no reiniciamos usados para respetar "no repetidos"
    // Solo ajustamos país actual si ya no pertenece a la selección
    if (actual && !next.has(actual.region) && next.size > 0) {
      setActual(null)
    }
  }

  const seleccionarTodos = () => {
    if (seleccionContinentes.size === CONTINENTES.length) {
      setSeleccionContinentes(new Set())
    } else {
      setSeleccionContinentes(new Set(CONTINENTES.map((c) => c.key)))
    }
    setMensaje(null)
  }

  const alAzar = () => {
    if (disponibles.length === 0) {
      setMensaje('No quedan países disponibles con la selección actual. Puedes cambiar continentes o Reiniciar.')
      return
    }
    const idx = Math.floor(Math.random() * disponibles.length)
    const elegido = disponibles[idx]

    const nuevosUsados = new Set(usados)
    nuevosUsados.add(elegido.code)
    setUsados(nuevosUsados)

    setActual(elegido)
    setHistorial((prev) => [...prev, elegido])
    setMensaje(null)
  }

  const limpiarLista = () => {
    setHistorial([])
    setMensaje('Lista visual limpiada. Aún no se repetirán países ya sorteados. Usa Reiniciar para permitir todos de nuevo.')
  }

  const reiniciar = () => {
    setUsados(new Set())
    setHistorial([])
    setActual(null)
    setMensaje('Se reinició el sorteo. Todos los países están disponibles nuevamente.')
  }

  const seleccionVacia = seleccionContinentes.size === 0 ? 'Todos los continentes' : [...seleccionContinentes].map((k) => {
    const c = CONTINENTES.find((x) => x.key === k)
    return c?.label ?? k
  }).join(', ')

  return (
    <main className="min-h-screen bg-neutral-50">
      <div className="max-w-6xl mx-auto p-6">
        <header className="mb-6 flex items-center gap-3">
          <Globe className="text-emerald-600" />
          <div>
            <h1 className="text-2xl font-semibold">Generador de País Al Azar</h1>
            <p className="text-sm text-neutral-600">
              Escoge uno o varios continentes y presiona {'"Al azar"'} para obtener un país sin repeticiones.
            </p>
          </div>
        </header>

        {error && (
          <Alert className="mb-4 border-red-300 bg-red-50">
            <AlertDescription className="flex flex-col gap-2">
              <span>Error: {error}</span>
              <div>
                <Button size="sm" onClick={() => location.reload()}>
                  Reintentar
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="md:col-span-1">
            <CardHeader>
              <CardTitle>Continentes</CardTitle>
              <CardDescription>Selecciona para filtrar. Sin selección = todos.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="text-neutral-700" title="Resumen de selección">
                  {seleccionVacia}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {CONTINENTES.map((c) => (
                  <div key={c.key} className="flex items-center space-x-2">
                    <Checkbox
                      id={`chk-${c.key}`}
                      checked={seleccionContinentes.has(c.key)}
                      onCheckedChange={() => toggleContinente(c.key)}
                    />
                    <Label htmlFor={`chk-${c.key}`}>{c.label}</Label>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={seleccionarTodos}
                  className="w-full"
                >
                  {seleccionContinentes.size === CONTINENTES.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
                </Button>
              </div>

              <div className="pt-2 text-sm text-neutral-600">
                Disponibles en selección: <span className="font-medium">{disponibles.length}</span> / {filtrados.length}
              </div>
            </CardContent>
          </Card>

          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Resultado</CardTitle>
                  <CardDescription>País actual y su bandera</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    onClick={alAzar}
                    disabled={loading || disponibles.length === 0}
                    className={cn('gap-2 bg-emerald-600 hover:bg-emerald-700')}
                    title={disponibles.length === 0 ? 'No hay países disponibles con la selección actual' : 'Obtener país al azar'}
                  >
                    <Shuffle className="h-4 w-4" />
                    Al azar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={limpiarLista}
                    disabled={historial.length === 0}
                    className="gap-2"
                    title="Limpia la lista visual, pero no permite repetidos hasta reiniciar"
                  >
                    <Trash2 className="h-4 w-4" />
                    Limpiar lista
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={reiniciar}
                    className="gap-2"
                    title="Permite empezar de cero y volver a sortear todos"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Reiniciar
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="h-48 flex items-center justify-center text-neutral-600">Cargando países...</div>
                ) : actual ? (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="w-full sm:w-auto">
                      <div className="aspect-video w-full sm:w-[340px] rounded-md border bg-white overflow-hidden">
                        <img
                          src={actual.banderaUrl || "/placeholder.svg"}
                          alt={actual.banderaAlt}
                          className="w-full h-full object-contain bg-white"
                          loading="eager"
                        />
                      </div>
                    </div>
                    <div className="flex-1 space-y-2">
                      <h2 className="text-xl font-semibold">{actual.nombre}</h2>
                      <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                        {actual.region}
                      </Badge>
                      <p className="text-sm text-neutral-600">
                        Siguiente país no repetido dentro de la selección. Al agotarse, {`"Al azar"`} se deshabilita.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="h-48 flex flex-col items-center justify-center text-center text-neutral-600">
                    <Info className="mb-2" />
                    <p>Presiona {`"Al azar"`} para obtener el primer país.</p>
                  </div>
                )}

                {mensaje && (
                  <Alert className="mt-4 border-emerald-200 bg-emerald-50">
                    <AlertDescription className="flex items-start gap-2">
                      <Info className="h-4 w-4 mt-0.5 text-emerald-700" />
                      <span>{mensaje}</span>
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Historial</CardTitle>
                  <CardDescription>Países sorteados (sin repetición)</CardDescription>
                </div>
                <Badge variant="secondary" className="flex items-center gap-1">
                  <List className="h-3.5 w-3.5" />
                  {historial.length}
                </Badge>
              </CardHeader>
              <CardContent>
                {historial.length === 0 ? (
                  <p className="text-sm text-neutral-600">Aún no hay países en la lista.</p>
                ) : (
                  <ScrollArea className="h-72 rounded-md border">
                    <ol className="divide-y">
                      {historial.map((p, idx) => (
                        <li key={`${p.code}-${idx}`} className="flex items-center gap-3 p-3">
                          <span className="w-6 text-right tabular-nums text-neutral-500">{idx + 1}.</span>
                          <img
                            src={p.banderaUrl || "/placeholder.svg"}
                            alt={p.banderaAlt}
                            className="h-5 w-8 object-contain bg-white border rounded"
                            loading="lazy"
                          />
                          <span className="flex-1">{p.nombre}</span>
                          <Badge variant="outline">{p.region}</Badge>
                        </li>
                      ))}
                    </ol>
                  </ScrollArea>
                )}
                <div className="mt-3 text-xs text-neutral-500">
                  Nota: “Limpiar lista” borra solo la vista. “Reiniciar” permite que todos los países vuelvan a salir.
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  )
}
