import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

/** Position actuelle, seulement si vous l'avez choisie ; null si refusée ou indisponible. */
export async function getPosition(): Promise<{ lat: number; lon: number } | null> {
  try {
    if (Capacitor.isNativePlatform()) {
      const perm = await Geolocation.requestPermissions({ permissions: ['location'] });
      if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') return null;
      const p = await Geolocation.getCurrentPosition({ timeout: 8000, enableHighAccuracy: false });
      return { lat: p.coords.latitude, lon: p.coords.longitude };
    }
    return await new Promise((res) => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lon: p.coords.longitude }), () => res(null), { timeout: 8000 }) : res(null));
  } catch { return null; }
}
