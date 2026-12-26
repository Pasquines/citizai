import { useEffect, useRef } from "react"
import "leaflet/dist/leaflet.css"

// The areas NWS maps for active warnings, on OpenStreetMap. Supplementary: the alert list
// above the map says the same in words. Loaded only when a reader asks to see the map.

export type AlertArea = { id: string; event: string; severity: string; geometry: { type: "Polygon" | "MultiPolygon"; coordinates: unknown } }

const SEVERE = new Set(["Extreme", "Severe"])
const reducedMotion = () => document.documentElement.dataset.reduceMotion === "true" || !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

export default function AlertsMap({ areas, label }: { areas: AlertArea[]; label: string }) {
  const element = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let cancelled = false
    let map: import("leaflet").Map | undefined
    void import("leaflet").then(leaflet => {
      if (cancelled || !element.current) return
      const L = leaflet.default
      const still = reducedMotion()
      map = L.map(element.current, { zoomAnimation: !still, fadeAnimation: !still, markerZoomAnimation: !still, scrollWheelZoom: false })
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map)
      const layer = L.geoJSON(areas.map(area => ({ type: "Feature", properties: area, geometry: area.geometry })) as any, {
        style: feature => {
          const color = SEVERE.has(feature?.properties?.severity) ? "#B31942" : "#0A3161"
          return { color, weight: 2, fillColor: color, fillOpacity: 0.18 }
        },
        onEachFeature: (feature, polygon) => polygon.bindTooltip(String(feature.properties.event), { sticky: true }),
      }).addTo(map)
      const bounds = layer.getBounds()
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [16, 16], animate: false })
    }).catch(error => { if (!cancelled) console.error("Unable to load the alerts map:", error) })
    return () => { cancelled = true; map?.remove() }
  }, [areas])
  return <div ref={element} role="region" aria-label={label} className="h-64 w-full overflow-hidden rounded-md border border-[#0A3161]/20 sm:h-80" data-testid="alerts-map" />
}
