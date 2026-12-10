import { jsPDF } from 'jspdf';
import { LivePollConfig, WorksheetQuestion } from '../data/seminarData';
import {
  AnswerDoc,
  EventSessionArchive,
  PollVoteDoc,
  QnaDoc,
  WorksheetAnalysisRecord,
} from '../types';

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

export interface EventRecapPdfInput {
  eventArchive?: EventSessionArchive;
  eventCode: string;
  eventName: string;
  clientName: string;
  organizerName: string;
  eventDate?: string;
  eventLocation?: string;
  questions: WorksheetQuestion[];
  polls: LivePollConfig[];
  answers: AnswerDoc[];
  qnaList: QnaDoc[];
  pollVotes: PollVoteDoc[];
  worksheetAnalyses?: WorksheetAnalysisRecord[];
}

export function exportEventRecapPdf(input: EventRecapPdfInput): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 16;
  const bottomMargin = 18;
  const maxContentW = pageWidth - marginX * 2;
  let y = 18;

  const eventNameSafe = toPdfSafeText(input.eventName || 'Pelatihan Interaktif UMKM');
  const clientNameSafe = toPdfSafeText(input.clientName || input.organizerName || 'Mitra Penyelenggara');
  const organizerSafe = toPdfSafeText(input.organizerName || 'obeeAcademy | Obeecreatives');
  const dateSafe = toPdfSafeText(
    input.eventDate ||
      new Date().toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
  );
  const locationSafe = toPdfSafeText(input.eventLocation || '');

  const drawContinuationHeader = () => {
    pdf.setFillColor(31, 58, 95);
    pdf.rect(marginX, 10, maxContentW, 0.7, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.2);
    pdf.setTextColor(100, 116, 139);
    pdf.text(`LAPORAN LPJ PELATIHAN: ${clientNameSafe}`, marginX, 8.5);
    pdf.setFont('helvetica', 'normal');
    pdf.text(organizerSafe, pageWidth - marginX, 8.5, { align: 'right' });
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

  // Header Banner (Page 1)
  pdf.setFillColor(31, 58, 95);
  pdf.rect(0, 0, pageWidth, 35, 'F');
  pdf.setFillColor(242, 140, 40);
  pdf.rect(0, 33, pageWidth, 2, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13.5);
  pdf.text('LAPORAN REKAPITULASI KEGIATAN PELATIHAN (LPJ)', marginX, 13);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.text(`Instansi / Mitra: ${clientNameSafe} | Penyelenggara: ${organizerSafe}`, marginX, 20);
  pdf.text(
    `Tanggal: ${dateSafe}${locationSafe ? ` | Lokasi: ${locationSafe}` : ''} | Kode Sesi: ${toPdfSafeText(
      input.eventCode
    )}`,
    marginX,
    26.5
  );

  y = 42;

  // Event Title & Executive Box
  const titleLines = measureLines(eventNameSafe, maxContentW - 9, 11.5, true);
  const titleBoxH = Math.max(16, titleLines.length * 5 + 8);
  pdf.setFillColor(248, 250, 252);
  pdf.setDrawColor(203, 213, 225);
  pdf.roundedRect(marginX, y, maxContentW, titleBoxH, 2.5, 2.5, 'FD');
  let ty = y + 6.5;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11.5);
  pdf.setTextColor(31, 58, 95);
  for (const line of titleLines) {
    pdf.text(line, marginX + 4.5, ty);
    ty += 5;
  }
  y += titleBoxH + 6;

  // Participation KPIs
  const realAnswers = input.answers.filter(
    (a) => a.status !== 'hidden' && !a.participantId?.startsWith('seed_')
  );
  const effectiveAnswers =
    realAnswers.length > 0
      ? realAnswers
      : input.answers.filter((a) => a.status !== 'hidden');

  const realQna = input.qnaList.filter(
    (q) => q.status !== 'hidden' && !q.participantId?.startsWith('seed_qna_')
  );
  const effectiveQna =
    realQna.length > 0
      ? realQna
      : input.qnaList.filter((q) => q.status !== 'hidden');

  const uniqueParticipants = new Set<string>();
  effectiveAnswers.forEach((a) => a.participantId && uniqueParticipants.add(a.participantId));
  effectiveQna.forEach((q) => q.participantId && uniqueParticipants.add(q.participantId));
  input.pollVotes.forEach((v) => v.participantId && uniqueParticipants.add(v.participantId));

  const analyses = (input.worksheetAnalyses || []).filter(
    (rec) => !rec.eventCode || rec.eventCode === input.eventCode || input.eventCode === 'default'
  );
  const avgScore =
    analyses.length > 0
      ? Math.round(
          analyses.reduce((sum, r) => sum + (r.analysis.completenessScore || 0), 0) /
            analyses.length
        )
      : null;

  drawSectionHeading('RINGKASAN PARTISIPASI & STATISTIK KELAS', [31, 58, 95], 24);
  const kpiGap = 3.5;
  const kpiCount = avgScore !== null ? 5 : 4;
  const kpiW = (maxContentW - kpiGap * (kpiCount - 1)) / kpiCount;
  const kpiH = 19;
  const kpis = [
    { label: 'Responden Unik', val: String(uniqueParticipants.size), color: [31, 58, 95] as [number, number, number] },
    { label: 'Jawaban Tugas', val: String(effectiveAnswers.length), color: [15, 118, 110] as [number, number, number] },
    { label: 'Pertanyaan Q&A', val: String(effectiveQna.length), color: [242, 140, 40] as [number, number, number] },
    { label: 'Suara Polling', val: String(input.pollVotes.length), color: [37, 99, 235] as [number, number, number] },
    ...(avgScore !== null
      ? [{ label: 'Rata2 Bedah AI', val: `${avgScore}/100`, color: [16, 185, 129] as [number, number, number] }]
      : []),
  ];

  ensureSpace(kpiH + 6);
  kpis.forEach((kpi, idx) => {
    const kx = marginX + idx * (kpiW + kpiGap);
    pdf.setFillColor(248, 250, 252);
    pdf.setDrawColor(226, 232, 240);
    pdf.roundedRect(kx, y, kpiW, kpiH, 2, 2, 'FD');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13.5);
    pdf.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
    pdf.text(kpi.val, kx + kpiW / 2, y + 9.5, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.4);
    pdf.setTextColor(71, 85, 105);
    pdf.text(kpi.label, kx + kpiW / 2, y + 15.2, { align: 'center' });
  });
  y += kpiH + 7;

  // Live Polling Recap
  if (input.polls.length > 0 && input.pollVotes.length > 0) {
    drawSectionHeading('REKAPITULASI LIVE POLLING & ASPIRASI PESERTA', [31, 58, 95], 22);
    input.polls.forEach((poll) => {
      const votesForPoll = input.pollVotes.filter((v) => v.pollId === poll.id);
      if (votesForPoll.length === 0) return;

      const qLines = measureLines(`${poll.title} (${votesForPoll.length} suara)`, maxContentW, 9.6, true);
      ensureSpace(qLines.length * 4.4 + 14);
      drawTextLines(qLines, marginX, 9.6, 4.4, [31, 58, 95], true);
      y += 1;

      if (poll.type === 'wordcloud') {
        const counts = new Map<string, number>();
        votesForPoll.forEach((v) => {
          const word = toPdfSafeText(v.customWord || v.optionId || '').trim();
          if (word) counts.set(word, (counts.get(word) || 0) + 1);
        });
        const topWords = Array.from(counts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([w, c]) => `${w} (${c}x)`)
          .join(', ');
        const wordLines = measureLines(`Kata populer: ${topWords || '-'}`, maxContentW - 4, 8.9, false);
        drawTextLines(wordLines, marginX + 4, 8.9, 4.1, [51, 65, 85], false);
      } else {
        poll.options.forEach((opt) => {
          const cnt = votesForPoll.filter((v) => v.optionId === opt.id).length;
          const pct = Math.round((cnt / Math.max(1, votesForPoll.length)) * 100);
          ensureSpace(7);
          const optText = toPdfSafeText(`${opt.label}: ${cnt} suara (${pct}%)`);
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(8.7);
          pdf.setTextColor(51, 65, 85);
          pdf.text(optText, marginX + 4, y);
          y += 3.2;
          pdf.setFillColor(226, 232, 240);
          pdf.roundedRect(marginX + 4, y - 1.5, maxContentW - 8, 1.8, 0.9, 0.9, 'F');
          if (pct > 0) {
            pdf.setFillColor(242, 140, 40);
            pdf.roundedRect(
              marginX + 4,
              y - 1.5,
              Math.max(2, ((maxContentW - 8) * pct) / 100),
              1.8,
              0.9,
              0.9,
              'F'
            );
          }
          y += 3.6;
        });
      }
      y += 2.5;
    });
    y += 2;
  }

  // Highlighted Worksheet Answers
  if (effectiveAnswers.length > 0) {
    drawSectionHeading('SOROTAN JAWABAN LEMBAR KERJA PESERTA', [15, 118, 110], 24);
    const prioritized = [...effectiveAnswers]
      .sort((a, b) => Number(b.star) - Number(a.star) || (b.likes || 0) - (a.likes || 0) || b.ts - a.ts)
      .slice(0, 14);

    prioritized.forEach((ans, idx) => {
      const qTitle = input.questions[ans.q]?.questionText || `Pertanyaan #${ans.q + 1}`;
      const bizLabel = ans.businessName || 'Peserta UMKM';
      const headerText = `${idx + 1}. [${bizLabel}] ${ans.star ? '(Spotlight) ' : ''}${qTitle}`;
      const headerLines = measureLines(headerText, maxContentW - 7, 8.9, true);
      const ansLines = measureLines(`Jawaban: "${ans.text}"${ans.subText ? ` | Catatan: ${ans.subText}` : ''}`, maxContentW - 7, 8.8, false);
      const mentorLines = ans.mentorNote
        ? measureLines(`Catatan Mentor: ${ans.mentorNote}`, maxContentW - 7, 8.4, false)
        : [];
      const cardH =
        headerLines.length * 4 +
        ansLines.length * 4 +
        mentorLines.length * 3.8 +
        7;

      ensureSpace(cardH + 3);
      const boxY = y;
      pdf.setFillColor(248, 250, 252);
      pdf.setDrawColor(226, 232, 240);
      pdf.roundedRect(marginX, boxY, maxContentW, cardH, 2, 2, 'FD');

      y = boxY + 4.8;
      drawTextLines(headerLines, marginX + 3.5, 8.9, 4, [31, 58, 95], true);
      drawTextLines(ansLines, marginX + 3.5, 8.8, 4, [30, 41, 59], false);
      if (mentorLines.length > 0) {
        drawTextLines(mentorLines, marginX + 3.5, 8.4, 3.8, [15, 118, 110], false);
      }
      y = Math.max(y + 2.5, boxY + cardH + 2.8);
    });
    y += 2;
  }

  // Top Q&A Summary
  if (effectiveQna.length > 0) {
    drawSectionHeading('REKAP PERTANYAAN Q&A TERATAS PESERTA', [180, 83, 9], 20);
    const topQna = [...effectiveQna]
      .sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0) || b.ts - a.ts)
      .slice(0, 10);

    topQna.forEach((qItem, idx) => {
      const who = qItem.isAnonymous ? 'Anonim' : qItem.authorName || 'Peserta';
      const lineText = `${idx + 1}. (${qItem.upvotes || 0} dukungan) [${who}] ${qItem.text}${
        qItem.status === 'answered' ? ' [Sudah Terjawab]' : ''
      }`;
      const lines = measureLines(lineText, maxContentW - 4, 9, false);
      ensureSpace(lines.length * 4.2 + 2);
      drawTextLines(lines, marginX + 2, 9, 4.2, [30, 41, 59], false);
      y += 1.5;
    });
    y += 3;
  }

  // Worksheet AI Grading Summary
  if (analyses.length > 0) {
    drawSectionHeading('REKAP EVALUASI BEDAH TUGAS PESERTA (AI)', [31, 58, 95], 24);
    analyses.slice(0, 15).forEach((rec, idx) => {
      const title = `${idx + 1}. ${rec.analysis.brandName} (${rec.analysis.participantName}) — Skor: ${rec.analysis.completenessScore}/100 [${rec.analysis.rubricVerdict}]`;
      const summary = rec.analysis.facilitatorSignOffNote || rec.analysis.documentSummary;
      const tLines = measureLines(title, maxContentW - 7, 9, true);
      const sLines = measureLines(summary, maxContentW - 7, 8.4, false);
      const boxH = tLines.length * 4.1 + sLines.length * 3.8 + 6.5;

      ensureSpace(boxH + 3);
      const boxY = y;
      pdf.setFillColor(241, 245, 249);
      pdf.setDrawColor(203, 213, 225);
      pdf.roundedRect(marginX, boxY, maxContentW, boxH, 2, 2, 'FD');
      y = boxY + 4.8;
      drawTextLines(tLines, marginX + 3.5, 9, 4.1, [31, 58, 95], true);
      drawTextLines(sLines, marginX + 3.5, 8.4, 3.8, [51, 65, 85], false);
      y = Math.max(y + 2.5, boxY + boxH + 2.8);
    });
    y += 3;
  }

  // Sign-off Block
  ensureSpace(28);
  pdf.setDrawColor(203, 213, 225);
  pdf.roundedRect(marginX, y, maxContentW, 24, 2.5, 2.5, 'D');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.8);
  pdf.setTextColor(31, 58, 95);
  pdf.text('PENGESAHAN LAPORAN KEGIATAN', marginX + 4, y + 6);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.4);
  pdf.setTextColor(71, 85, 105);
  pdf.text(`Disusun otomatis oleh sistem ${organizerSafe}`, marginX + 4, y + 11.5);
  pdf.text(`Perwakilan Panitia / ${clientNameSafe}`, pageWidth - marginX - 4, y + 19.5, {
    align: 'right',
  });
  pdf.text('Mentor / Fasilitator Utama', marginX + 4, y + 19.5);

  // Page Footers
  const totalPages = pdf.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    pdf.setPage(p);
    pdf.setDrawColor(226, 232, 240);
    pdf.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text(`${organizerSafe} • Laporan LPJ Pelatihan`, marginX, pageHeight - 7.5);
    pdf.text(`Halaman ${p} dari ${totalPages}`, pageWidth - marginX, pageHeight - 7.5, {
      align: 'right',
    });
  }

  const slug = (clientNameSafe || eventNameSafe || 'pelatihan')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  pdf.save(`Laporan_LPJ_Pelatihan_${slug || 'acara'}.pdf`);
}
