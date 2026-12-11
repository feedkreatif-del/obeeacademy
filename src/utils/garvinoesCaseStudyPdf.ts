import { jsPDF } from 'jspdf';
import { GARVINOES_VP_CASE_STUDY } from '../data/garvinoesCaseStudy';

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
    .replace(/\u00B1/g, '+/-')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2013\u2014\u2022]/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export function exportGarvinoesCaseStudyPdf(options?: {
  seminarTitle?: string;
  organizerName?: string;
}): void {
  const cs = GARVINOES_VP_CASE_STUDY;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 16;
  const bottomMargin = 18;
  const maxContentW = pageWidth - marginX * 2;
  let y = 16;

  const seminarSafe = toPdfSafeText(
    options?.seminarTitle || 'Kenapa Pembeli Harus Pilih Kamu? (Value Proposition UMKM)'
  );
  const organizerSafe = toPdfSafeText(
    options?.organizerName || 'Seri PartnerUp | obeeAcademy'
  );

  const drawContinuationHeader = () => {
    pdf.setFillColor(31, 58, 95);
    pdf.rect(marginX, 10, maxContentW, 0.7, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.2);
    pdf.setTextColor(100, 116, 139);
    pdf.text('STUDI KASUS VALUE PROPOSITION: GARVINOES (EDISI REVISI)', marginX, 8.5);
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

  const drawSectionHeading = (kicker: string, title: string) => {
    ensureSpace(16);
    y += 2;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(242, 140, 40);
    pdf.text(toPdfSafeText(kicker), marginX, y);
    y += 4.5;
    const titleLines = measureLines(title, maxContentW, 13.5, true);
    drawTextLines(titleLines, marginX, 13.5, 5.8, [31, 58, 95], true);
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.35);
    pdf.line(marginX, y - 1.5, pageWidth - marginX, y - 1.5);
    y += 3.5;
  };

  // ======================== COVER / HERO BANNER ========================
  pdf.setFillColor(31, 58, 95);
  pdf.roundedRect(marginX, y, maxContentW, 48, 3, 3, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.2);
  pdf.setTextColor(242, 140, 40);
  pdf.text(toPdfSafeText(cs.badge), marginX + 6, y + 7);

  const heroTitleLines = measureLines(cs.articleTitle, maxContentW - 12, 13.2, true);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13.2);
  pdf.setTextColor(255, 255, 255);
  let hy = y + 13.5;
  for (const line of heroTitleLines.slice(0, 3)) {
    pdf.text(line, marginX + 6, hy);
    hy += 5.5;
  }

  const heroSubLines = measureLines(cs.articleSubtitle, maxContentW - 12, 9, false);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(226, 232, 240);
  hy += 1.5;
  for (const line of heroSubLines.slice(0, 3)) {
    pdf.text(line, marginX + 6, hy);
    hy += 4.2;
  }

  y += 53;

  // Editorial Context Box
  const noteLines = measureLines(
    `${cs.brandMeta}  |  Materi Acuan: ${seminarSafe} (${organizerSafe})`,
    maxContentW - 8,
    8.5,
    true
  );
  const editorialLines = measureLines(cs.editorialNote, maxContentW - 8, 8.8, false);
  const boxH = 7 + noteLines.length * 4 + editorialLines.length * 4.2 + 3;
  pdf.setFillColor(255, 247, 236);
  pdf.setDrawColor(242, 140, 40);
  pdf.setLineWidth(0.35);
  pdf.roundedRect(marginX, y, maxContentW, boxH, 2.5, 2.5, 'FD');

  let cy = y + 5.5;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.5);
  pdf.setTextColor(31, 58, 95);
  for (const l of noteLines) {
    pdf.text(l, marginX + 4, cy);
    cy += 4;
  }
  cy += 1;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.8);
  pdf.setTextColor(71, 85, 105);
  for (const l of editorialLines) {
    pdf.text(l, marginX + 4, cy);
    cy += 4.2;
  }
  y += boxH + 7;

  // ======================== 1. DUA KALIMAT VP PER SEGMEN ========================
  drawSectionHeading(
    'BAGIAN 1 · RUMUS KALIMAT VALUE PROPOSITION (1 SEGMEN = 1 FOKUS)',
    'Pemisahan Kalimat VP Tajam untuk 2 Target Pembeli Garvinoes'
  );

  for (const seg of cs.segments) {
    const vpLines = measureLines(`"${seg.vpFormulaSentence}"`, maxContentW - 10, 9.5, true);
    const jobLines = measureLines(
      `Tugas Pembeli: ${seg.buyerJob}  |  Keraguan Utama: ${seg.keyDoubt}`,
      maxContentW - 10,
      8.6,
      false
    );
    const proofLinesList = seg.supportingProofs.map((p) =>
      measureLines(`- ${p}`, maxContentW - 10, 8.5, false)
    );
    const totalProofLines = proofLinesList.reduce((acc, arr) => acc + arr.length, 0);
    const segCardH =
      14 + vpLines.length * 4.4 + jobLines.length * 4 + totalProofLines * 4 + 6;

    ensureSpace(segCardH + 3);
    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.35);
    pdf.roundedRect(marginX, y, maxContentW, segCardH, 2.5, 2.5, 'FD');

    let sy = y + 6;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(42, 157, 143);
    pdf.text(toPdfSafeText(seg.segmentLabel), marginX + 5, sy);
    sy += 4.5;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(100, 116, 139);
    pdf.text(toPdfSafeText(`Target: ${seg.targetBuyer}`), marginX + 5, sy);
    sy += 5;

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(31, 58, 95);
    for (const l of vpLines) {
      pdf.text(l, marginX + 5, sy);
      sy += 4.4;
    }
    sy += 1.5;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.6);
    pdf.setTextColor(51, 65, 85);
    for (const l of jobLines) {
      pdf.text(l, marginX + 5, sy);
      sy += 4;
    }
    sy += 1;

    for (const arr of proofLinesList) {
      for (const l of arr) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8.5);
        pdf.setTextColor(31, 58, 95);
        pdf.text(l, marginX + 5, sy);
        sy += 4;
      }
    }

    y += segCardH + 4;
  }

  // ======================== 2. HITUNG PER PEMAKAIAN ========================
  drawSectionHeading(
    'BAGIAN 2 · TRIK RATIONAL VALUE (HITUNG PER PEMAKAIAN)',
    'Membuktikan Investasi Rp1,885 Jt - Rp2,5 Jt Lebih Hemat daripada Jam Murah'
  );

  const comp = cs.costPerUseComparison;
  const colW = (maxContentW - 4) / 2;
  const leftTitleL = measureLines(comp.cheapTitle, colW - 8, 9.5, true);
  const leftSubL = measureLines(comp.cheapSubtitle, colW - 8, 8.2, false);
  const leftMathL = measureLines(comp.cheapMath, colW - 8, 8.8, false);
  const rightTitleL = measureLines(comp.garvinoesTitle, colW - 8, 9.5, true);
  const rightSubL = measureLines(comp.garvinoesSubtitle, colW - 8, 8.2, false);
  const rightMathL = measureLines(comp.garvinoesMath, colW - 8, 8.8, false);

  const leftH = 10 + leftTitleL.length * 4.2 + leftSubL.length * 3.8 + leftMathL.length * 4.2 + 4;
  const rightH = 10 + rightTitleL.length * 4.2 + rightSubL.length * 3.8 + rightMathL.length * 4.2 + 4;
  const compCardH = Math.max(leftH, rightH);

  ensureSpace(compCardH + 5);
  // Left (Red-tinted)
  pdf.setFillColor(253, 232, 232);
  pdf.setDrawColor(252, 165, 165);
  pdf.roundedRect(marginX, y, colW, compCardH, 2.5, 2.5, 'FD');
  let ly = y + 6;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.setTextColor(153, 27, 27);
  for (const l of leftTitleL) {
    pdf.text(l, marginX + 4, ly);
    ly += 4.2;
  }
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.2);
  pdf.setTextColor(127, 29, 29);
  for (const l of leftSubL) {
    pdf.text(l, marginX + 4, ly);
    ly += 3.8;
  }
  ly += 1.5;
  pdf.setFontSize(8.8);
  pdf.setTextColor(31, 58, 95);
  for (const l of leftMathL) {
    pdf.text(l, marginX + 4, ly);
    ly += 4.2;
  }

  // Right (Teal-tinted)
  const rightX = marginX + colW + 4;
  pdf.setFillColor(227, 245, 242);
  pdf.setDrawColor(42, 157, 143);
  pdf.roundedRect(rightX, y, colW, compCardH, 2.5, 2.5, 'FD');
  let ry = y + 6;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.setTextColor(29, 111, 101);
  for (const l of rightTitleL) {
    pdf.text(l, rightX + 4, ry);
    ry += 4.2;
  }
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.2);
  pdf.setTextColor(31, 58, 95);
  for (const l of rightSubL) {
    pdf.text(l, rightX + 4, ry);
    ry += 3.8;
  }
  ry += 1.5;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.8);
  pdf.setTextColor(31, 58, 95);
  for (const l of rightMathL) {
    pdf.text(l, rightX + 4, ry);
    ry += 4.2;
  }

  y += compCardH + 7;

  // ======================== 3. ARTIKEL LENGKAP EDISI REVISI ========================
  drawSectionHeading(
    'BAGIAN 3 · NASKAH ARTIKEL LENGKAP (SUDAH MEMENUHI PARAMETER VALUE PROPOSITION)',
    cs.articleTitle
  );

  for (const sec of cs.articleSections) {
    ensureSpace(18);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(42, 157, 143);
    pdf.text(toPdfSafeText(`${sec.numberLabel}  |  Fokus: ${sec.vpAngle}`), marginX, y);
    y += 4.5;

    const headLines = measureLines(sec.heading, maxContentW, 11.2, true);
    drawTextLines(headLines, marginX, 11.2, 5, [31, 58, 95], true);
    y += 1;

    for (const para of sec.paragraphs) {
      const pLines = measureLines(para, maxContentW, 9.4, false);
      drawTextLines(pLines, marginX, 9.4, 4.4, [51, 65, 85], false);
      y += 2;
    }

    if (sec.calloutTitle && sec.calloutPoints && sec.calloutPoints.length > 0) {
      const cTitleLines = measureLines(sec.calloutTitle, maxContentW - 10, 9.2, true);
      const cPointsWrapped = sec.calloutPoints.map((pt) =>
        measureLines(`+ ${pt}`, maxContentW - 10, 8.6, false)
      );
      const cPointsCount = cPointsWrapped.reduce((s, a) => s + a.length, 0);
      const calloutH = 7 + cTitleLines.length * 4.3 + cPointsCount * 4 + 3;

      ensureSpace(calloutH + 3);
      pdf.setFillColor(248, 250, 252);
      pdf.setDrawColor(203, 213, 225);
      pdf.roundedRect(marginX, y, maxContentW, calloutH, 2, 2, 'FD');

      let coy = y + 5.5;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.2);
      pdf.setTextColor(31, 58, 95);
      for (const l of cTitleLines) {
        pdf.text(l, marginX + 5, coy);
        coy += 4.3;
      }
      coy += 0.8;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.6);
      pdf.setTextColor(51, 65, 85);
      for (const arr of cPointsWrapped) {
        for (const l of arr) {
          pdf.text(l, marginX + 5, coy);
          coy += 4;
        }
      }
      y += calloutH + 4;
    }

    y += 2;
  }

  // ======================== 4. AUDIT SEBELUM VS SESUDAH & 3 ALAT UJI ========================
  drawSectionHeading(
    'BAGIAN 4 · BEDAH PERUBAHAN & UJI 3 PERTANYAAN KURIKULUM',
    'Mengapa Artikel Revisi Ini Lolos Parameter Value Proposition'
  );

  for (const audit of cs.parameterAudits) {
    const pLines = measureLines(`${audit.parameter} (${audit.curriculumRef})`, maxContentW - 8, 9.2, true);
    const bLines = measureLines(`Sebelum: ${audit.beforeWeakness}`, maxContentW - 8, 8.5, false);
    const aLines = measureLines(`Sesudah: ${audit.afterRewrite}`, maxContentW - 8, 8.5, false);
    const aCardH = 7 + pLines.length * 4.2 + bLines.length * 4 + aLines.length * 4 + 4;

    ensureSpace(aCardH + 3);
    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(226, 232, 240);
    pdf.roundedRect(marginX, y, maxContentW, aCardH, 2, 2, 'FD');

    let ay = y + 5.5;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.2);
    pdf.setTextColor(31, 58, 95);
    for (const l of pLines) {
      pdf.text(l, marginX + 4, ay);
      ay += 4.2;
    }
    ay += 0.5;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(185, 28, 28);
    for (const l of bLines) {
      pdf.text(l, marginX + 4, ay);
      ay += 4;
    }
    pdf.setTextColor(21, 128, 61);
    for (const l of aLines) {
      pdf.text(l, marginX + 4, ay);
      ay += 4;
    }
    y += aCardH + 3;
  }

  y += 2;
  for (const t of cs.threeTestsAudit) {
    const tNameL = measureLines(t.testName, maxContentW - 8, 9.2, true);
    const tQueL = measureLines(`Pertanyaan Uji: ${t.question}`, maxContentW - 8, 8.5, false);
    const tVerL = measureLines(t.verdict, maxContentW - 8, 8.6, true);
    const tH = 6.5 + tNameL.length * 4.2 + tQueL.length * 4 + tVerL.length * 4.1 + 3;

    ensureSpace(tH + 3);
    pdf.setFillColor(227, 245, 242);
    pdf.setDrawColor(42, 157, 143);
    pdf.roundedRect(marginX, y, maxContentW, tH, 2, 2, 'FD');

    let ty = y + 5.5;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.2);
    pdf.setTextColor(31, 58, 95);
    for (const l of tNameL) {
      pdf.text(l, marginX + 4, ty);
      ty += 4.2;
    }
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(71, 85, 105);
    for (const l of tQueL) {
      pdf.text(l, marginX + 4, ty);
      ty += 4;
    }
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.6);
    pdf.setTextColor(29, 111, 101);
    for (const l of tVerL) {
      pdf.text(l, marginX + 4, ty);
      ty += 4.1;
    }
    y += tH + 3;
  }

  // ======================== 5. PENERAPAN 4 TITIK TEMU PEMBELI ========================
  drawSectionHeading(
    'BAGIAN 5 · PENERAPAN LANGSUNG DI 4 TITIK TEMU PEMBELI',
    'Salin & Terapkan Value Proposition Garvinoes ke Saluran Penjualan'
  );

  for (const tp of cs.touchpoints) {
    const chLines = measureLines(`${tp.channel} — ${tp.purpose}`, maxContentW - 8, 9, true);
    const copyLines = measureLines(tp.readyToUseCopy, maxContentW - 10, 8.7, false);
    const tpH = 7 + chLines.length * 4.2 + copyLines.length * 4.1 + 5;

    ensureSpace(tpH + 3);
    pdf.setFillColor(255, 247, 236);
    pdf.setDrawColor(242, 140, 40);
    pdf.roundedRect(marginX, y, maxContentW, tpH, 2, 2, 'FD');

    let tpy = y + 5.5;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.setTextColor(31, 58, 95);
    for (const l of chLines) {
      pdf.text(l, marginX + 4, tpy);
      tpy += 4.2;
    }
    tpy += 1;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.7);
    pdf.setTextColor(51, 65, 85);
    for (const l of copyLines) {
      pdf.text(l, marginX + 5, tpy);
      tpy += 4.1;
    }
    y += tpH + 3.5;
  }

  // Page Footers
  const totalPages = pdf.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    pdf.setPage(p);
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.3);
    pdf.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text(
      `Contoh Studi Kasus Value Proposition · ${organizerSafe}`,
      marginX,
      pageHeight - 8.5
    );
    pdf.text(`Halaman ${p} / ${totalPages}`, pageWidth - marginX, pageHeight - 8.5, {
      align: 'right',
    });
  }

  pdf.save('Studi-Kasus-Value-Proposition-Garvinoes-obeeAcademy.pdf');
}
