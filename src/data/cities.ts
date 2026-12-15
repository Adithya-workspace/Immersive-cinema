export interface City { id: string; name: string; lat: number; lng: number }

export const CITIES: City[] = [
  { id: 'hyderabad', name: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { id: 'bengaluru', name: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { id: 'chennai', name: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { id: 'mumbai', name: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { id: 'delhi', name: 'Delhi', lat: 28.6139, lng: 77.209 },
];

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export const nearestCity = (p: { lat: number; lng: number }) =>
  CITIES.reduce((best, c) => (distanceKm(p, c) < distanceKm(p, best) ? c : best), CITIES[0]);

export const offsetPosition = (city: City, o: { north: number; east: number }) => ({
  lat: city.lat + o.north / 111,
  lng: city.lng + o.east / (111 * Math.cos((city.lat * Math.PI) / 180)),
});
