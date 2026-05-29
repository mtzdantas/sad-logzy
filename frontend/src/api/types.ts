export type LatLng = {
  lat: number
  lng: number
}

export type Employee = {
  id: string
  name: string
  address?: string
  location: LatLng
}

export type EmployeeCreate = {
  name: string
  address?: string
  location: LatLng
}

export type Center = {
  address?: string
  location: LatLng
}

export type TodayDeliveries = {
  employee_ids: string[]
}

export type RouteStop = {
  id: string
  name: string
  location: LatLng
}

export type RouteComputeResponse = {
  stops: RouteStop[]
  polyline: LatLng[]
  total_distance_km: number
  estimated_time_min: number
}
