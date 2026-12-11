import React, { useState } from 'react';
import {
  FileText,
  Download,
  Copy,
  Check,
  X,
  CheckCircle2,
  BookOpen,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { GARVINOES_VP_CASE_STUDY } from '../data/garvinoesCaseStudy';
import { exportGarvinoesCaseStudyPdf } from '../utils/garvinoesCaseStudyPdf';

interface GarvinoesCaseStudyPanelProps {
  seminarTitle?: string;
  organizerName?: string;
  onClose?: () => void;
  readOnlyStage?: boolean;
  defaultTab?: 'ringkasan' | 'artikel' | 'audit' | 'terapkan';
}

export const GarvinoesCaseStudyPanel: React.FC<GarvinoesCaseStudyPanelProps> = ({
  seminarTitle,
  organizerName,
  onClose,
  readOnlyStage = false,
  defaultTab = 'ringkasan',
}) => {
  const [activeTab, setActiveTab] = useState<'ringkasan' | 'artikel' | 'audit' | 'terapkan'>(
    defaultTab
  );
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const cs = GARVINOES_VP_CASE_STUDY;

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 2200);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

  return (
    <div className="space-y-5 text-[#1F3A5F]">
      {/* Header Banner */}
      <div className="rounded-2xl bg-[#1F3A5F] text-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#F28C28]">
              {cs.badge}
            </p>
            <h2 className="font-display text-lg sm:text-2xl font-extrabold leading-snug text-white">
              {cs.articleTitle}
            </h2>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              {cs.articleSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!readOnlyStage && (
              <button
                type="button"
                onClick={() =>
                  exportGarvinoesCaseStudyPdf({
                    seminarTitle,
                    organizerName,
                  })
                }
                className="px-4 py-2.5 rounded-xl bg-[#F28C28] hover:bg-[#d97719] text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition-colors shadow-xs whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Unduh Artikel & Audit (PDF)</span>
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
                title="Tutup tampilan studi kasus"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-white/75">
          <span>{cs.brandMeta}</span>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="bg-white border border-[#1F3A5F]/15 rounded-2xl p-1.5 flex items-center gap-1.5 overflow-x-auto shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveTab('ringkasan')}
          className={`flex-1 min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
            activeTab === 'ringkasan'
              ? 'bg-[#1F3A5F] text-white'
              : 'text-[#1F3A5F]/75 hover:bg-[#FFF7EC]'
          }`}
        >
          <Layers className="w-4 h-4 text-[#F28C28] shrink-0" />
          <span>Rumus VP & Hitungan</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('artikel')}
          className={`flex-1 min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
            activeTab === 'artikel'
              ? 'bg-[#1F3A5F] text-white'
              : 'text-[#1F3A5F]/75 hover:bg-[#FFF7EC]'
          }`}
        >
          <BookOpen className="w-4 h-4 text-[#2A9D8F] shrink-0" />
          <span>Naskah Artikel Lengkap</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`flex-1 min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
            activeTab === 'audit'
              ? 'bg-[#1F3A5F] text-white'
              : 'text-[#1F3A5F]/75 hover:bg-[#FFF7EC]'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-[#F28C28] shrink-0" />
          <span>Sebelum vs Sesudah</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('terapkan')}
          className={`flex-1 min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
            activeTab === 'terapkan'
              ? 'bg-[#1F3A5F] text-white'
              : 'text-[#1F3A5F]/75 hover:bg-[#FFF7EC]'
          }`}
        >
          <Sparkles className="w-4 h-4 text-[#2A9D8F] shrink-0" />
          <span>4 Titik Temu Pembeli</span>
        </button>
      </div>

      {/* TAB 1: RUMUS VP PER SEGMEN & HITUNG PER PEMAKAIAN */}
      {activeTab === 'ringkasan' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-[#FFF7EC] border border-[#F28C28]/40 p-4 text-xs sm:text-sm text-[#1F3A5F]/90 leading-relaxed">
            <strong className="text-[#F28C28]">Catatan Kurikulum:</strong> {cs.editorialNote}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {cs.segments.map((seg) => (
              <div
                key={seg.id}
                className="bg-white border border-[#1F3A5F]/15 rounded-2xl p-5 space-y-3 shadow-2xs flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2A9D8F]">
                    {seg.segmentLabel}
                  </p>
                  <p className="text-xs text-[#1F3A5F]/75">
                    <strong>Target:</strong> {seg.targetBuyer}
                  </p>

                  <div className="rounded-xl bg-[#FFF7EC] border border-[#F28C28]/45 p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#F28C28] mb-1">
                      Kalimat VP Satu Napas
                    </p>
                    <p className="font-display font-bold text-sm sm:text-base text-[#1F3A5F] leading-snug">
                      "{seg.vpFormulaSentence}"
                    </p>
                  </div>

                  <div className="text-xs space-y-1 text-[#1F3A5F]/85">
                    <p>
                      <strong>Tugas Pembeli:</strong> {seg.buyerJob}
                    </p>
                    <p>
                      <strong>Keraguan Utama:</strong> {seg.keyDoubt}
                    </p>
                  </div>
                </div>

                <ul className="pt-3 border-t border-[#1F3A5F]/10 space-y-1.5 text-xs text-[#1F3A5F]">
                  {seg.supportingProofs.map((proof, pIdx) => (
                    <li key={pIdx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2A9D8F] shrink-0 mt-0.5" />
                      <span>{proof}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Cost Per Use Comparison */}
          <div className="space-y-2">
            <h3 className="font-display font-bold text-base sm:text-lg text-[#1F3A5F]">
              Trik Rational Value · Hitung Biaya per Pemakaian (Mengunci Harga Rp1,885–2,5 Jt)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-red-50/90 border border-red-200 p-5 space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                  Pembanding Tanpa Nilai Jangka Panjang
                </p>
                <p className="font-display font-bold text-base text-red-950">
                  {cs.costPerUseComparison.cheapTitle}
                </p>
                <p className="text-xs font-medium text-red-800">
                  {cs.costPerUseComparison.cheapSubtitle}
                </p>
                <p className="text-xs sm:text-sm text-[#1F3A5F] pt-1 leading-relaxed">
                  {cs.costPerUseComparison.cheapMath}
                </p>
              </div>

              <div className="rounded-2xl bg-[#E3F5F2] border-2 border-[#2A9D8F] p-5 space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#1d6f65]">
                  Posisi Value Proposition Garvinoes
                </p>
                <p className="font-display font-bold text-base text-[#1F3A5F]">
                  {cs.costPerUseComparison.garvinoesTitle}
                </p>
                <p className="text-xs font-medium text-[#1d6f65]">
                  {cs.costPerUseComparison.garvinoesSubtitle}
                </p>
                <p className="text-xs sm:text-sm font-semibold text-[#1F3A5F] pt-1 leading-relaxed">
                  {cs.costPerUseComparison.garvinoesMath}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FULL REWRITTEN ARTICLE */}
      {activeTab === 'artikel' && (
        <div className="space-y-4">
          {cs.articleSections.map((sec, idx) => (
            <article
              key={idx}
              className="bg-white border border-[#1F3A5F]/15 rounded-2xl p-5 sm:p-6 space-y-3 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-[#2A9D8F]">
                  {sec.numberLabel}
                </span>
                <span className="font-semibold text-[#F28C28]">Fokus: {sec.vpAngle}</span>
              </div>

              <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#1F3A5F] leading-snug">
                {sec.heading}
              </h3>

              <div className="space-y-2.5 text-sm sm:text-base text-[#1F3A5F]/90 leading-relaxed">
                {sec.paragraphs.map((para, pIdx) => (
                  <p key={pIdx}>{para}</p>
                ))}
              </div>

              {sec.calloutTitle && sec.calloutPoints && sec.calloutPoints.length > 0 && (
                <div className="rounded-xl bg-[#FFF7EC] border border-[#F28C28]/35 p-4 space-y-2 mt-2">
                  <p className="text-xs sm:text-sm font-bold text-[#1F3A5F] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#F28C28] shrink-0" />
                    <span>{sec.calloutTitle}</span>
                  </p>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-[#1F3A5F]/90">
                    {sec.calloutPoints.map((pt, cIdx) => (
                      <li key={cIdx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#2A9D8F] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* TAB 3: BEFORE VS AFTER & 3 TESTS AUDIT */}
      {activeTab === 'audit' && (
        <div className="space-y-5">
          <div className="space-y-3">
            <h3 className="font-display font-bold text-base sm:text-lg text-[#1F3A5F]">
              Perbandingan Draf Awal (Artikel SEO) vs Hasil Penulisan Ulang (Value Proposition)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {cs.parameterAudits.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-[#1F3A5F]/15 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs"
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#F28C28]">
                      {item.curriculumRef}
                    </p>
                    <h4 className="font-display font-bold text-sm sm:text-base text-[#1F3A5F] mt-0.5">
                      {item.parameter}
                    </h4>
                  </div>

                  <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-900 leading-relaxed">
                    <strong className="block text-red-700 uppercase tracking-wider text-[10px] mb-0.5">
                      Kelemahan Artikel Lama
                    </strong>
                    {item.beforeWeakness}
                  </div>

                  <div className="rounded-xl bg-[#E3F5F2] border border-[#2A9D8F]/40 p-3 text-xs text-[#1F3A5F] leading-relaxed">
                    <strong className="block text-[#1d6f65] uppercase tracking-wider text-[10px] mb-0.5">
                      Perbaikan di Artikel Revisi
                    </strong>
                    {item.afterRewrite}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-display font-bold text-base sm:text-lg text-[#1F3A5F]">
              Hasil Uji 3 Pertanyaan Penguji Value Proposition (Bagian 6 Kurikulum)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {cs.threeTestsAudit.map((test, idx) => (
                <div
                  key={idx}
                  className="bg-[#E3F5F2]/80 border border-[#2A9D8F]/50 rounded-2xl p-4 space-y-2"
                >
                  <p className="font-display font-bold text-sm text-[#1F3A5F]">{test.testName}</p>
                  <p className="text-xs text-[#1F3A5F]/75">{test.question}</p>
                  <p className="text-xs font-bold text-[#1d6f65] pt-1 border-t border-[#2A9D8F]/25 leading-relaxed">
                    {test.verdict}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: 4 TITIK TEMU PEMBELI */}
      {activeTab === 'terapkan' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cs.touchpoints.map((tp, idx) => (
            <div
              key={idx}
              className="bg-white border border-[#1F3A5F]/15 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-2xs"
            >
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#F28C28]">
                  {tp.channel}
                </p>
                <p className="text-xs text-[#1F3A5F]/75">{tp.purpose}</p>
                <pre className="font-sans text-xs sm:text-sm text-[#1F3A5F] bg-[#FFF7EC] border border-[#F28C28]/35 rounded-xl p-3.5 whitespace-pre-wrap leading-relaxed">
                  {tp.readyToUseCopy}
                </pre>
              </div>

              {!readOnlyStage && (
                <button
                  type="button"
                  onClick={() => handleCopy(tp.readyToUseCopy, idx)}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#1F3A5F] hover:bg-[#162944] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copiedIndex === idx ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-300" />
                      <span>Teks Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Salin Teks Siap Pakai</span>
                    </>
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
