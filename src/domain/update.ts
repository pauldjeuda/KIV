// Mise à jour : lecture de la dernière release publique du dépôt et comparaison avec la version installée.
// Rien de personnel n'est envoyé. Un fichier sans somme de contrôle valide n'est jamais proposé à l'installation.
const DEPOT = 'https://github.com/pauldjeuda/KIV/releases/download/';
export type MajInfo = { versionCode: number; version: string; apkUrl: string; sha256: string | null; shaUrl: string | null; taille: number };

type Asset = { name?: string; browser_download_url?: string; size?: number; digest?: string };
const HEX64 = /^[0-9a-f]{64}$/;

/** Lit la réponse de `GET /repos/.../releases/latest`. Renvoie null si quelque chose ne va pas. */
export function lireRelease(json: unknown): MajInfo | null {
  const r = json as { tag_name?: string; draft?: boolean; prerelease?: boolean; assets?: Asset[] } | null;
  const m = /^v0\.1\.(\d+)$/.exec(r?.tag_name ?? '');
  if (!r || !m || r.draft || r.prerelease || !Array.isArray(r.assets)) return null;
  const code = Number(m[1]);
  const apk = r.assets.find((a) => a.name === `Kiva-v0.1.${code}.apk`);
  const sha = r.assets.find((a) => a.name === `Kiva-v0.1.${code}.apk.sha256`);
  if (!apk?.browser_download_url?.startsWith(`${DEPOT}v0.1.${code}/`)) return null;
  const digest = /^sha256:([0-9a-fA-F]{64})$/.exec(apk.digest ?? '')?.[1]?.toLowerCase() ?? null;
  const shaUrl = sha?.browser_download_url?.startsWith(`${DEPOT}v0.1.${code}/`) ? sha.browser_download_url : null;
  if (!digest && !shaUrl) return null;
  return { versionCode: code, version: `0.1.${code}`, apkUrl: apk.browser_download_url, sha256: digest, shaUrl, taille: Number(apk.size) || 0 };
}
/** Premier mot de 64 caractères hexadécimaux d'un fichier « .sha256 » (format `sha256sum`). */
export const lireSha = (texte: string): string | null => { const t = texte.trim().split(/\s+/)[0]?.toLowerCase() ?? ''; return HEX64.test(t) ? t : null; };
/** Vrai seulement si la version annoncée est plus récente que celle installée. */
export const plusRecente = (info: MajInfo | null, installee: number) => !!info && Number.isFinite(installee) && installee > 0 && info.versionCode > installee;
export const memeSha = (attendu: string | null, recu: string) => !!attendu && HEX64.test(attendu) && attendu === recu.toLowerCase();
export const enMo = (octets: number) => octets > 0 ? `${(octets / 1048576).toFixed(1).replace('.', ',')} Mo` : '';
