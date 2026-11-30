import { jsPDF } from 'jspdf';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db, sanitizeForFirestore } from '../firebase';
import {
  WorksheetAnalysisOutput,
  WorksheetAnalysisRecord,
  WorksheetRubricId,
  WorksheetUploadedFileMeta,
} from '../types';

export interface WorksheetRubricOption {
  id: WorksheetRubricId;
  title: string;
  shortLabel: string;
  description: string;
  defaultHint: string;
}

export const WORKSHEET_RUBRIC_OPTIONS: WorksheetRubricOption[] = [
  {
    id: 'value_to_closing',
    title: 'Dari Value ke Closing & Silent Selling',
    shortLabel: 'Value ke Closing',
    description:
      'Evaluasi 3 Lampiran resmi: Lampiran 1 (VPC, Universal Offer 3 Tuas, Price Anchoring & D-A-R-E), Lampiran 2 (Silent Selling: Hook 7–10 kata, 3 Trust Signals, Offer & CTA), Lampiran 3 (Komitmen 7 Hari), Kepatuhan Klaim/Legalitas & Audit Desain Visual.',
    defaultHint:
      'Contoh: Cek urutan Price Anchoring vs desain poster dan siapkan skrip WA siap pakai.',
  },
  {
    id: 'value_proposition',
    title: 'Value Proposition & Positioning UMKM',
    shortLabel: 'Value Proposition',
    description:
      'Menilai ketajaman segmen pelanggan, pain point utama, janji nilai produk, bukti kepercayaan, dan pembeda dari kompetitor.',
    defaultHint:
      'Contoh: Fokus pada bagaimana produk ini memenangkan persaingan harga tanpa perang murah.',
  },
  {
    id: 'visual_packaging',
    title: 'Visual Identity & Desain Kemasan Menjual',
    shortLabel: 'Desain & Kemasan',
    description:
      'Menilai daya tarik 3 detik pertama, hierarki informasi, konsistensi warna, kelengkapan info kepercayaan (Halal/PIRT/QR) & CTA.',
    defaultHint:
      'Contoh: Berikan saran penataan ulang elemen depan kemasan agar lebih premium.',
  },
  {
    id: 'laporan_keuangan_umkm',
    title: 'Laporan Keuangan Praktis UMKM (Kas, HPP & Laba Rugi)',
    shortLabel: 'Laporan Keuangan',
    description:
      'Menilai pemisahan kas pribadi vs usaha, kelengkapan komponen HPP, margin laba kotor, dan kerapian format Laba Rugi 1 halaman.',
    defaultHint:
      'Contoh: Cek apakah ada biaya tersembunyi (kemasan/ongkir/listrik) yang belum masuk HPP.',
  },
  {
    id: 'custom',
    title: 'Review Bebas / Rubrik Kustom Mentor',
    shortLabel: 'Rubrik Kustom',
    description:
      'Analisa fleksibel sesuai instruksi khusus mentor untuk catatan bisnis, proposal kerja sama, atau tugas khusus lainnya.',
    defaultHint:
      'Tulis kriteria khusus yang ingin dinilai pada kolom instruksi tambahan di bawah.',
  },
];

export interface PreparedWorksheetUploadFile {
  name: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';
  base64Data: string;
  sizeBytes: number;
  originalSizeBytes: number;
  previewDataUrl?: string;
}

const LOCAL_ANALYSES_KEY = 'obee_worksheet_analyses_v1';
const FIRESTORE_DOC_ID = 'worksheet_analyses_v1';
const MAX_LOCAL_RECORDS = 25;
const MAX_FIRESTORE_JSON_BYTES = 380_000;
const MAX_FILES_COUNT = 6;
const MAX_VERCEL_SAFE_TOTAL_BASE64_BYTES = 4_100_000;

function inferMimeType(file: File): PreparedWorksheetUploadFile['mimeType'] | null {
  const mime = (file.type || '').toLowerCase();
  if (
    mime === 'application/pdf' ||
    mime === 'image/jpeg' ||
    mime === 'image/png' ||
    mime === 'image/webp'
  ) {
    return mime;
  }
  const lowerName = (file.name || '').toLowerCase();
  if (lowerName.endsWith('.pdf')) return 'application/pdf';
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  return null;
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Gagal membaca file dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memproses gambar.'));
    img.src = src;
  });
}

async function compressImageIfNeeded(
  file: File,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp'
): Promise<{
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataUrl: string;
  sizeBytes: number;
}> {
  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadHtmlImage(rawDataUrl);

  const maxDim = 1800;
  const needsResize = img.width > maxDim || img.height > maxDim;
  const needsRecompress = file.size > 480_000;

  if (!needsResize && !needsRecompress) {
    return { mimeType, dataUrl: rawDataUrl, sizeBytes: file.size };
  }

  let targetW = img.width;
  let targetH = img.height;
  if (needsResize) {
    if (targetW >= targetH) {
      targetH = Math.round((targetH * maxDim) / targetW);
      targetW = maxDim;
    } else {
      targetW = Math.round((targetW * maxDim) / targetH);
      targetH = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, targetW);
  canvas.height = Math.max(1, targetH);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { mimeType, dataUrl: rawDataUrl, sizeBytes: file.size };
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
  const base64Part = compressedDataUrl.split(',')[1] || '';
  const estimatedBytes = Math.floor((base64Part.length * 3) / 4);

  if (estimatedBytes > 0 && estimatedBytes < file.size) {
    return {
      mimeType: 'image/jpeg',
      dataUrl: compressedDataUrl,
      sizeBytes: estimatedBytes,
    };
  }

  return { mimeType, dataUrl: rawDataUrl, sizeBytes: file.size };
}

export async function prepareUploadedWorksheetFiles(
  incomingFiles: File[]
): Promise<PreparedWorksheetUploadFile[]> {
  if (incomingFiles.length === 0) return [];
  if (incomingFiles.length > MAX_FILES_COUNT) {
    throw new Error(`Maksimal ${MAX_FILES_COUNT} file dalam satu kali analisa.`);
  }

  const prepared: PreparedWorksheetUploadFile[] = [];
  let totalPayloadEstimate = 0;

  for (const file of incomingFiles) {
    const inferredMime = inferMimeType(file);
    if (!inferredMime) {
      throw new Error(
        `Format file "${file.name}" tidak didukung. Gunakan file PDF atau foto JPG, PNG, WebP.`
      );
    }

    if (inferredMime === 'application/pdf') {
      if (file.size > 3_100_000) {
        throw new Error(
          `File PDF "${file.name}" berukuran ${(file.size / (1024 * 1024)).toFixed(
            1
          )} MB. Agar lancar di server cloud, kompres PDF menjadi di bawah 3 MB atau unggah sebagai foto per halaman.`
        );
      }
      const dataUrl = await readFileAsDataUrl(file);
      const base64Data = dataUrl.split(',')[1] || '';
      totalPayloadEstimate += base64Data.length;
      prepared.push({
        name: file.name,
        mimeType: 'application/pdf',
        base64Data,
        sizeBytes: file.size,
        originalSizeBytes: file.size,
      });
    } else {
      const processed = await compressImageIfNeeded(file, inferredMime);
      const base64Data = processed.dataUrl.split(',')[1] || '';
      totalPayloadEstimate += base64Data.length;
      prepared.push({
        name: file.name,
        mimeType: processed.mimeType,
        base64Data,
        sizeBytes: processed.sizeBytes,
        originalSizeBytes: file.size,
        previewDataUrl: processed.dataUrl,
      });
    }
  }

  if (totalPayloadEstimate > MAX_VERCEL_SAFE_TOTAL_BASE64_BYTES) {
    throw new Error(
      'Total ukuran semua file melebihi batas aman upload (~3 MB biner / ~4.1 MB payload). Kurangi jumlah file atau kompres PDF terlebih dahulu.'
    );
  }

  return prepared;
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function analyzeWorksheetWithApi(params: {
  files: PreparedWorksheetUploadFile[];
  rubricId: WorksheetRubricId;
  customInstruction?: string;
}): Promise<{
  rubricId: WorksheetRubricId;
  rubricTitle: string;
  analysis: WorksheetAnalysisOutput;
}> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Silakan verifikasi login akun Google mentor terlebih dahulu.');
  }

  const idToken = await currentUser.getIdToken();
  const response = await fetch('/api/analyze-worksheet', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      rubricId: params.rubricId,
      customInstruction: params.customInstruction || '',
      files: params.files.map((f) => ({
        name: f.name,
        mimeType: f.mimeType,
        base64Data: f.base64Data,
      })),
    }),
  });

  const data = (await response.json().catch(() => null)) as {
    error?: string;
    rubricId?: WorksheetRubricId;
    rubricTitle?: string;
    analysis?: WorksheetAnalysisOutput;
  } | null;

  if (!response.ok) {
    if (response.status === 413) {
      throw new Error(
        'Ukuran file melebihi batas upload server (4.5 MB di Vercel). Kompres PDF atau unggah foto halaman yang lebih ringkas.'
      );
    }
    throw new Error(
      data?.error || `Gagal menjalankan analisa AI (HTTP ${response.status}).`
    );
  }

  if (!data?.analysis) {
    throw new Error('Server tidak mengembalikan hasil analisa yang lengkap.');
  }

  return {
    rubricId: data.rubricId || params.rubricId,
    rubricTitle: data.rubricTitle || 'Bedah Tugas AI',
    analysis: data.analysis,
  };
}

function normalizeRecords(raw: unknown): WorksheetAnalysisRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is WorksheetAnalysisRecord =>
      Boolean(item && typeof item === 'object' && 'id' in item && 'analysis' in item)
    )
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, MAX_LOCAL_RECORDS);
}

export function loadWorksheetAnalysesLocal(): WorksheetAnalysisRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_ANALYSES_KEY);
    if (!raw) return [];
    return normalizeRecords(JSON.parse(raw));
  } catch {
    return [];
  }
}

function buildSizedPayloadJson(records: WorksheetAnalysisRecord[]): string {
  const trimmed = records.slice(0, MAX_LOCAL_RECORDS);
  while (trimmed.length > 0) {
    const json = JSON.stringify(trimmed);
    if (json.length <= MAX_FIRESTORE_JSON_BYTES) {
      return json;
    }
    trimmed.pop();
  }
  return '[]';
}

export async function saveWorksheetAnalyses(
  records: WorksheetAnalysisRecord[]
): Promise<void> {
  const normalized = normalizeRecords(records);
  try {
    window.localStorage.setItem(LOCAL_ANALYSES_KEY, JSON.stringify(normalized));
  } catch {
    // ignore quota issues
  }

  const pagesJson = buildSizedPayloadJson(normalized);
  const deviceId = 'mentor_worksheet_ai';
  try {
    await setDoc(
      doc(db, 'flipchart', FIRESTORE_DOC_ID),
      sanitizeForFirestore({
        isOpen: false,
        syncToProjector: false,
        activePageIndex: 0,
        pagesJson,
        sourceDeviceId: deviceId,
        updatedAt: Date.now(),
      })
    );
  } catch (err) {
    console.warn('Gagal menyinkronkan riwayat bedah tugas ke Firestore:', err);
  }
}

export function subscribeWorksheetAnalyses(
  onUpdate: (records: WorksheetAnalysisRecord[]) => void
): () => void {
  const localInitial = loadWorksheetAnalysesLocal();
  if (localInitial.length > 0) {
    onUpdate(localInitial);
  }

  const ref = doc(db, 'flipchart', FIRESTORE_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as { pagesJson?: unknown };
      if (typeof data?.pagesJson !== 'string') return;
      try {
        const parsed = normalizeRecords(JSON.parse(data.pagesJson));
        try {
          window.localStorage.setItem(LOCAL_ANALYSES_KEY, JSON.stringify(parsed));
        } catch {
          // ignore
        }
        onUpdate(parsed);
      } catch {
        // ignore invalid json
      }
    },
    (err) => {
      console.warn('Subscription worksheet_analyses_v1 error:', err);
    }
  );
}

export function buildCompactCrmNoteFromAnalysis(
  record: WorksheetAnalysisRecord
): string {
  const topMissing = record.analysis.missingSections[0]
    ? `Kosong: ${record.analysis.missingSections[0]}`
    : '';
  const topFix = record.analysis.actionableRecommendations[0]?.area
    ? `Fokus: ${record.analysis.actionableRecommendations[0].area}`
    : '';
  const parts = [
    `[Bedah AI ${record.analysis.completenessScore}/100]`,
    record.analysis.rubricVerdict,
    topMissing || topFix,
  ].filter(Boolean);
  return parts.join(' | ').slice(0, 295);
}

function toPdfSafeText(raw: string): string {
  return (raw || '')
    .replace(/[\u2713\u2714\u2611\u2705]/g, '+')
    .replace(/[\u2192\u2794\u27A1]/g, '->')
    .replace(/[\u2190]/g, '<-')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u2026/g, '...')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u00D7/g, 'x')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2013\u2014\u2022]/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export function exportWorksheetAnalysisPdf(record: WorksheetAnalysisRecord): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 16;
  const bottomMargin = 18;
  const maxContentW = pageWidth - marginX * 2;
  let y = 18;

  const brandSafe = toPdfSafeText(record.analysis.brandName || 'UMKM');
  const participantSafe = toPdfSafeText(record.analysis.participantName || 'Peserta');
  const subsectorSafe = toPdfSafeText(record.analysis.subsector || 'UMKM');
  const verdictSafe = toPdfSafeText(record.analysis.rubricVerdict || '-');
  const rubricSafe = toPdfSafeText(record.rubricTitle || 'Bedah Tugas AI');

  const drawContinuationHeader = () => {
    pdf.setFillColor(31, 58, 95);
    pdf.rect(marginX, 10, maxContentW, 0.7, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.2);
    pdf.setTextColor(100, 116, 139);
    pdf.text(
      `RAPOR BEDAH TUGAS: ${brandSafe} (${participantSafe})`,
      marginX,
      8.5
    );
    pdf.setFont('helvetica', 'normal');
    pdf.text('obeeAcademy', pageWidth - marginX, 8.5, { align: 'right' });
    y = 17;
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - bottomMargin) {
      pdf.addPage();
      drawContinuationHeader();
      return true;
    }
    return false;
  };

  const measureLines = (
    text: string,
    widthMm: number,
    fontSize: number,
    bold = false
  ): string[] => {
    const safe = toPdfSafeText(text);
    if (!safe) return [];
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(fontSize);
    return pdf.splitTextToSize(safe, widthMm) as string[];
  };

  const drawTextLines = (
    lines: string[],
    x: number,
    fontSize: number,
    lineHeight: number,
    color: [number, number, number],
    bold = false
  ) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(fontSize);
    pdf.setTextColor(color[0], color[1], color[2]);
    for (const line of lines) {
      ensureSpace(lineHeight + 1.5);
      pdf.text(line, x, y);
      y += lineHeight;
    }
  };

  const drawSectionHeading = (
    title: string,
    accentColor: [number, number, number],
    minFollowMm = 18
  ) => {
    ensureSpace(minFollowMm + 8);
    pdf.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
    pdf.rect(marginX, y - 3.3, 1.5, 4.4, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10.5);
    pdf.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    pdf.text(toPdfSafeText(title), marginX + 3.8, y);
    y += 5.5;
  };

  const drawBulletItem = (
    text: string,
    markerType: 'dot' | 'check' | 'alert' | 'number',
    markerColor: [number, number, number],
    textColor: [number, number, number],
    indexLabel?: string
  ) => {
    const fontSize = 9.5;
    const lineHeight = 4.3;
    const textIndent = marginX + 8.5;
    const textWidth = maxContentW - 9.5;
    const lines = measureLines(text, textWidth, fontSize, false);
    if (lines.length === 0) return;

    const blockHeight = lines.length * lineHeight + 2;
    if (blockHeight < pageHeight - bottomMargin - 25) {
      ensureSpace(blockHeight);
    } else {
      ensureSpace(12);
    }

    const markerY = y - 1.1;
    const markerX = marginX + 3.8;

    if (markerType === 'number' && indexLabel) {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(markerColor[0], markerColor[1], markerColor[2]);
      pdf.text(indexLabel, marginX + 2.2, y);
    } else if (markerType === 'check') {
      pdf.setFillColor(markerColor[0], markerColor[1], markerColor[2]);
      pdf.circle(markerX, markerY, 1.65, 'F');
      pdf.setDrawColor(255, 255, 255);
      pdf.setLineWidth(0.42);
      pdf.line(markerX - 0.8, markerY, markerX - 0.2, markerY + 0.65);
      pdf.line(markerX - 0.2, markerY + 0.65, markerX + 0.9, markerY - 0.6);
      pdf.setLineWidth(0.2);
    } else if (markerType === 'alert') {
      pdf.setFillColor(markerColor[0], markerColor[1], markerColor[2]);
      pdf.circle(markerX, markerY, 1.65, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7.5);
      pdf.setTextColor(255, 255, 255);
      pdf.text('!', markerX, markerY + 0.85, { align: 'center' });
    } else {
      pdf.setFillColor(markerColor[0], markerColor[1], markerColor[2]);
      pdf.circle(markerX, markerY, 1.1, 'F');
    }

    drawTextLines(lines, textIndent, fontSize, lineHeight, textColor, false);
    y += 1.6;
  };

  // Header Banner (Page 1)
  pdf.setFillColor(31, 58, 95);
  pdf.rect(0, 0, pageWidth, 34, 'F');
  pdf.setFillColor(242, 140, 40);
  pdf.rect(0, 32, pageWidth, 2, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.text('RAPOR BEDAH TUGAS & COACHING UMKM', marginX, 13);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.text(
    `obeeAcademy (Obeecreatives) • Rubrik: ${rubricSafe}`,
    marginX,
    20
  );
  pdf.text(
    `Tanggal Analisa: ${new Date(record.createdAt).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })}`,
    marginX,
    26.5
  );

  y = 41;

  // Dynamic Identity & Score Summary Box (prevents subsector overlap with score badge)
  const badgeW = 33;
  const badgeGap = 6;
  const leftTextW = maxContentW - badgeW - badgeGap - 8;

  const titleLines = measureLines(`${brandSafe} (${participantSafe})`, leftTextW, 11.2, true);
  const subsectorLines = measureLines(`Subsektor: ${subsectorSafe}`, leftTextW, 9.2, false);
  const verdictLines = measureLines(`Predikat: ${verdictSafe}`, leftTextW, 9.2, true);

  const titleH = titleLines.length * 4.8;
  const subsectorH = subsectorLines.length * 4.1;
  const verdictH = verdictLines.length * 4.1;
  const innerContentH = titleH + subsectorH + verdictH + 5;
  const summaryBoxH = Math.max(24, innerContentH + 8);
  const boxTopY = y;

  pdf.setFillColor(248, 250, 252);
  pdf.setDrawColor(203, 213, 225);
  pdf.roundedRect(marginX, boxTopY, maxContentW, summaryBoxH, 3, 3, 'FD');

  let textY = boxTopY + 6.5;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11.2);
  pdf.setTextColor(31, 58, 95);
  for (const line of titleLines) {
    pdf.text(line, marginX + 4.5, textY);
    textY += 4.8;
  }

  textY += 0.8;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.2);
  pdf.setTextColor(71, 85, 105);
  for (const line of subsectorLines) {
    pdf.text(line, marginX + 4.5, textY);
    textY += 4.1;
  }

  textY += 0.8;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.2);
  pdf.setTextColor(31, 58, 95);
  for (const line of verdictLines) {
    pdf.text(line, marginX + 4.5, textY);
    textY += 4.1;
  }

  // Score badge aligned right & vertically centered inside box
  const scoreBadgeH = 16;
  const scoreBadgeX = pageWidth - marginX - badgeW - 4;
  const scoreBadgeY = boxTopY + (summaryBoxH - scoreBadgeH) / 2;
  const scoreColor: [number, number, number] =
    record.analysis.completenessScore >= 75
      ? [16, 185, 129]
      : record.analysis.completenessScore >= 50
      ? [242, 140, 40]
      : [225, 29, 72];
  pdf.setFillColor(scoreColor[0], scoreColor[1], scoreColor[2]);
  pdf.roundedRect(scoreBadgeX, scoreBadgeY, badgeW, scoreBadgeH, 2.5, 2.5, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12.5);
  pdf.text(
    `${record.analysis.completenessScore}/100`,
    scoreBadgeX + badgeW / 2,
    scoreBadgeY + 9.2,
    { align: 'center' }
  );
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(6.8);
  pdf.text('SKOR TUGAS', scoreBadgeX + badgeW / 2, scoreBadgeY + 13.4, {
    align: 'center',
  });

  y = boxTopY + summaryBoxH + 8;

  // Document Summary
  drawSectionHeading('RINGKASAN DOKUMEN', [31, 58, 95], 16);
  const summaryLines = measureLines(record.analysis.documentSummary, maxContentW, 9.6, false);
  drawTextLines(summaryLines, marginX, 9.6, 4.4, [30, 41, 59], false);
  y += 5;

  // 4-Pillar Score Breakdown (Optional for backward compatibility)
  const pillarScores = Array.isArray(record.analysis.pillarScores)
    ? record.analysis.pillarScores
    : [];
  if (pillarScores.length > 0) {
    drawSectionHeading('RINCIAN SKOR PER PILAR EVALUASI', [31, 58, 95], 28);
    const colGap = 4;
    const colW = (maxContentW - colGap) / 2;
    const innerPad = 3.8;
    const textInnerW = colW - innerPad * 2;

    for (let i = 0; i < pillarScores.length; i += 2) {
      const rowItems = pillarScores.slice(i, i + 2);
      const preparedRow = rowItems.map((pillar) => {
        const labelLines = measureLines(pillar.label, textInnerW - 16, 8.9, true);
        const noteLines = measureLines(pillar.note, textInnerW, 8.2, false);
        const cardH =
          Math.max(labelLines.length * 3.9, 4.2) +
          4.5 +
          noteLines.length * 3.7 +
          6.5;
        return { pillar, labelLines, noteLines, cardH };
      });

      const rowH = Math.max(...preparedRow.map((p) => p.cardH), 20);
      ensureSpace(rowH + 4);
      const rowTopY = y;

      preparedRow.forEach((item, colIdx) => {
        const cardX = marginX + colIdx * (colW + colGap);
        const pScore = Math.max(0, Math.min(100, Math.round(Number(item.pillar.score) || 0)));
        const barColor: [number, number, number] =
          pScore >= 75
            ? [16, 185, 129]
            : pScore >= 50
            ? [242, 140, 40]
            : [225, 29, 72];

        pdf.setFillColor(248, 250, 252);
        pdf.setDrawColor(226, 232, 240);
        pdf.roundedRect(cardX, rowTopY, colW, rowH, 2.2, 2.2, 'FD');

        let cy = rowTopY + 5.2;
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8.9);
        pdf.setTextColor(31, 58, 95);
        for (const line of item.labelLines) {
          pdf.text(line, cardX + innerPad, cy);
          cy += 3.9;
        }

        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(9.2);
        pdf.setTextColor(barColor[0], barColor[1], barColor[2]);
        pdf.text(`${pScore}/100`, cardX + colW - innerPad, rowTopY + 5.2, {
          align: 'right',
        });

        const barY = Math.max(cy, rowTopY + 7.5);
        pdf.setFillColor(226, 232, 240);
        pdf.roundedRect(cardX + innerPad, barY, textInnerW, 1.8, 0.9, 0.9, 'F');
        if (pScore > 0) {
          pdf.setFillColor(barColor[0], barColor[1], barColor[2]);
          pdf.roundedRect(
            cardX + innerPad,
            barY,
            Math.max(2, (textInnerW * pScore) / 100),
            1.8,
            0.9,
            0.9,
            'F'
          );
        }

        let ny = barY + 5.2;
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8.2);
        pdf.setTextColor(71, 85, 105);
        for (const nLine of item.noteLines) {
          pdf.text(nLine, cardX + innerPad, ny);
          ny += 3.7;
        }
      });

      y = rowTopY + rowH + 3.5;
    }
    y += 2;
  }

  // Missing Sections
  if (record.analysis.missingSections.length > 0) {
    drawSectionHeading('BAGIAN YANG MASIH KOSONG / PERLU DILENGKAPI', [190, 18, 60], 18);
    record.analysis.missingSections.forEach((item) => {
      drawBulletItem(item, 'dot', [225, 29, 72], [136, 19, 55]);
    });
    y += 4;
  }

  // Strengths
  if (record.analysis.strengths.length > 0) {
    drawSectionHeading('POIN KUAT YANG SUDAH BAGUS', [15, 118, 110], 18);
    record.analysis.strengths.forEach((item) => {
      drawBulletItem(item, 'check', [16, 185, 129], [30, 41, 59]);
    });
    y += 4;
  }

  // Gaps
  if (record.analysis.gapsAndCorrections.length > 0) {
    drawSectionHeading('CELAH & KOREKSI STRATEGIS', [180, 83, 9], 18);
    record.analysis.gapsAndCorrections.forEach((item) => {
      drawBulletItem(item, 'alert', [242, 140, 40], [30, 41, 59]);
    });
    y += 4;
  }

  // Actionable Recommendations (Clean Framed Cards with Page-Break Guard)
  if (record.analysis.actionableRecommendations.length > 0) {
    drawSectionHeading('REKOMENDASI PERBAIKAN KONKRET (SEBELUM -> SESUDAH)', [31, 58, 95], 28);

    record.analysis.actionableRecommendations.forEach((rec, idx) => {
      const cardInnerW = maxContentW - 9;
      const areaLines = measureLines(`${idx + 1}. ${rec.area}`, cardInnerW, 10, true);
      const currentLines = measureLines(`Saat ini: ${rec.currentDraft}`, cardInnerW, 9, false);
      const upgradeLines = measureLines(
        `Usulan perbaikan: ${rec.suggestedUpgrade}`,
        cardInnerW,
        9.3,
        true
      );
      const reasonLines = measureLines(`Dampak: ${rec.reason}`, cardInnerW, 8.9, false);

      const cardH =
        areaLines.length * 4.5 +
        currentLines.length * 4.1 +
        upgradeLines.length * 4.3 +
        reasonLines.length * 4.0 +
        11;

      if (cardH < pageHeight - bottomMargin - 24) {
        ensureSpace(cardH + 3);
      } else {
        ensureSpace(26);
      }

      const cardTopY = y;
      if (cardH < pageHeight - bottomMargin - cardTopY + (pageHeight - bottomMargin)) {
        // Draw card frame when card fits cleanly on the current page
        if (cardTopY + cardH <= pageHeight - bottomMargin) {
          pdf.setFillColor(248, 250, 252);
          pdf.setDrawColor(226, 232, 240);
          pdf.roundedRect(marginX, cardTopY, maxContentW, cardH, 2.5, 2.5, 'FD');
          pdf.setFillColor(15, 118, 110);
          pdf.rect(marginX, cardTopY + 2, 1.3, cardH - 4, 'F');
        }
      }

      y = cardTopY + 5.5;
      drawTextLines(areaLines, marginX + 5.5, 10, 4.5, [31, 58, 95], true);
      y += 0.8;
      drawTextLines(currentLines, marginX + 5.5, 9, 4.1, [100, 116, 139], false);
      y += 0.8;
      drawTextLines(upgradeLines, marginX + 5.5, 9.3, 4.3, [15, 118, 110], true);
      y += 0.8;
      drawTextLines(reasonLines, marginX + 5.5, 8.9, 4.0, [71, 85, 105], false);

      y = Math.max(y + 3.5, cardTopY + cardH + 3.5);
    });
    y += 2;
  }

  // Visual Design Cross-Audit (only when visual attachment or concrete findings exist)
  const visualAudit = record.analysis.visualAudit;
  if (
    visualAudit &&
    (visualAudit.hasVisualAttachment ||
      (Array.isArray(visualAudit.findings) && visualAudit.findings.length > 0))
  ) {
    drawSectionHeading('AUDIT DESAIN VISUAL & KONSISTENSI WORKSHEET', [14, 116, 144], 20);
    if (visualAudit.alignmentSummary) {
      const alignLines = measureLines(visualAudit.alignmentSummary, maxContentW, 9.4, false);
      drawTextLines(alignLines, marginX, 9.4, 4.3, [30, 41, 59], false);
      y += 2;
    }
    if (Array.isArray(visualAudit.findings)) {
      visualAudit.findings.forEach((finding) => {
        drawBulletItem(finding, 'dot', [14, 116, 144], [30, 41, 59]);
      });
    }
    y += 4;
  }

  // Product Claim & Legality Compliance Alerts
  const complianceAlerts = Array.isArray(record.analysis.complianceAlerts)
    ? record.analysis.complianceAlerts
    : [];
  if (complianceAlerts.length > 0) {
    drawSectionHeading('KEPATUHAN KLAIM & LEGALITAS PRODUK', [180, 83, 9], 18);
    complianceAlerts.forEach((alertItem) => {
      drawBulletItem(alertItem, 'alert', [217, 119, 6], [120, 53, 15]);
    });
    y += 4;
  }

  // Coaching Questions
  if (record.analysis.coachingQuestions.length > 0) {
    drawSectionHeading('PERTANYAAN PEMANTIK SESI COACHING', [31, 58, 95], 18);
    record.analysis.coachingQuestions.forEach((q, idx) => {
      drawBulletItem(q, 'number', [31, 58, 95], [30, 41, 59], `${idx + 1}.`);
    });
    y += 4;
  }

  // Facilitator Sign-Off Note (Lampiran 3)
  const signOffNote = (record.analysis.facilitatorSignOffNote || '').trim();
  if (signOffNote) {
    drawSectionHeading('CATATAN PARAF FASILITATOR (LAMPIRAN 3)', [31, 58, 95], 24);
    const signOffInnerW = maxContentW - 10;
    const signOffLines = measureLines(signOffNote, signOffInnerW, 9.3, false);
    const signOffBoxH = signOffLines.length * 4.3 + 9;

    if (signOffBoxH <= pageHeight - bottomMargin - 24) {
      ensureSpace(signOffBoxH + 2);
      const boxY = y;
      pdf.setFillColor(241, 245, 249);
      pdf.setDrawColor(148, 163, 184);
      pdf.roundedRect(marginX, boxY, maxContentW, signOffBoxH, 2.5, 2.5, 'FD');
      pdf.setFillColor(31, 58, 95);
      pdf.rect(marginX, boxY + 2, 1.4, signOffBoxH - 4, 'F');
      y = boxY + 5.5;
      drawTextLines(signOffLines, marginX + 5.5, 9.3, 4.3, [30, 41, 59], false);
      y = boxY + signOffBoxH + 5;
    } else {
      drawTextLines(signOffLines, marginX + 3, 9.3, 4.3, [30, 41, 59], false);
      y += 4;
    }
  }

  // WA Feedback Draft (Soft Green Highlight Box)
  drawSectionHeading('DRAFT PESAN FEEDBACK WHATSAPP', [15, 118, 110], 26);
  const waInnerW = maxContentW - 9;
  const waLines = measureLines(record.analysis.whatsappFeedbackDraft, waInnerW, 9.4, false);
  const waBoxH = waLines.length * 4.3 + 9;

  if (waBoxH <= pageHeight - bottomMargin - 24) {
    ensureSpace(waBoxH + 2);
    const boxY = y;
    pdf.setFillColor(240, 253, 244);
    pdf.setDrawColor(187, 247, 208);
    pdf.roundedRect(marginX, boxY, maxContentW, waBoxH, 2.5, 2.5, 'FD');
    y = boxY + 5.5;
    drawTextLines(waLines, marginX + 4.5, 9.4, 4.3, [20, 83, 45], false);
    y = boxY + waBoxH + 4;
  } else {
    drawTextLines(waLines, marginX + 3, 9.4, 4.3, [20, 83, 45], false);
  }

  // Page Footers Across All Pages
  const totalPages = pdf.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
    pdf.setPage(pageNum);
    pdf.setDrawColor(226, 232, 240);
    pdf.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text(
      'obeeAcademy (Obeecreatives) • Rapor Coaching UMKM',
      marginX,
      pageHeight - 7.5
    );
    pdf.text(
      `Halaman ${pageNum} dari ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 7.5,
      { align: 'right' }
    );
  }

  const safeSlug = (record.analysis.brandName || record.analysis.participantName || 'umkm')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  pdf.save(`Rapor_Bedah_Tugas_${safeSlug || 'peserta'}.pdf`);
}

export function buildFileMetaList(
  files: PreparedWorksheetUploadFile[]
): WorksheetUploadedFileMeta[] {
  return files.map((f) => ({
    fileName: f.name,
    mimeType: f.mimeType,
    sizeBytes: f.sizeBytes,
  }));
}
