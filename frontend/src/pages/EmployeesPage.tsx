import { useEffect, useMemo, useState } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import type { Map as LeafletMap } from 'leaflet'
import { ApiError } from '../api/client'
import { endpoints } from '../api/endpoints'
import type { Center, Employee, EmployeeCreate, LatLng } from '../api/types'

import '../leafletIcon'

const emptyForm: EmployeeCreate = {
  name: '',
  address: '',
  location: { lat: -23.5505, lng: -46.6333 },
}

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
      <div className="h-[260px] overflow-hidden rounded border border-gray-200">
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

export function EmployeesPage() {
  const [items, setItems] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [center, setCenter] = useState<Center | null>(null)

  const [createForm, setCreateForm] = useState<EmployeeCreate>(emptyForm)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<EmployeeCreate>(emptyForm)

  const sorted = useMemo(
    () => [...items].sort((a, b) => a.name.localeCompare(b.name)),
    [items],
  )

  async function refresh() {
    setError('')
    try {
      const data = await endpoints.employees.list()
      setItems(data)
    } catch (e) {
      if (e instanceof ApiError) setError(e.message)
      else setError('Falha ao carregar funcionários')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  useEffect(() => {
    async function loadCenter() {
      try {
        const data = await endpoints.center.get()
        setCenter(data)
      } catch {
        // optional: leave null
      }
    }

    loadCenter()
  }, [])

  async function onCreate() {
    setError('')
    try {
      if (!createForm.name.trim()) {
        setError('Nome é obrigatório')
        return
      }

      if (!Number.isFinite(createForm.location.lat) || !Number.isFinite(createForm.location.lng)) {
        setError('Localização inválida')
        return
      }

      await endpoints.employees.create(createForm)
      setCreateForm(emptyForm)
      await refresh()
    } catch (e) {
      if (e instanceof ApiError) setError(e.message)
      else setError('Falha ao criar funcionário')
    }
  }

  function startEdit(emp: Employee) {
    setEditingId(emp.id)
    setEditForm({
      name: emp.name,
      address: emp.address ?? '',
      location: { ...emp.location },
    })
  }

  async function saveEdit() {
    if (!editingId) return
    setError('')
    try {
      if (!editForm.name.trim()) {
        setError('Nome é obrigatório')
        return
      }

      if (!Number.isFinite(editForm.location.lat) || !Number.isFinite(editForm.location.lng)) {
        setError('Localização inválida')
        return
      }

      await endpoints.employees.update(editingId, editForm)
      setEditingId(null)
      await refresh()
    } catch (e) {
      if (e instanceof ApiError) setError(e.message)
      else setError('Falha ao atualizar funcionário')
    }
  }

  const defaultMapCenter: LatLng = useMemo(() => {
    if (center) return center.location
    return emptyForm.location
  }, [center])

  async function remove(id: string) {
    setError('')
    try {
      await endpoints.employees.delete(id)
      await refresh()
    } catch (e) {
      if (e instanceof ApiError) setError(e.message)
      else setError('Falha ao remover funcionário')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Funcionários</h1>
        <p className="text-sm text-gray-600">
          Cadastre os pontos de entrega
        </p>
      </div>

      {error ? (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <section className="rounded border border-gray-200 p-4">
        <h2 className="text-lg font-medium">Novo funcionário</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <div className="text-sm text-gray-700">Nome</div>
            <input
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
            />
          </label>
          <label className="space-y-1">
            <div className="text-sm text-gray-700">Endereço (rua, número, cidade — opcional)</div>
            <input
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
              value={createForm.address ?? ''}
              onChange={(e) =>
                setCreateForm({ ...createForm, address: e.target.value })
              }
            />
          </label>

          <div className="space-y-1 sm:col-span-2">
            <div className="text-sm text-gray-700">Localização (clique no mapa)</div>
            <LocationPicker
              center={defaultMapCenter}
              value={createForm.location}
              onChange={(loc) => setCreateForm({ ...createForm, location: loc })}
            />
          </div>
        </div>
        <div className="mt-4">
          <button
            className="rounded bg-gray-900 px-3 py-2 text-sm font-medium text-white"
            onClick={onCreate}
            type="button"
          >
            Cadastrar
          </button>
        </div>
      </section>

      <section className="rounded border border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">Cadastrados</h2>
          <button
            className="rounded border border-gray-300 px-3 py-2 text-sm"
            type="button"
            onClick={refresh}
          >
            Recarregar
          </button>
        </div>

        {loading ? <div className="mt-3 text-sm">Carregando…</div> : null}

        {!loading && sorted.length === 0 ? (
          <div className="mt-3 text-sm text-gray-600">
            Nenhum funcionário cadastrado.
          </div>
        ) : null}

        <ul className="mt-3 divide-y divide-gray-200">
          {sorted.map((emp) => (
            <li key={emp.id} className="py-3">
              {editingId === emp.id ? (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1">
                      <div className="text-sm text-gray-700">Nome</div>
                      <input
                        className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                        value={editForm.name}
                        onChange={(e) =>
                          setEditForm({ ...editForm, name: e.target.value })
                        }
                      />
                    </label>
                    <label className="space-y-1">
                      <div className="text-sm text-gray-700">Endereço</div>
                      <input
                        className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                        value={editForm.address ?? ''}
                        onChange={(e) =>
                          setEditForm({ ...editForm, address: e.target.value })
                        }
                      />
                    </label>

                    <div className="space-y-1 sm:col-span-2">
                      <div className="text-sm text-gray-700">Localização (clique no mapa)</div>
                      <LocationPicker
                        center={editForm.location}
                        value={editForm.location}
                        onChange={(loc) =>
                          setEditForm({ ...editForm, location: loc })
                        }
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      className="rounded bg-gray-900 px-3 py-2 text-sm font-medium text-white"
                      type="button"
                      onClick={saveEdit}
                    >
                      Salvar
                    </button>
                    <button
                      className="rounded border border-gray-300 px-3 py-2 text-sm"
                      type="button"
                      onClick={() => setEditingId(null)}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-medium">{emp.name}</div>
                    <div className="text-sm text-gray-600">
                      {emp.address ? `${emp.address} · ` : ''}
                      {emp.location.lat.toFixed(5)}, {emp.location.lng.toFixed(5)}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      className="rounded border border-gray-300 px-3 py-2 text-sm"
                      type="button"
                      onClick={() => startEdit(emp)}
                    >
                      Editar
                    </button>
                    <button
                      className="rounded border border-red-300 px-3 py-2 text-sm text-red-700"
                      type="button"
                      onClick={() => remove(emp.id)}
                    >
                      Remover
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
