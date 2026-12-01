"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import "leaflet/dist/leaflet.css";

const WASHINGTON_DC: [number, number] = [38.9072, -77.0369];
const TILE_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";

const CENTER_KEY = "citizai-map-center";

type AlertPulse = { id: number; x: number; y: number };

// Start from the last place we showed so returning visitors see no movement at all.
function savedCenter(): [number, number] {
  try {
    const value = JSON.parse(localStorage.getItem(CENTER_KEY) ?? "null");
    if (Array.isArray(value) && value.length === 2 && value.every((n) => typeof n === "number" && Number.isFinite(n))) {
      return value as [number, number];
    }
  } catch {
    // Storage can be unavailable (private mode); fall back to Washington, D.C.
  }
  return WASHINGTON_DC;
}

function reducedMotion() {
  return document.documentElement.dataset.reduceMotion === "true" ||
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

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
    let coordinates = savedCenter();

    // Glide to the reader's location instead of jumping: a gentle pan nearby,
    // a slow fly (out, across, back in) when the location is far away.
    const moveTo = (target: [number, number]) => {
      if (!map) return;
      const from = map.getCenter();
      const meters = from.distanceTo(target);
      if (meters < 50) return;
      if (reducedMotion()) {
        map.setView(target, 13, { animate: false });
      } else if (meters > 150_000) {
        map.flyTo(target, 13, { duration: 3.2, easeLinearity: 0.2 });
      } else {
        map.panTo(target, { animate: true, duration: 1.8, easeLinearity: 0.2 });
      }
    };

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
        fadeAnimation: true,
      }).setView(coordinates, 13);
      L.tileLayer(TILE_URL, { maxZoom: 19, keepBuffer: 4 }).addTo(map);
      // Location may have arrived before the map finished loading.
      if (located) moveTo(located);
    }).catch((error: unknown) => {
      if (!cancelled) console.error("Unable to load the location background map:", error);
    });

    let located: [number, number] | undefined;
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (cancelled) return;
          located = [coords.latitude, coords.longitude];
          try { localStorage.setItem(CENTER_KEY, JSON.stringify(located)); } catch { /* optional */ }
          moveTo(located);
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