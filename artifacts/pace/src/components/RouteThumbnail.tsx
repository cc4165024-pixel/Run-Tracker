interface Props {
  coordinates?: [number, number][];
  color?: string;
  size?: number;
}

export default function RouteThumbnail({ coordinates, color = "#CAFF00", size = 48 }: Props) {
  if (!coordinates || coordinates.length < 2) {
    return (
      <div
        className="rounded-xl bg-muted flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <svg width={size * 0.6} height={size * 0.4} viewBox="0 0 30 20">
          <path
            d="M2 18 Q8 4 15 10 Q22 16 28 2"
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  // Normalize coords to SVG viewport
  const lats = coordinates.map(c => c[0]);
  const lngs = coordinates.map(c => c[1]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const latRange = maxLat - minLat || 0.001;
  const lngRange = maxLng - minLng || 0.001;
  const pad = 4;
  const w = size - pad * 2;
  const h = size - pad * 2;

  const points = coordinates.map(([lat, lng]) => {
    const x = ((lng - minLng) / lngRange) * w + pad;
    const y = h - ((lat - minLat) / latRange) * h + pad;
    return `${x},${y}`;
  });

  return (
    <div
      className="rounded-xl bg-muted shrink-0 overflow-hidden"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <polyline
          points={points.join(" ")}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
