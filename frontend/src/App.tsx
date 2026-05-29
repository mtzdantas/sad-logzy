import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from './layout/AppLayout'
import { CenterPage } from './pages/CenterPage'
import { DeliveriesPage } from './pages/DeliveriesPage'
import { EmployeesPage } from './pages/EmployeesPage'
import { HomePage } from './pages/HomePage'
import { RoutePage } from './pages/RoutePage'

function NotFound() {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">Página não encontrada</h1>
      <p className="text-sm text-gray-600">Verifique a URL.</p>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/funcionarios" element={<EmployeesPage />} />
          <Route path="/centro" element={<CenterPage />} />
          <Route path="/entregas" element={<DeliveriesPage />} />
          <Route path="/rota" element={<RoutePage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
