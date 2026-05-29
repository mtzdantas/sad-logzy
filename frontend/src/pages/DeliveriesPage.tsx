import { useEffect, useMemo, useState } from 'react'
import { ApiError } from '../api/client'
import { endpoints } from '../api/endpoints'
import type { Employee } from '../api/types'

export function DeliveriesPage() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const sorted = useMemo(
    () => [...employees].sort((a, b) => a.name.localeCompare(b.name)),
    [employees],
  )

  useEffect(() => {
    async function load() {
      setError('')
      setSaved(false)
      try {
        const [emps, today] = await Promise.all([
          endpoints.employees.list(),
          endpoints.deliveries.getToday(),
        ])
        setEmployees(emps)
        setSelected(new Set(today.employee_ids))
      } catch (e) {
        if (e instanceof ApiError) setError(e.message)
        else setError('Falha ao carregar entregas do dia')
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
      await endpoints.deliveries.setToday({ employee_ids: Array.from(selected) })
      setSaved(true)
    } catch (e) {
      if (e instanceof ApiError) setError(e.message)
      else setError('Falha ao salvar seleção')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Entregas do dia</h1>
        <p className="text-sm text-gray-600">
          Selecione quais funcionários receberão mercadorias hoje.
        </p>
      </div>

      {error ? (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <section className="rounded border border-gray-200 p-4">
        {loading ? <div className="text-sm">Carregando…</div> : null}

        {!loading && sorted.length === 0 ? (
          <div className="text-sm text-gray-600">
            Cadastre funcionários primeiro.
          </div>
        ) : null}

        {!loading && sorted.length > 0 ? (
          <div className="space-y-4">
            <ul className="divide-y divide-gray-200">
              {sorted.map((emp) => (
                <li key={emp.id} className="flex items-center gap-3 py-2">
                  <input
                    type="checkbox"
                    checked={selected.has(emp.id)}
                    onChange={(e) => {
                      const next = new Set(selected)
                      if (e.target.checked) next.add(emp.id)
                      else next.delete(emp.id)
                      setSelected(next)
                    }}
                  />
                  <div>
                    <div className="text-sm font-medium">{emp.name}</div>
                    <div className="text-xs text-gray-600">
                      {emp.location.lat.toFixed(5)}, {emp.location.lng.toFixed(5)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-3">
              <button
                className="rounded bg-gray-900 px-3 py-2 text-sm font-medium text-white"
                type="button"
                onClick={onSave}
              >
                Salvar seleção
              </button>
              {saved ? (
                <span className="text-sm text-green-700">Salvo.</span>
              ) : null}
              <span className="text-sm text-gray-600">
                Selecionados: {selected.size}
              </span>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  )
}
