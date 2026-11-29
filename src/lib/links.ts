// Outbound links for a business. Directions open the phone's maps app.
export function directionsUrl(b: { lat: number | null; lon: number | null; street: string | null; name: string }, town = "Fergie") {
  const dest = b.lat != null && b.lon != null ? `${b.lat},${b.lon}` : `${b.name}, ${b.street ?? ""}, ${town}, ON`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
}
