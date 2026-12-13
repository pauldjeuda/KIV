// Mise à jour : lecture du document `config/version` (Firestore, lecture publique) et comparaison. Aucune donnée de santé.
export type MajInfo = { versionCode: number; url: string };

/** Lit la réponse de l'API REST Firestore : { fields: { versionCode: {integerValue:"30"}, url: {stringValue:"..."} } }. */
export function lireVersion(doc: unknown): MajInfo | null {
  const f = (doc as { fields?: Record<string, { integerValue?: string; stringValue?: string }> } | null)?.fields;
  if (!f) return null;
  const code = Number(f.versionCode?.integerValue);
  const url = f.url?.stringValue ?? '';
  if (!Number.isInteger(code) || code <= 0 || !/^https:\/\//.test(url)) return null;
  return { versionCode: code, url };
}
/** Vrai seulement si la version annoncée est plus récente que celle installée. */
export const plusRecente = (info: MajInfo | null, installee: number) => !!info && Number.isFinite(installee) && installee > 0 && info.versionCode > installee;
