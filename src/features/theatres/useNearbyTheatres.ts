import { useState } from 'react';
import { CITIES, distanceKm, nearestCity, offsetPosition } from '../../data/cities';
import { THEATRES } from '../../data/theatres';
import { useBooking } from '../../store/bookingStore';

export function useNearbyTheatres() {
  const { cityId, userPosition, setCity } = useBooking();
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState('');
  const city = CITIES.find((c) => c.id === cityId) ?? CITIES[0];
  const origin = userPosition ?? city;

  const theatres = THEATRES.map((t) => ({ theatre: t, km: distanceKm(origin, offsetPosition(city, t.offsetKm)) })).sort((a, b) => a.km - b.km);

  const locate = () => {
    if (!navigator.geolocation) return setMessage('This browser cannot share location. Pick your city instead.');
    setLocating(true);
    setMessage('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here = { lat: coords.latitude, lng: coords.longitude };
        const near = nearestCity(here);
        const inRange = distanceKm(here, near) < 80;
        setCity(near.id, inRange ? here : null);
        setMessage(inRange ? `Using your location near ${near.name}.` : `No sample venues near you; showing ${near.name}.`);
        setLocating(false);
      },
      () => {
        setMessage('Location was not shared. Pick your city instead.');
        setLocating(false);
      },
      { timeout: 8000 },
    );
  };

  return { city, theatres, locate, locating, message, fromUser: !!userPosition };
}
