import { useEffect, useState } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import type { Map as LeafletMap } from 'leaflet'
import { ApiError } from '../api/client'
import { endpoints } from '../api/endpoints'
import type { Center, LatLng } from '../api/types'

import '../leafletIcon'

function LocationPicker({
  value,
  onChange,
  center,
}: {
  value: LatLng
  onChange: (next: LatLng) => void
  center: LatLng
}) {
  const [map, setMap] = useState<LeafletMap | null>(null)

  function SearchControl({
    onPick,
    map,
  }: {
    onPick: (next: LatLng) => void
    map: LeafletMap | null
  }) {
    const [query, setQuery] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    async function go() {
      const q = query.trim()
      if (!q) return

      setError('')
      setLoading(true)
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
        const res = await fetch(url, {
          headers: { Accept: 'application/json' },
        })
        if (!res.ok) {
          setError('Falha ao buscar endereço')
          return
        }
        const data = (await res.json()) as Array<{ lat: string; lon: string }>
        const first = data?.[0]
        if (!first) {
          setError('Endereço não encontrado')
          return
        }
        const lat = Number(first.lat)
        const lng = Number(first.lon)
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          setError('Endereço inválido')
          return
        }

        const next = { lat, lng }
        onPick(next)
        if (map) {
          map.setView([lat, lng], Math.max(map.getZoom(), 17))
        }
      } catch {
        setError('Falha ao buscar endereço')
      } finally {
        setLoading(false)
      }
    }

    return (
      <div className="space-y-2">
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <input
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
            placeholder="Buscar endereço (ex: Av Paulista, 1000, São Paulo)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                go()
              }
            }}
          />
          <button
            className="rounded border border-gray-300 px-3 py-2 text-sm disabled:opacity-60"
            type="button"
            onClick={go}
            disabled={loading}
          >
            {loading ? 'Buscando…' : 'Ir'}
          </button>
        </div>

        {error ? <div className="text-xs text-red-700">{error}</div> : null}
      </div>
    )
  }

  function ClickHandler() {
    useMapEvents({
      click(e) {
        onChange({ lat: e.latlng.lat, lng: e.latlng.lng })
      },
    })
    return null
  }

  function MapBridge({ onMap }: { onMap: (m: LeafletMap) => void }) {
    const map = useMap()
    useEffect(() => {
      onMap(map)
    }, [map, onMap])
    return null
  }

  return (
    <div className="space-y-2">
      <div className="h-[320px] overflow-hidden rounded border border-gray-200">
        <MapContainer
          center={[center.lat, center.lng]}
          zoom={16}
          style={{ height: '100%', width: '100%' }}
        >
          <MapBridge onMap={setMap} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <ClickHandler />
          <Marker
            position={[value.lat, value.lng]}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const marker = e.target as { getLatLng: () => { lat: number; lng: number } }
                const p = marker.getLatLng()
                onChange({ lat: p.lat, lng: p.lng })
              },
            }}
          />
        </MapContainer>
      </div>

      <SearchControl onPick={onChange} map={map} />

      <div className="text-xs text-gray-600">
        Local selecionado: {value.lat.toFixed(6)}, {value.lng.toFixed(6)}
      </div>
      <div className="text-xs text-gray-600">
        Dica: clique no mapa ou arraste o marcador para ajustar.
      </div>
    </div>
  )
}

export function CenterPage() {
  const [form, setForm] = useState<Center>({
    address: '',
    location: { lat: -23.5505, lng: -46.6333 },
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    async function load() {
      setError('')
      try {
        const data = await endpoints.center.get()
        setForm(data)
      } catch (e) {
        if (e instanceof ApiError) setError(e.message)
        else setError('Falha ao carregar centro')
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  async function onSave() {
    setError('')
    setSaved(false)
    try {
      if (!Number.isFinite(form.location.lat) || !Number.isFinite(form.location.lng)) {
        setError('Localização inválida')
        return
      }

      await endpoints.center.set(form)
      setSaved(true)
    } catch (e) {
      if (e instanceof ApiError) setError(e.message)
      else setError('Falha ao salvar centro')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Centro de distribuição</h1>
        <p className="text-sm text-gray-600">
          Ponto fixo de saída e retorno das entregas.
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
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 sm:col-span-2">
                <div className="text-sm text-gray-700">Endereço (rua, número, cidade — opcional)</div>
                <input
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  value={form.address ?? ''}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </label>

              <div className="space-y-1 sm:col-span-2">
                <div className="text-sm text-gray-700">Localização (clique no mapa)</div>
                <LocationPicker
                  center={form.location}
                  value={form.location}
                  onChange={(loc) => setForm({ ...form, location: loc })}
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                className="rounded bg-gray-900 px-3 py-2 text-sm font-medium text-white"
                type="button"
                onClick={onSave}
              >
                Salvar
              </button>
              {saved ? (
                <span className="text-sm text-green-700">Salvo.</span>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  )
}
