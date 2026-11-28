/** Great-circle distance in kilometres (haversine). */
export function distanceKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function directionsUrl(from: [number, number] | undefined, to: [number, number]): string {
  const dest = `${to[0].toFixed(5)},${to[1].toFixed(5)}`;
  if (!from) return `https://www.openstreetmap.org/?mlat=${to[0].toFixed(5)}&mlon=${to[1].toFixed(5)}#map=17/${dest.replace(",", "/")}`;
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${from[0].toFixed(5)},${from[1].toFixed(5)};${dest}`;
}
