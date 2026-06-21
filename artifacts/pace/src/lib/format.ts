import { format, parseISO } from "date-fns";

export function formatPace(secPerKm: number | null | undefined): string {
  if (!secPerKm) return "--:-- /km";
  const m = Math.floor(secPerKm / 60);
  const s = Math.floor(secPerKm % 60);
  return `${m}:${s.toString().padStart(2, '0')}/km`;
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return "0:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatDistance(km: number | null | undefined): string {
  if (km === null || km === undefined) return "0.00 km";
  return `${km.toFixed(2)} km`;
}

export function formatDate(dateString: string | null | undefined, fmt: string = "MMM d, yyyy"): string {
  if (!dateString) return "";
  try {
    return format(parseISO(dateString), fmt);
  } catch (e) {
    return dateString;
  }
}
