import { NavLink, Outlet } from 'react-router-dom'

const linkBase =
  'rounded px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100'

const linkActive = 'bg-gray-100 text-gray-900'

export function AppLayout() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="border-b border-gray-200">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="font-semibold">Logzy</div>
          <nav className="flex gap-2">
            <NavLink
              to="/"
              className={({ isActive }) =>
                `${linkBase} ${isActive ? linkActive : ''}`
              }
              end
            >
              Início
            </NavLink>
            <NavLink
              to="/funcionarios"
              className={({ isActive }) =>
                `${linkBase} ${isActive ? linkActive : ''}`
              }
            >
              Funcionários
            </NavLink>
            <NavLink
              to="/centro"
              className={({ isActive }) =>
                `${linkBase} ${isActive ? linkActive : ''}`
              }
            >
              Centro
            </NavLink>
            <NavLink
              to="/entregas"
              className={({ isActive }) =>
                `${linkBase} ${isActive ? linkActive : ''}`
              }
            >
              Entregas do dia
            </NavLink>
            <NavLink
              to="/rota"
              className={({ isActive }) =>
                `${linkBase} ${isActive ? linkActive : ''}`
              }
            >
              Rota
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
