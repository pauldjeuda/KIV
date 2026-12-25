// Centres de santé : recherche et distance, sans réseau. Données : scripts/centres.mjs (OpenStreetMap).
export type TypeCentre = 'h' | 'm' | 'c' | 'd';
/** nom, type, latitude, longitude, téléphone, ville la plus proche, numéro de région (-1 : inconnue) */
export type LigneCentre = [string, TypeCentre, number, number, string, string, number];
export type ListeCentres = { maj: string; source: string; regions: string[]; centres: LigneCentre[] };
export type Centre = { nom: string; type: TypeCentre; lat: number; lon: number; tel: string; ville: string; region: string; km: number | null };

export const TYPES: Record<TypeCentre, string> = { h: 'Hôpital', m: 'Maternité', c: 'Centre de santé', d: 'Cabinet médical' };
export const norme = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const rad = Math.PI / 180;
export function distanceKm(a: number, o: number, a2: number, o2: number) {
  const x = Math.sin(((a2 - a) * rad) / 2) ** 2 + Math.cos(a * rad) * Math.cos(a2 * rad) * Math.sin(((o2 - o) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(x)));
}
export const texteDistance = (km: number) => (km < 1 ? `${Math.max(1, Math.round(km * 10)) * 100} m` : km < 10 ? `${km.toFixed(1).replace('.', ',')} km` : `${Math.round(km)} km`);

/** Tous les mots doivent être trouvés (nom, ville, région, type). Trié par distance si la position est connue. */
export function chercherCentres(l: ListeCentres, texte: string, region: string, ou: { lat: number; lon: number } | null): Centre[] {
  const mots = norme(texte).split(' ').filter(Boolean);
  const out: Centre[] = [];
  for (const [nom, type, lat, lon, tel, ville, r] of l.centres) {
    const reg = l.regions[r] ?? '';
    if (region && reg !== region) continue;
    if (mots.length) { const t = norme(`${nom} ${ville} ${reg} ${TYPES[type]}`); if (!mots.every((m) => t.includes(m))) continue; }
    out.push({ nom, type, lat, lon, tel, ville, region: reg, km: ou ? distanceKm(ou.lat, ou.lon, lat, lon) : null });
  }
  return ou ? out.sort((a, b) => a.km! - b.km!) : out.sort((a, b) => (a.type === 'h' ? 0 : 1) - (b.type === 'h' ? 0 : 1) || a.ville.localeCompare(b.ville) || a.nom.localeCompare(b.nom));
}
