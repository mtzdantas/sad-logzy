import { useEffect, useMemo, useState } from 'react'
import { MapContainer, Marker, Polyline, Popup, TileLayer } from 'react-leaflet'
import { ApiError } from '../api/client'
import { endpoints } from '../api/endpoints'
import type { Center, RouteComputeResponse } from '../api/types'

import '../leafletIcon'

export function RoutePage() {
  const [center, setCenter] = useState<Center | null>(null)
  const [route, setRoute] = useState<RouteComputeResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [computing, setComputing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      setError('')
      try {
        const data = await endpoints.center.get()
        setCenter(data)
      } catch (e) {
        if (e instanceof ApiError) setError(e.message)
        else setError('Falha ao carregar centro')
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  async function compute() {
    setError('')
    setComputing(true)
    try {
      const data = await endpoints.route.compute()
      setRoute(data)
    } catch (e) {
      if (e instanceof ApiError) setError(e.message)
      else setError('Falha ao calcular rota')
    } finally {
      setComputing(false)
    }
  }

  const mapCenter: [number, number] = useMemo(() => {
    if (route?.polyline?.length) {
      const p = route.polyline[0]
      return [p.lat, p.lng]
    }
    if (center) return [center.location.lat, center.location.lng]
    return [-23.5505, -46.6333]
  }, [center, route])

  const polyline: [number, number][] = useMemo(() => {
    if (!route?.polyline) return []
    return route.polyline.map((p) => [p.lat, p.lng])
  }, [route])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Rota</h1>
        <p className="text-sm text-gray-600">
          Gera a melhor ordem de visitas com Dijkstra (distâncias no grafo) e uma
          heurística de TSP (vizinho mais próximo).
        </p>
      </div>

      {error ? (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <section className="rounded border border-gray-200 p-4">
        {loading ? <div className="text-sm">Carregando…</div> : null}

        {!loading ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-gray-700">
              Centro: {center?.address ? center.address : 'não informado'}
            </div>
            <button
              className="rounded bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
              type="button"
              onClick={compute}
              disabled={computing}
            >
              {computing ? 'Calculando…' : 'Gerar rota'}
            </button>
          </div>
        ) : null}

        {route ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded border border-gray-200 p-3">
              <div className="text-xs text-gray-600">Distância</div>
              <div className="text-lg font-semibold">
                {route.total_distance_km.toFixed(2)} km
              </div>
            </div>
            <div className="rounded border border-gray-200 p-3">
              <div className="text-xs text-gray-600">Tempo estimado</div>
              <div className="text-lg font-semibold">
                {route.estimated_time_min.toFixed(0)} min
              </div>
            </div>
            <div className="rounded border border-gray-200 p-3">
              <div className="text-xs text-gray-600">Paradas</div>
              <div className="text-lg font-semibold">{route.stops.length}</div>
            </div>
          </div>
        ) : null}
      </section>

      <section className="rounded border border-gray-200 p-4">
        <div className="h-[520px] overflow-hidden rounded">
          <MapContainer center={mapCenter} zoom={12} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {route?.stops?.map((s) => (
              <Marker key={s.id + s.name} position={[s.location.lat, s.location.lng]}>
                <Popup>
                  <div className="text-sm font-medium">{s.name}</div>
                  <div className="text-xs text-gray-600">
                    {s.location.lat.toFixed(5)}, {s.location.lng.toFixed(5)}
                  </div>
                </Popup>
              </Marker>
            ))}

            {polyline.length >= 2 ? (
              <Polyline positions={polyline} />
            ) : null}
          </MapContainer>
        </div>

        {route ? (
          <div className="mt-4">
            <h2 className="text-lg font-medium">Ordem de visitas</h2>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-gray-800">
              {route.stops.map((s) => (
                <li key={`${s.id}-${s.name}`}>{s.name}</li>
              ))}
            </ol>
          </div>
        ) : (
          <div className="mt-3 text-sm text-gray-600">
            Gere a rota para visualizar o trajeto no mapa.
          </div>
        )}
      </section>
    </div>
  )
}
