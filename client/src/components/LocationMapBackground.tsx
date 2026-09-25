"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import "leaflet/dist/leaflet.css";

const WASHINGTON_DC: [number, number] = [38.9072, -77.0369];
const TILE_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";

type AlertPulse = { id: number; x: number; y: number };

export default function LocationMapBackground() {
  const mapElement = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [alerts, setAlerts] = useState<AlertPulse[]>([
    { id: 0, x: 19, y: 32 },
    { id: 1, x: 81, y: 61 },
  ]);

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | undefined;
    let coordinates = WASHINGTON_DC;

    // This raster base emphasizes roads without the separate reference-label layer.
    void import("leaflet").then((leaflet) => {
      if (cancelled || !mapElement.current) return;
      const L = leaflet.default;
      map = L.map(mapElement.current, {
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        scrollWheelZoom: false,
        touchZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
        zoomAnimation: false,
      }).setView(coordinates, 13);
      L.tileLayer(TILE_URL, { maxZoom: 19 }).addTo(map);
    }).catch((error: unknown) => {
      if (!cancelled) console.error("Unable to load the location background map:", error);
    });

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (cancelled) return;
          coordinates = [coords.latitude, coords.longitude];
          map?.setView(coordinates, 13, { animate: false });
        },
        () => {
          // Keep the Washington, D.C. fallback if location is denied or unavailable.
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
      );
    }

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let nextId = 2;
    const interval = window.setInterval(() => {
      // Keep decorative activity near the sides, away from the hero's text.
      const onLeft = Math.random() < 0.5;
      const x = onLeft ? 10 + Math.random() * 20 : 70 + Math.random() * 20;
      const y = 20 + Math.random() * 58;
      setAlerts((current) => [...current.slice(-3), { id: nextId++, x, y }]);
    }, 1800);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    setCursor({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    let frame: number | undefined;

    const onMouseMove = (event: MouseEvent) => {
      const { clientX, clientY } = event;
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setCursor({ x: clientX, y: clientY }));
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, []);

  const maskPosition = {
    "--spotlight-x": `${cursor.x}px`,
    "--spotlight-y": `${cursor.y}px`,
  } as CSSProperties;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[-1] overflow-hidden shadow-none">
      <div
        className="absolute inset-0 [mask-image:radial-gradient(circle_400px_at_var(--spotlight-x)_var(--spotlight-y),black_0%,black_60%,transparent_100%)]"
        style={maskPosition}
      >
        <div ref={mapElement} className="location-map-tilt opacity-[.18] [filter:grayscale(1)_brightness(.5)_contrast(8)_invert(1)]" />
      </div>
      {alerts.map(({ id, x, y }) => (
        <span key={id} className="location-map-alert" style={{ left: `${x}%`, top: `${y}%` }}>
          <span className="location-map-alert-dot" />
        </span>
      ))}
    </div>
  );
}