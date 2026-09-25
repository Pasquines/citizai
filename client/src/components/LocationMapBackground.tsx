"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import "leaflet/dist/leaflet.css";

const WASHINGTON_DC: [number, number] = [38.9072, -77.0369];
const TILE_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

export default function LocationMapBackground() {
  const mapElement = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | undefined;
    let coordinates = WASHINGTON_DC;

    // Raster imagery has no labels, works without WebGL, and stays in a flat 2D map.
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
      }).setView(coordinates, 11);
      L.tileLayer(TILE_URL, { maxZoom: 19 }).addTo(map);
    }).catch((error: unknown) => {
      if (!cancelled) console.error("Unable to load the location background map:", error);
    });

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (cancelled) return;
          coordinates = [coords.latitude, coords.longitude];
          map?.setView(coordinates, 11, { animate: false });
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
        className="absolute inset-0 [mask-image:radial-gradient(circle_400px_at_var(--spotlight-x)_var(--spotlight-y),black_0%,transparent_100%)]"
        style={maskPosition}
      >
        <div ref={mapElement} className="absolute inset-0 grayscale brightness-150 opacity-10" />
      </div>
    </div>
  );
}