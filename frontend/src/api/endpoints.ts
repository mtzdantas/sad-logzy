import { api } from './client'
import type {
  Center,
  Employee,
  EmployeeCreate,
  RouteComputeResponse,
  TodayDeliveries,
} from './types'

export const endpoints = {
  health: () => api<{ status: string }>('/health'),

  employees: {
    list: () => api<Employee[]>('/api/employees'),
    create: (payload: EmployeeCreate) =>
      api<Employee>('/api/employees', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id: string, payload: EmployeeCreate) =>
      api<Employee>(`/api/employees/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    delete: (id: string) => api<void>(`/api/employees/${id}`, { method: 'DELETE' }),
  },

  center: {
    get: () => api<Center>('/api/center'),
    set: (payload: Center) => api<Center>('/api/center', { method: 'PUT', body: JSON.stringify(payload) }),
  },

  deliveries: {
    getToday: () => api<TodayDeliveries>('/api/deliveries/today'),
    setToday: (payload: TodayDeliveries) =>
      api<TodayDeliveries>('/api/deliveries/today', { method: 'PUT', body: JSON.stringify(payload) }),
  },

  route: {
    compute: (employeeIds?: string[]) =>
      api<RouteComputeResponse>('/api/route/compute', {
        method: 'POST',
        body: JSON.stringify({ employee_ids: employeeIds ?? null }),
      }),
  },
}
