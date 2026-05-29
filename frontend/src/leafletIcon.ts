import * as L from 'leaflet'

// Fix default marker icons when bundling with Vite
// https://github.com/Leaflet/Leaflet/issues/4968
import icon2xUrl from 'leaflet/dist/images/marker-icon-2x.png?url'
import iconUrl from 'leaflet/dist/images/marker-icon.png?url'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png?url'

// Leaflet's Icon.Default tries to detect an image base path from CSS and
// prefixes it to iconUrl/shadowUrl. In Vite this can lead to duplicated paths.
// Removing the override makes Leaflet use the URLs we provide directly.
// https://github.com/Leaflet/Leaflet/issues/4968
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl

L.Icon.Default.mergeOptions({
  iconRetinaUrl: icon2xUrl,
  iconUrl,
  shadowUrl,
})
