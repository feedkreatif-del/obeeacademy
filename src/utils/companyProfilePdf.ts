import { jsPDF } from 'jspdf';
import {
  CompanyProfileConfig,
  ProposalSegmentId,
  SavedMaterial,
} from '../types';
import {
  CLIENT_DELIVERABLES,
  CONVENTIONAL_VS_OBEE_COMPARISON,
  EXECUTION_STAGES,
  PROPOSAL_SEGMENT_PRESETS,
  TEACHING_PILLARS,
  getPackageInvestmentLabel,
  groupMaterialsByCluster,
} from './companyProfile';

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

export interface ExportCompanyProfilePdfInput {
  profile: CompanyProfileConfig;
  segmentId: ProposalSegmentId;
  recipientOrg: string;
  recipientContactPerson?: string;
  proposalNumber?: string;
  proposalDate?: string;
  customNote?: string;
  selectedMaterials: SavedMaterial[];
  profileUrl: string;
}

export function exportCompanyProfilePdf(input: ExportCompanyProfilePdfInput): void {
  const { profile } = input;
  const segment = PROPOSAL_SEGMENT_PRESETS[input.segmentId] || PROPOSAL_SEGMENT_PRESETS.umum;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 16;
  const bottomMargin = 18;
  const maxContentW = pageWidth - marginX * 2;
  let y = 18;

  const recipientOrgSafe = toPdfSafeText(
    input.recipientOrg.trim() || segment.recipientPlaceholder
  );
  const recipientPersonSafe = toPdfSafeText(input.recipientContactPerson || '');
  const brandSafe = toPdfSafeText(profile.brandName || 'obeeAcademy');
  const parentSafe = toPdfSafeText(profile.parentBrand || 'Part of Obeecreatives');
  const dateSafe = toPdfSafeText(
    input.proposalDate ||
      new Date().toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
  );

  const drawContinuationHeader = () => {
    pdf.setFillColor(31, 58, 95);
    pdf.rect(marginX, 10, maxContentW, 0.7, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.2);
    pdf.setTextColor(100, 116, 139);
    pdf.text(`PROPOSAL PENAWARAN: ${recipientOrgSafe}`, marginX, 8.5);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`${brandSafe} (${parentSafe})`, pageWidth - marginX, 8.5, { align: 'right' });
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
    accentColor: [number, number, number] = [31, 58, 95],
    minFollowMm = 20
  ) => {
    ensureSpace(minFollowMm + 8);
    pdf.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
    pdf.rect(marginX, y - 3.3, 1.5, 4.4, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10.5);
    pdf.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    pdf.text(toPdfSafeText(title), marginX + 3.8, y);
    y += 5.8;
  };

  // ================= PAGE 1: COVER & EXECUTIVE SUMMARY =================
  pdf.setFillColor(31, 58, 95);
  pdf.rect(0, 0, pageWidth, 46, 'F');
  pdf.setFillColor(242, 140, 40);
  pdf.rect(0, 44, pageWidth, 2.2, 'F');

  pdf.setTextColor(242, 140, 40);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.8);
  pdf.text(toPdfSafeText(`${brandSafe.toUpperCase()}  •  ${parentSafe.toUpperCase()}`), marginX, 12);

  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(16.5);
  pdf.text('COMPANY PROFILE & PROPOSAL PELATIHAN', marginX, 21.5);

  const taglineLines = measureLines(profile.tagline, maxContentW, 9.6, false);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.6);
  pdf.setTextColor(226, 232, 240);
  pdf.text(taglineLines[0] || '', marginX, 28.5);
  if (taglineLines[1]) {
    pdf.text(taglineLines[1], marginX, 33);
  }

  pdf.setFontSize(8.4);
  pdf.setTextColor(203, 213, 225);
  pdf.text(
    toPdfSafeText(`Segmen Program: ${segment.label}  |  Tanggal: ${dateSafe}`),
    marginX,
    39.5
  );

  y = 54;

  // Recipient Card
  const recipientDetailLines: string[] = [
    `Kepada Yth: ${recipientPersonSafe ? `${recipientPersonSafe} — ` : ''}${recipientOrgSafe}`,
    `Fokus Program: ${segment.heroHeadline}`,
  ];
  if (input.proposalNumber?.trim()) {
    recipientDetailLines.push(`No. Dokumen: ${toPdfSafeText(input.proposalNumber)}`);
  }
  const customNoteSafe = toPdfSafeText(input.customNote || '');
  const customNoteLines = customNoteSafe
    ? measureLines(`Catatan Penawaran: ${customNoteSafe}`, maxContentW - 10, 8.8, false)
    : [];

  const recCardH =
    12 + recipientDetailLines.length * 4.8 + (customNoteLines.length > 0 ? customNoteLines.length * 4.1 + 3 : 0);
  pdf.setFillColor(248, 250, 252);
  pdf.setDrawColor(203, 213, 225);
  pdf.roundedRect(marginX, y, maxContentW, recCardH, 2.5, 2.5, 'FD');
  pdf.setFillColor(242, 140, 40);
  pdf.rect(marginX, y + 2, 1.4, recCardH - 4, 'F');

  let ry = y + 6.5;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.8);
  pdf.setTextColor(31, 58, 95);
  pdf.text(recipientDetailLines[0], marginX + 5.5, ry);
  ry += 5;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(51, 65, 85);
  for (let i = 1; i < recipientDetailLines.length; i++) {
    pdf.text(recipientDetailLines[i], marginX + 5.5, ry);
    ry += 4.6;
  }
  if (customNoteLines.length > 0) {
    ry += 1;
    pdf.setFontSize(8.8);
    pdf.setTextColor(71, 85, 105);
    customNoteLines.forEach((ln) => {
      pdf.text(ln, marginX + 5.5, ry);
      ry += 4.1;
    });
  }
  y += recCardH + 7;

  // Segment Opening Letter
  drawSectionHeading('SURAT PENGANTAR & RINGKASAN EKSEKUTIF', [31, 58, 95], 28);
  const openLines = measureLines(segment.openingParagraph, maxContentW, 9.4, false);
  drawTextLines(openLines, marginX, 9.4, 4.4, [30, 41, 59], false);
  y += 3;

  // Key Segment Priorities Box
  const prioInnerW = maxContentW - 10;
  const measuredPrios = segment.keyPriorities.map((p) =>
    measureLines(`+ ${p}`, prioInnerW, 8.9, false)
  );
  const prioBoxH =
    11 + measuredPrios.reduce((acc, lines) => acc + lines.length * 4.1 + 1.5, 0);
  ensureSpace(prioBoxH + 4);
  pdf.setFillColor(240, 253, 250);
  pdf.setDrawColor(153, 246, 228);
  pdf.roundedRect(marginX, y, maxContentW, prioBoxH, 2.5, 2.5, 'FD');
  let py = y + 6;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(15, 118, 110);
  pdf.text(`Nilai Tambah Utama untuk ${segment.shortLabel}:`, marginX + 5, py);
  py += 5;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.9);
  pdf.setTextColor(30, 41, 59);
  measuredPrios.forEach((lines) => {
    lines.forEach((ln) => {
      pdf.text(ln, marginX + 5, py);
      py += 4.1;
    });
    py += 1.2;
  });
  y += prioBoxH + 7;

  // About, Vision & Mission
  drawSectionHeading(`TENTANG ${brandSafe.toUpperCase()}`, [31, 58, 95], 32);
  const aboutLines = measureLines(profile.aboutSummary, maxContentW, 9.3, false);
  drawTextLines(aboutLines, marginX, 9.3, 4.3, [30, 41, 59], false);
  y += 3;

  const visionLines = measureLines(`Visi: ${profile.vision}`, maxContentW - 8, 9.1, false);
  const missionMeasure = profile.missionPoints.map((m, i) =>
    measureLines(`${i + 1}. ${m}`, maxContentW - 8, 8.9, false)
  );
  const vmH =
    10 +
    visionLines.length * 4.2 +
    missionMeasure.reduce((acc, lns) => acc + lns.length * 4.1 + 1.2, 0);
  ensureSpace(vmH + 5);
  pdf.setFillColor(255, 247, 236);
  pdf.setDrawColor(253, 213, 177);
  pdf.roundedRect(marginX, y, maxContentW, vmH, 2.5, 2.5, 'FD');
  let vmy = y + 6;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.1);
  pdf.setTextColor(31, 58, 95);
  visionLines.forEach((ln) => {
    pdf.text(ln, marginX + 4.5, vmy);
    vmy += 4.2;
  });
  vmy += 2;
  pdf.setFont('helvetica', 'bold');
  pdf.text('Misi Kami:', marginX + 4.5, vmy);
  vmy += 4.4;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.9);
  pdf.setTextColor(51, 65, 85);
  missionMeasure.forEach((lns) => {
    lns.forEach((ln) => {
      pdf.text(ln, marginX + 4.5, vmy);
      vmy += 4.1;
    });
    vmy += 1;
  });
  y += vmH + 8;

  // ================= COMPARISON TABLE =================
  drawSectionHeading('MENGAPA PELATIHAN OBEEACADEMY BERBEDA', [31, 58, 95], 34);
  const colAspectW = 36;
  const colOtherW = (maxContentW - colAspectW) / 2;

  ensureSpace(10);
  pdf.setFillColor(31, 58, 95);
  pdf.rect(marginX, y, maxContentW, 7.5, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.4);
  pdf.setTextColor(255, 255, 255);
  pdf.text('Aspek', marginX + 2.5, y + 5);
  pdf.text('Pelatihan Konvensional', marginX + colAspectW + 2.5, y + 5);
  pdf.text('Sistem obeeAcademy', marginX + colAspectW + colOtherW + 2.5, y + 5);
  y += 7.5;

  CONVENTIONAL_VS_OBEE_COMPARISON.forEach((row, idx) => {
    const aLines = measureLines(row.aspect, colAspectW - 4, 8.4, true);
    const cLines = measureLines(row.conventional, colOtherW - 5, 8.3, false);
    const oLines = measureLines(row.obeeAcademy, colOtherW - 5, 8.3, false);
    const maxRowLines = Math.max(aLines.length, cLines.length, oLines.length);
    const rowH = maxRowLines * 3.9 + 5;

    ensureSpace(rowH);
    pdf.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    pdf.setDrawColor(226, 232, 240);
    pdf.rect(marginX, y, maxContentW, rowH, 'FD');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.4);
    pdf.setTextColor(31, 58, 95);
    aLines.forEach((ln, li) => pdf.text(ln, marginX + 2.5, y + 4.4 + li * 3.9));

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.3);
    pdf.setTextColor(100, 116, 139);
    cLines.forEach((ln, li) => pdf.text(ln, marginX + colAspectW + 2.5, y + 4.4 + li * 3.9));

    pdf.setTextColor(15, 118, 110);
    oLines.forEach((ln, li) =>
      pdf.text(ln, marginX + colAspectW + colOtherW + 2.5, y + 4.4 + li * 3.9)
    );

    y += rowH;
  });
  y += 8;

  // ================= 4 TEACHING PILLARS =================
  drawSectionHeading('SISTEM MENGAJAR: 4 PILAR OBEEACADEMY LEARNING LOOP', [31, 58, 95], 32);
  TEACHING_PILLARS.forEach((pillar) => {
    const innerW = maxContentW - 10;
    const pointLinesList = pillar.points.map((pt) =>
      measureLines(`• ${pt}`, innerW, 8.8, false)
    );
    const cardH =
      12 + pointLinesList.reduce((sum, lns) => sum + lns.length * 4.0 + 1.2, 0);
    ensureSpace(cardH + 3);
    pdf.setFillColor(248, 250, 252);
    pdf.setDrawColor(226, 232, 240);
    pdf.roundedRect(marginX, y, maxContentW, cardH, 2.2, 2.2, 'FD');

    let pyInner = y + 5.8;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(31, 58, 95);
    pdf.text(toPdfSafeText(`${pillar.number}. ${pillar.title}`), marginX + 4.5, pyInner);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.1);
    pdf.setTextColor(242, 140, 40);
    pdf.text(toPdfSafeText(pillar.subtitle), marginX + maxContentW - 4.5, pyInner, {
      align: 'right',
    });
    pyInner += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.8);
    pdf.setTextColor(51, 65, 85);
    pointLinesList.forEach((lns) => {
      lns.forEach((ln) => {
        pdf.text(ln, marginX + 4.5, pyInner);
        pyInner += 4.0;
      });
      pyInner += 1;
    });
    y += cardH + 3.5;
  });
  y += 4;

  // ================= CURRICULUM CATALOG =================
  drawSectionHeading(
    `KATALOG KURIKULUM & MODUL PILIHAN (${input.selectedMaterials.length} MODUL)`,
    [31, 58, 95],
    28
  );
  const clustered = groupMaterialsByCluster(input.selectedMaterials);
  if (clustered.length === 0) {
    drawTextLines(
      ['Kurikulum disusun khusus (custom) menyesuaikan kebutuhan audiens dan tujuan program klien.'],
      marginX,
      9.1,
      4.3,
      [51, 65, 85],
      false
    );
    y += 4;
  } else {
    clustered.forEach((group) => {
      ensureSpace(16);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.3);
      pdf.setTextColor(15, 118, 110);
      pdf.text(toPdfSafeText(group.clusterName), marginX, y);
      y += 4.8;

      group.items.forEach((mat, idx) => {
        const slideCount = mat.content?.slides?.length || 0;
        const qCount = mat.content?.questions?.length || 0;
        const titleLines = measureLines(
          `${idx + 1}. ${mat.seminarTitle} (${slideCount} Slide, ${qCount} Lembar Kerja)`,
          maxContentW - 8,
          8.9,
          true
        );
        const descLines = mat.description
          ? measureLines(mat.description, maxContentW - 10, 8.3, false)
          : [];
        const boxH = titleLines.length * 4.1 + descLines.length * 3.8 + 4.5;
        ensureSpace(boxH + 2);

        pdf.setFillColor(255, 255, 255);
        pdf.setDrawColor(226, 232, 240);
        pdf.roundedRect(marginX, y, maxContentW, boxH, 1.8, 1.8, 'FD');

        let my = y + 4.5;
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8.9);
        pdf.setTextColor(31, 58, 95);
        titleLines.forEach((ln) => {
          pdf.text(ln, marginX + 3.5, my);
          my += 4.1;
        });

        if (descLines.length > 0) {
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(8.3);
          pdf.setTextColor(71, 85, 105);
          descLines.forEach((ln) => {
            pdf.text(ln, marginX + 5, my);
            my += 3.8;
          });
        }
        y += boxH + 2.2;
      });
      y += 3;
    });
  }
  y += 3;

  // ================= SERVICE PACKAGES & INVESTMENT =================
  drawSectionHeading('PILIHAN FORMAT PROGRAM & SKEMA INVESTASI', [242, 140, 40], 30);
  profile.packages.forEach((pkg) => {
    const innerW = maxContentW - 9;
    const sumLines = measureLines(pkg.summary, innerW, 8.7, false);
    const hlLinesList = pkg.highlights.map((h) => measureLines(`+ ${h}`, innerW, 8.5, false));
    const investText = getPackageInvestmentLabel(pkg);
    const cardH =
      18 +
      sumLines.length * 4.0 +
      hlLinesList.reduce((acc, lns) => acc + lns.length * 3.8 + 0.8, 0);

    ensureSpace(cardH + 3.5);
    pdf.setFillColor(248, 250, 252);
    pdf.setDrawColor(203, 213, 225);
    pdf.roundedRect(marginX, y, maxContentW, cardH, 2.2, 2.2, 'FD');

    let pyPkg = y + 5.8;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.8);
    pdf.setTextColor(31, 58, 95);
    pdf.text(toPdfSafeText(pkg.name), marginX + 4.5, pyPkg);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.3);
    pdf.setTextColor(217, 119, 6);
    pdf.text(
      toPdfSafeText(`${pkg.durationLabel}  |  ${pkg.capacityLabel}`),
      marginX + maxContentW - 4.5,
      pyPkg,
      { align: 'right' }
    );
    pyPkg += 4.8;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.7);
    pdf.setTextColor(51, 65, 85);
    sumLines.forEach((ln) => {
      pdf.text(ln, marginX + 4.5, pyPkg);
      pyPkg += 4.0;
    });
    pyPkg += 1;

    pdf.setFontSize(8.5);
    pdf.setTextColor(30, 41, 59);
    hlLinesList.forEach((lns) => {
      lns.forEach((ln) => {
        pdf.text(ln, marginX + 4.5, pyPkg);
        pyPkg += 3.8;
      });
      pyPkg += 0.6;
    });

    pyPkg += 1.5;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.8);
    pdf.setTextColor(15, 118, 110);
    pdf.text(toPdfSafeText(`Estimasi Investasi: ${investText}`), marginX + 4.5, pyPkg);

    y += cardH + 3.5;
  });
  y += 4;

  // ================= EXECUTION WORKFLOW & DELIVERABLES =================
  drawSectionHeading('ALUR PELAKSANAAN & DELIVERABLES RESMI', [31, 58, 95], 28);
  EXECUTION_STAGES.forEach((stage) => {
    const innerW = maxContentW - 9;
    const itemLines = stage.items.map((it) => measureLines(`• ${it}`, innerW, 8.6, false));
    const boxH = 10 + itemLines.reduce((acc, lns) => acc + lns.length * 3.9 + 0.8, 0);
    ensureSpace(boxH + 2.5);

    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(226, 232, 240);
    pdf.roundedRect(marginX, y, maxContentW, boxH, 2, 2, 'FD');

    let sy = y + 5.5;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.2);
    pdf.setTextColor(31, 58, 95);
    pdf.text(toPdfSafeText(`${stage.phase}: ${stage.title}`), marginX + 4, sy);
    sy += 4.5;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.6);
    pdf.setTextColor(51, 65, 85);
    itemLines.forEach((lns) => {
      lns.forEach((ln) => {
        pdf.text(ln, marginX + 4, sy);
        sy += 3.9;
      });
      sy += 0.7;
    });
    y += boxH + 2.5;
  });

  y += 2;
  const delivLines = CLIENT_DELIVERABLES.map((d) =>
    measureLines(`+ ${d.title}: ${d.detail}`, maxContentW - 8, 8.6, false)
  );
  const delivH = 10 + delivLines.reduce((acc, lns) => acc + lns.length * 3.9 + 1.0, 0);
  ensureSpace(delivH + 4);
  pdf.setFillColor(240, 253, 244);
  pdf.setDrawColor(187, 247, 208);
  pdf.roundedRect(marginX, y, maxContentW, delivH, 2.2, 2.2, 'FD');
  let dy = y + 5.6;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.1);
  pdf.setTextColor(21, 128, 61);
  pdf.text('Paket Output & Dokumentasi yang Diterima Klien:', marginX + 4.5, dy);
  dy += 4.6;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.6);
  pdf.setTextColor(20, 83, 45);
  delivLines.forEach((lns) => {
    lns.forEach((ln) => {
      pdf.text(ln, marginX + 4.5, dy);
      dy += 3.9;
    });
    dy += 0.8;
  });
  y += delivH + 7;

  // ================= TRAINER PROFILE & CLOSING CONTACT =================
  drawSectionHeading('TIM PENGAJAR & KONTAK KERJA SAMA', [31, 58, 95], 34);
  const trainerTitleText =
    profile.trainerMode === 'custom'
      ? `${profile.trainerName}${profile.trainerTitle ? ` (${profile.trainerTitle})` : ''}`
      : `${profile.trainerName} — ${profile.trainerTitle}`;
  const tTitleLines = measureLines(trainerTitleText, maxContentW - 10, 9.5, true);
  const tBioLines = measureLines(profile.trainerBio, maxContentW - 10, 8.7, false);
  const trainerBoxH = 8 + tTitleLines.length * 4.3 + tBioLines.length * 4.0 + 18;
  ensureSpace(trainerBoxH + 4);

  pdf.setFillColor(31, 58, 95);
  pdf.roundedRect(marginX, y, maxContentW, trainerBoxH, 2.5, 2.5, 'F');
  let ty = y + 6.5;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.setTextColor(242, 140, 40);
  tTitleLines.forEach((ln) => {
    pdf.text(ln, marginX + 5, ty);
    ty += 4.3;
  });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.7);
  pdf.setTextColor(226, 232, 240);
  tBioLines.forEach((ln) => {
    pdf.text(ln, marginX + 5, ty);
    ty += 4.0;
  });

  ty += 2.5;
  pdf.setDrawColor(255, 255, 255);
  pdf.setLineWidth(0.15);
  pdf.line(marginX + 5, ty, marginX + maxContentW - 5, ty);
  ty += 5;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.8);
  pdf.setTextColor(255, 255, 255);
  pdf.text(
    toPdfSafeText(
      `WhatsApp Resmi: ${profile.contactWhatsapp}   |   Email: ${profile.contactEmail}   |   IG: ${profile.contactInstagram}`
    ),
    marginX + 5,
    ty
  );
  ty += 4.4;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.1);
  pdf.setTextColor(203, 213, 225);
  pdf.text(
    toPdfSafeText(`Cakupan Layanan: ${profile.contactCity}   |   Profil Web: ${input.profileUrl}`),
    marginX + 5,
    ty
  );

  // Page Footers
  const totalPages = pdf.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
    pdf.setPage(pageNum);
    pdf.setDrawColor(226, 232, 240);
    pdf.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text(
      toPdfSafeText(`${brandSafe} (${parentSafe}) • Proposal Penawaran Pelatihan`),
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

  const slug = (input.recipientOrg.trim() || segment.shortLabel || 'obeeAcademy')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 36);

  pdf.save(`Proposal_CompanyProfile_${slug || 'obeeacademy'}.pdf`);
}
