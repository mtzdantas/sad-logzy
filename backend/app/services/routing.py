from __future__ import annotations

import heapq
import json
import math
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass

from app.api.schemas import Center, Employee, LatLng, RouteComputeResponse, RouteStop


def haversine_km(a: LatLng, b: LatLng) -> float:
    # Earth radius (km)
    r = 6371.0088
    lat1 = math.radians(a.lat)
    lon1 = math.radians(a.lng)
    lat2 = math.radians(b.lat)
    lon2 = math.radians(b.lng)

    dlat = lat2 - lat1
    dlon = lon2 - lon1
    sin_dlat = math.sin(dlat / 2)
    sin_dlon = math.sin(dlon / 2)
    h = sin_dlat * sin_dlat + math.cos(lat1) * math.cos(lat2) * sin_dlon * sin_dlon
    return 2 * r * math.asin(min(1.0, math.sqrt(h)))


@dataclass(frozen=True)
class Graph:
    # adjacency list: node_id -> list[(neighbor_id, weight_km)]
    adj: dict[str, list[tuple[str, float]]]


def build_sparse_graph(nodes: dict[str, LatLng], k_neighbors: int = 5) -> Graph:
    adj: dict[str, list[tuple[str, float]]] = {node_id: [] for node_id in nodes}
    ids = list(nodes.keys())
    for node_id in ids:
        here = nodes[node_id]
        others = []
        for other_id in ids:
            if other_id == node_id:
                continue
            dist = haversine_km(here, nodes[other_id])
            others.append((other_id, dist))
        others.sort(key=lambda x: x[1])
        for other_id, dist in others[: max(1, min(k_neighbors, len(others)))]:
            adj[node_id].append((other_id, dist))
            adj[other_id].append((node_id, dist))
    # de-dup edges
    for node_id in list(adj.keys()):
        seen: dict[str, float] = {}
        for neighbor_id, w in adj[node_id]:
            seen[neighbor_id] = min(w, seen.get(neighbor_id, float("inf")))
        adj[node_id] = [(nid, w) for nid, w in seen.items()]
    return Graph(adj=adj)


def dijkstra_all(graph: Graph, start: str) -> dict[str, float]:
    dist: dict[str, float] = {start: 0.0}
    pq: list[tuple[float, str]] = [(0.0, start)]

    while pq:
        d, u = heapq.heappop(pq)
        if d != dist.get(u):
            continue
        for v, w in graph.adj.get(u, []):
            nd = d + w
            if nd < dist.get(v, float("inf")):
                dist[v] = nd
                heapq.heappush(pq, (nd, v))

    return dist


def tsp_nearest_neighbor(distance: dict[tuple[str, str], float], start: str, targets: list[str]) -> list[str]:
    remaining = set(targets)
    route = [start]
    current = start

    while remaining:
        next_id = min(remaining, key=lambda t: distance[(current, t)])
        remaining.remove(next_id)
        route.append(next_id)
        current = next_id

    route.append(start)
    return route


def _osrm_route(osrm_url: str, points: list[LatLng]) -> tuple[list[LatLng], float, float] | None:
    if len(points) < 2:
        return None

    coords = ";".join(f"{p.lng},{p.lat}" for p in points)
    query = urllib.parse.urlencode(
        {
            "overview": "full",
            "geometries": "geojson",
        }
    )
    url = osrm_url.rstrip("/") + f"/route/v1/driving/{coords}?{query}"

    try:
        req = urllib.request.Request(url, headers={"Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=8) as res:
            payload = json.loads(res.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
        return None

    routes = payload.get("routes")
    if not routes:
        return None

    r0 = routes[0]
    distance_m = float(r0.get("distance", 0.0))
    duration_s = float(r0.get("duration", 0.0))
    geometry = r0.get("geometry")
    coords_list = geometry.get("coordinates") if isinstance(geometry, dict) else None
    if not isinstance(coords_list, list) or not coords_list:
        return None

    polyline = [LatLng(lat=float(lat), lng=float(lng)) for (lng, lat) in coords_list]
    total_distance_km = distance_m / 1000.0
    estimated_time_min = duration_s / 60.0
    return polyline, total_distance_km, estimated_time_min


def compute_route(center: Center, employees: list[Employee], osrm_url: str | None = None) -> RouteComputeResponse:
    center_id = "center"

    nodes: dict[str, LatLng] = {center_id: center.location}
    for emp in employees:
        nodes[emp.id] = emp.location

    graph = build_sparse_graph(nodes)

    # all-pairs distances via Dijkstra
    dist_matrix: dict[tuple[str, str], float] = {}
    for node_id in nodes:
        dists = dijkstra_all(graph, start=node_id)
        for other_id in nodes:
            dist_matrix[(node_id, other_id)] = dists.get(other_id, float("inf"))

    emp_ids = [e.id for e in employees]
    order = tsp_nearest_neighbor(dist_matrix, start=center_id, targets=emp_ids)

    stops: list[RouteStop] = []
    for node_id in order:
        if node_id == center_id:
            stops.append(RouteStop(id=center_id, name="Centro de distribuição", location=center.location))
        else:
            emp = next(e for e in employees if e.id == node_id)
            stops.append(RouteStop(id=emp.id, name=emp.name, location=emp.location))

    total_distance = 0.0
    for a, b in zip(order, order[1:]):
        total_distance += dist_matrix[(a, b)]

    # crude estimate: 30 km/h
    estimated_time_min = (total_distance / 30.0) * 60.0 if total_distance != float("inf") else 0.0

    polyline = [nodes[node_id] for node_id in order]

    # Optional: use OSRM to get road-based geometry + distance/time.
    if osrm_url:
        osrm_points = polyline
        osrm = _osrm_route(osrm_url=osrm_url, points=osrm_points)
        if osrm is not None:
            osrm_polyline, osrm_distance_km, osrm_time_min = osrm
            polyline = osrm_polyline
            total_distance = osrm_distance_km
            estimated_time_min = osrm_time_min

    return RouteComputeResponse(
        stops=stops,
        polyline=polyline,
        total_distance_km=round(total_distance, 3) if total_distance != float("inf") else 0.0,
        estimated_time_min=round(estimated_time_min, 1),
    )
