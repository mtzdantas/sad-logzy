import { useState } from 'react'
import { ApiError } from '../api/client'
import { endpoints } from '../api/endpoints'

export function HomePage() {
  const [status, setStatus] = useState<string>('')
  const [error, setError] = useState<string>('')

  async function checkHealth() {
    setError('')
    setStatus('')
    try {
      const res = await endpoints.health()
      setStatus(res.status)
    } catch (e) {
      if (e instanceof ApiError) setError(e.message)
      else setError('Falha ao conectar na API')
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Sistema de roteirização (Logzy)</h1>
      <p className="text-gray-700">
        Cadastre o centro de distribuição e os funcionários, selecione as entregas
        do dia e gere a rota otimizada.
      </p>

      <div className="rounded border border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <button
            className="rounded bg-gray-900 px-3 py-2 text-sm font-medium text-white"
            onClick={checkHealth}
            type="button"
          >
            Testar conexão com API
          </button>
          {status ? (
            <span className="text-sm text-green-700">API OK: {status}</span>
          ) : null}
          {error ? (
            <span className="text-sm text-red-700">Erro: {error}</span>
          ) : null}
        </div>
        <p className="mt-2 text-sm text-gray-600">
          Dica: se estiver rodando via Docker, use `docker compose up --build`.
        </p>
      </div>
    </div>
  )
}
