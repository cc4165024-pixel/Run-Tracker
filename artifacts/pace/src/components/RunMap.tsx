import { useEffect, useRef } from "react";

interface Props {
  coordinates: [number, number][];
  className?: string;
  height?: number;
}

export default function RunMap({ coordinates, className = "", height = 300 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current || coordinates.length < 2) return;

    import("leaflet").then((L) => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const map = L.map(containerRef.current!, {
        zoomControl: true,
        scrollWheelZoom: false,
        dragging: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
        maxZoom: 18,
      }).addTo(map);

      const polyline = L.polyline(coordinates, {
        color: "#CAFF00",
        weight: 4,
        opacity: 0.9,
      }).addTo(map);

      // Start/end markers
      const startIcon = L.divIcon({
        className: "",
        html: '<div style="width:12px;height:12px;background:#CAFF00;border:2px solid #000;border-radius:50%;"></div>',
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      });
      const endIcon = L.divIcon({
        className: "",
        html: '<div style="width:12px;height:12px;background:#000;border:2px solid #CAFF00;border-radius:50%;"></div>',
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      });

      L.marker(coordinates[0], { icon: startIcon }).addTo(map);
      L.marker(coordinates[coordinates.length - 1], { icon: endIcon }).addTo(map);

      map.fitBounds(polyline.getBounds(), { padding: [20, 20] });
      mapRef.current = map;
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [coordinates]);

  if (coordinates.length < 2) {
    return (
      <div
        className={`bg-muted rounded-2xl flex items-center justify-center ${className}`}
        style={{ height }}
      >
        <span className="text-muted-foreground text-sm">No route data</span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`rounded-2xl overflow-hidden ${className}`}
      style={{ height }}
    />
  );
}
