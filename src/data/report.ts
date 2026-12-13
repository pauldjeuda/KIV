import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { tr } from '../i18n/tr';
import { buildReport, type ReportInput } from '../domain/report';

const FILE = 'kiva-rapport-medecin.pdf';

/** Fabrique le PDF sur le téléphone (rien n'est envoyé nulle part). Renvoie les octets. */
export async function makePdf(input: ReportInput): Promise<ArrayBuffer> {
  const { jsPDF } = await import('jspdf');
  const r = buildReport(input);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = 20;
  const room = (n: number) => { if (y + n > 280) { doc.addPage(); y = 20; } };
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text(tr(r.titre), 15, y); y += 10;
  for (const s of r.sections) {
    room(14); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(tr(s.titre), 15, y); y += 7;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    for (const l of s.lignes) { for (const part of doc.splitTextToSize(tr(l), 180) as string[]) { room(6); doc.text(part, 15, y); y += 5.5; } }
    y += 4;
  }
  return doc.output('arraybuffer');
}

const b64 = (buf: ArrayBuffer) => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };

/** Écrit le PDF dans le cache, le propose au partage, puis le supprime. */
export async function shareReport(input: ReportInput) {
  const buf = await makePdf(input);
  if (!Capacitor.isNativePlatform()) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'application/pdf' })); a.download = FILE; a.click(); return;
  }
  const { uri } = await Filesystem.writeFile({ path: FILE, data: b64(buf), directory: Directory.Cache });
  try { await Share.share({ title: 'Rapport pour mon médecin', url: uri, dialogTitle: 'Partager le rapport' }); }
  finally { await Filesystem.deleteFile({ path: FILE, directory: Directory.Cache }).catch(() => undefined); }
}
