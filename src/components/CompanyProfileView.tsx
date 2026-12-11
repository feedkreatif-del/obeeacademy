import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  Save,
  Sliders,
  Users,
} from 'lucide-react';
import {
  CompanyProfileConfig,
  ProposalSegmentId,
  SavedMaterial,
} from '../types';
import {
  CLIENT_DELIVERABLES,
  CONVENTIONAL_VS_OBEE_COMPARISON,
  DEFAULT_COMPANY_PROFILE,
  DEFAULT_INVESTMENT_LABEL,
  EXECUTION_STAGES,
  PROPOSAL_SEGMENT_PRESETS,
  TEACHING_PILLARS,
  buildProposalPitchText,
  formatWhatsappInternational,
  getPackageInvestmentLabel,
  groupMaterialsByCluster,
} from '../utils/companyProfile';
import { exportCompanyProfilePdf } from '../utils/companyProfilePdf';

interface CompanyProfileViewProps {
  isHostMode: boolean;
  materials: SavedMaterial[];
  profile: CompanyProfileConfig;
  initialSegmentId?: ProposalSegmentId;
  initialRecipientOrg?: string;
  onSaveProfile: (next: CompanyProfileConfig) => Promise<void>;
  onBackToPresenter?: () => void;
  onOpenPreviewMaterial?: (material: SavedMaterial) => Promise<void>;
}

const SEGMENT_ORDER: ProposalSegmentId[] = [
  'umum',
  'instansi',
  'sekolah',
  'komunitas',
  'korporasi',
];

export const CompanyProfileView: React.FC<CompanyProfileViewProps> = ({
  isHostMode,
  materials,
  profile,
  initialSegmentId = 'umum',
  initialRecipientOrg = '',
  onSaveProfile,
  onBackToPresenter,
  onOpenPreviewMaterial,
}) => {
  const [segmentId, setSegmentId] = useState<ProposalSegmentId>(initialSegmentId);
  const [recipientOrg, setRecipientOrg] = useState<string>(initialRecipientOrg);
  const [recipientContactPerson, setRecipientContactPerson] = useState<string>('');
  const [proposalNumber, setProposalNumber] = useState<string>('');
  const [proposalDate, setProposalDate] = useState<string>(() =>
    new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  );
  const [customNote, setCustomNote] = useState<string>('');

  const [selectedMaterialIds, setSelectedMaterialIds] = useState<string[]>(() =>
    materials.map((m) => m.id)
  );
  const [activeClusterFilter, setActiveClusterFilter] = useState<string>('all');

  // Host Studio Editor State
  const [studioTab, setStudioTab] = useState<'generator' | 'settings'>('generator');
  const [draftProfile, setDraftProfile] = useState<CompanyProfileConfig>(profile);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPitch, setCopiedPitch] = useState(false);

  useEffect(() => {
    setDraftProfile(profile);
  }, [profile]);

  useEffect(() => {
    setSelectedMaterialIds((prev) => {
      if (prev.length === 0) return materials.map((m) => m.id);
      const validIds = new Set(materials.map((m) => m.id));
      const kept = prev.filter((id) => validIds.has(id));
      return kept.length > 0 ? kept : materials.map((m) => m.id);
    });
  }, [materials]);

  const activeProfile = isHostMode ? draftProfile : profile;
  const activeSegment = PROPOSAL_SEGMENT_PRESETS[segmentId] || PROPOSAL_SEGMENT_PRESETS.umum;

  const selectedMaterials = useMemo(
    () => materials.filter((m) => selectedMaterialIds.includes(m.id)),
    [materials, selectedMaterialIds]
  );

  const clusteredAllMaterials = useMemo(
    () => groupMaterialsByCluster(materials),
    [materials]
  );

  const displayedClusters = useMemo(() => {
    if (activeClusterFilter === 'all') return clusteredAllMaterials;
    return clusteredAllMaterials.filter((c) => c.clusterName === activeClusterFilter);
  }, [clusteredAllMaterials, activeClusterFilter]);

  const shareProfileUrl = useMemo(() => {
    if (typeof window === 'undefined') return '/?view=profile';
    const params = new URLSearchParams();
    params.set('view', 'profile');
    if (segmentId !== 'umum') params.set('seg', segmentId);
    if (recipientOrg.trim()) params.set('to', recipientOrg.trim().slice(0, 80));
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  }, [segmentId, recipientOrg]);

  const waHref = useMemo(() => {
    const intl = formatWhatsappInternational(activeProfile.contactWhatsapp);
    const orgText = recipientOrg.trim() ? ` dari ${recipientOrg.trim()}` : '';
    const msg = `Halo tim ${activeProfile.brandName}, saya${orgText} ingin berkonsultasi mengenai penawaran program pelatihan (${activeSegment.label}).`;
    return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
  }, [activeProfile.contactWhatsapp, activeProfile.brandName, recipientOrg, activeSegment.label]);

  const handleToggleMaterialSelection = (id: string) => {
    setSelectedMaterialIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDownloadProposalPdf = () => {
    exportCompanyProfilePdf({
      profile: activeProfile,
      segmentId,
      recipientOrg,
      recipientContactPerson,
      proposalNumber,
      proposalDate,
      customNote,
      selectedMaterials: selectedMaterials.length > 0 ? selectedMaterials : materials,
      profileUrl: shareProfileUrl,
    });
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareProfileUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleCopyPitchScript = async () => {
    const text = buildProposalPitchText({
      profile: activeProfile,
      segmentId,
      recipientOrg,
      recipientContactPerson,
      selectedMaterials: selectedMaterials.length > 0 ? selectedMaterials : materials,
      profileUrl: shareProfileUrl,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPitch(true);
      setTimeout(() => setCopiedPitch(false), 2400);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handlePersistProfile = async () => {
    setIsSavingProfile(true);
    try {
      await onSaveProfile(draftProfile);
      setSaveToast(true);
      setTimeout(() => setSaveToast(false), 2500);
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F3A5F]">
      {/* Standalone Public Top Bar Contract (only shown when viewed outside Host Navigation) */}
      {!isHostMode && (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 py-3.5">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-8">
            <a
              href="#top"
              className="font-display text-lg font-extrabold tracking-tight text-[#1F3A5F] whitespace-nowrap shrink-0"
            >
              {activeProfile.brandName}
            </a>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <a
                href="#tentang"
                className="hover:text-[#1F3A5F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Tentang
              </a>
              <a
                href="#sistem"
                className="hover:text-[#1F3A5F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Sistem
              </a>
              <a
                href="#kurikulum"
                className="hover:text-[#1F3A5F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Kurikulum
              </a>
              <a
                href="#paket"
                className="hover:text-[#1F3A5F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Paket
              </a>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleDownloadProposalPdf}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1F3A5F] hover:bg-[#162a45] rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#F28C28]" />
                <span>Unduh Proposal PDF</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* HOST STUDIO CONTROL PANEL (Proposal Customizer & Settings) */}
      {isHostMode && (
        <section className="bg-white border-b border-slate-200 px-4 sm:px-8 py-6">
          <div className="max-w-6xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  Marketing Kit · Generator Proposal & Company Profile
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1F3A5F] mt-0.5">
                  Siapkan Proposal Penawaran Kustom per Klien
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setStudioTab('generator')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      studioTab === 'generator'
                        ? 'bg-white text-[#1F3A5F] shadow-xs'
                        : 'text-slate-600 hover:text-[#1F3A5F]'
                    }`}
                  >
                    Generator Penawaran
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudioTab('settings')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      studioTab === 'settings'
                        ? 'bg-white text-[#1F3A5F] shadow-xs'
                        : 'text-slate-600 hover:text-[#1F3A5F]'
                    }`}
                  >
                    Kontak, Narasumber & Harga
                  </button>
                </div>

                {onBackToPresenter && (
                  <button
                    type="button"
                    onClick={onBackToPresenter}
                    className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-[#1F3A5F] border border-slate-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Kembali ke Proyektor
                  </button>
                )}
              </div>
            </div>

            {studioTab === 'generator' ? (
              <div className="bg-[#FAF9F6] border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5">
                {/* Segment selector buttons */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600">
                    Pilih Segmen Calon Klien (Menyesuaikan Narasi Proposal)
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-lg w-fit max-w-full overflow-x-auto">
                    {SEGMENT_ORDER.map((segKey) => {
                      const seg = PROPOSAL_SEGMENT_PRESETS[segKey];
                      const active = segmentId === segKey;
                      return (
                        <button
                          key={segKey}
                          type="button"
                          onClick={() => setSegmentId(segKey)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#1F3A5F] text-white'
                              : 'text-slate-600 hover:text-[#1F3A5F] hover:bg-slate-50'
                          }`}
                        >
                          {seg.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Client Recipient Form Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="lg:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kepada Yth. (Nama Instansi / Sekolah / Komunitas / PT)
                    </label>
                    <input
                      type="text"
                      value={recipientOrg}
                      onChange={(e) => setRecipientOrg(e.target.value)}
                      placeholder={activeSegment.recipientPlaceholder}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F28C28]/40 focus:border-[#F28C28]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama PIC / Jabatan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={recipientContactPerson}
                      onChange={(e) => setRecipientContactPerson(e.target.value)}
                      placeholder="Contoh: Ibu Rina (HRD)"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F28C28]/40 focus:border-[#F28C28]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tanggal Penawaran
                    </label>
                    <input
                      type="text"
                      value={proposalDate}
                      onChange={(e) => setProposalDate(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F28C28]/40 focus:border-[#F28C28]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nomor Surat / Proposal (Opsional)
                    </label>
                    <input
                      type="text"
                      value={proposalNumber}
                      onChange={(e) => setProposalNumber(e.target.value)}
                      placeholder="Contoh: 012/OBEE-PROP/XII/2026"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F28C28]/40 focus:border-[#F28C28]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Catatan Khusus Penawaran (Opsional — Tampil di Sampul PDF)
                    </label>
                    <input
                      type="text"
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      placeholder="Contoh: Penawaran Workshop 1 Hari untuk 40 UMKM Binaan Tahap II."
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F28C28]/40 focus:border-[#F28C28]"
                    />
                  </div>
                </div>

                {/* Curriculum selection checkboxes */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Modul Kurikulum yang Dilampirkan ({selectedMaterials.length} dari {materials.length} modul)
                    </span>
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => setSelectedMaterialIds(materials.map((m) => m.id))}
                        className="font-semibold text-[#1F3A5F] hover:underline cursor-pointer"
                      >
                        Pilih Semua
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedMaterialIds([])}
                        className="font-semibold text-slate-500 hover:underline cursor-pointer"
                      >
                        Kosongkan
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1">
                    {materials.map((mat) => {
                      const checked = selectedMaterialIds.includes(mat.id);
                      return (
                        <label
                          key={mat.id}
                          className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                            checked
                              ? 'bg-white border-[#1F3A5F] text-[#1F3A5F]'
                              : 'bg-white/60 border-slate-200 text-slate-500'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleMaterialSelection(mat.id)}
                            className="mt-0.5 accent-[#1F3A5F] cursor-pointer"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold leading-snug line-clamp-2">
                              {mat.seminarTitle}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                              {mat.content?.slides?.length || 0} Slide · {mat.content?.questions?.length || 0} LK
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
                  <div className="text-xs text-slate-500">
                    Kontak aktif: <strong className="text-[#1F3A5F]">{activeProfile.contactWhatsapp}</strong> · Narasumber: <strong className="text-[#1F3A5F]">{activeProfile.trainerMode === 'custom' ? activeProfile.trainerName : 'Menyesuaikan Kesiapan Tim'}</strong>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-[#1F3A5F] rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedLink ? 'Link Web Tersalin' : 'Salin Link Profil Publik'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyPitchScript}
                      className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-[#1F3A5F] rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedPitch ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />}
                      <span>{copiedPitch ? 'Teks WA/Email Tersalin' : 'Salin Draf WA / Email'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadProposalPdf}
                      className="px-4 py-2 text-xs font-bold bg-[#F28C28] hover:bg-[#d97719] text-white rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                    >
                      <Download className="w-4 h-4" />
                      <span>Unduh Proposal PDF</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* SETTINGS TAB: Contact, Trainer Info, Package Pricing */
              <div className="bg-[#FAF9F6] border border-slate-200 rounded-xl p-4 sm:p-6 space-y-6">
                {/* 1. Kontak Resmi */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#1F3A5F]">
                    <Sliders className="w-4 h-4 text-[#F28C28]" />
                    <span>Kontak Resmi Penawaran</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nomor WhatsApp Penawaran
                      </label>
                      <input
                        type="text"
                        value={draftProfile.contactWhatsapp}
                        onChange={(e) =>
                          setDraftProfile({ ...draftProfile, contactWhatsapp: e.target.value })
                        }
                        placeholder="081335125277"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F28C28]/40"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email Resmi
                      </label>
                      <input
                        type="email"
                        value={draftProfile.contactEmail}
                        onChange={(e) =>
                          setDraftProfile({ ...draftProfile, contactEmail: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F28C28]/40"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Instagram / Sosial Media
                      </label>
                      <input
                        type="text"
                        value={draftProfile.contactInstagram}
                        onChange={(e) =>
                          setDraftProfile({ ...draftProfile, contactInstagram: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F28C28]/40"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Wilayah Layanan
                      </label>
                      <input
                        type="text"
                        value={draftProfile.contactCity}
                        onChange={(e) =>
                          setDraftProfile({ ...draftProfile, contactCity: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F28C28]/40"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Narasumber / Founder */}
                <div className="space-y-3 pt-4 border-t border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#1F3A5F]">
                      <Users className="w-4 h-4 text-[#F28C28]" />
                      <span>Profil Pemateri / Founder / Tim Pengajar</span>
                    </div>

                    <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
                      <button
                        type="button"
                        onClick={() =>
                          setDraftProfile({
                            ...draftProfile,
                            trainerMode: 'team_tbd',
                            trainerName: DEFAULT_COMPANY_PROFILE.trainerName,
                            trainerTitle: DEFAULT_COMPANY_PROFILE.trainerTitle,
                            trainerBio: DEFAULT_COMPANY_PROFILE.trainerBio,
                          })
                        }
                        className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                          draftProfile.trainerMode === 'team_tbd'
                            ? 'bg-[#1F3A5F] text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        Sesuaikan Tim Siap (Default)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftProfile({ ...draftProfile, trainerMode: 'custom' })
                        }
                        className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                          draftProfile.trainerMode === 'custom'
                            ? 'bg-[#1F3A5F] text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        Isi Nama Spesifik
                      </button>
                    </div>
                  </div>

                  {draftProfile.trainerMode === 'custom' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Pemateri / Founder & Gelar
                        </label>
                        <input
                          type="text"
                          value={draftProfile.trainerName}
                          onChange={(e) =>
                            setDraftProfile({ ...draftProfile, trainerName: e.target.value })
                          }
                          placeholder="Contoh:Nama Lengkap, S.Ds., M.M."
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Jabatan / Spesialisasi
                        </label>
                        <input
                          type="text"
                          value={draftProfile.trainerTitle}
                          onChange={(e) =>
                            setDraftProfile({ ...draftProfile, trainerTitle: e.target.value })
                          }
                          placeholder="Contoh: Founder obeeAcademy & Brand Strategist"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Ringkasan Pengalaman & Kredensial
                        </label>
                        <textarea
                          rows={2}
                          value={draftProfile.trainerBio}
                          onChange={(e) =>
                            setDraftProfile({ ...draftProfile, trainerBio: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg p-3">
                      Proposal menampilkan keterangan resmi: <strong>{draftProfile.trainerName}</strong> ({draftProfile.trainerTitle}). Anda dapat beralih ke mode <em>Isi Nama Spesifik</em> kapan saja saat narasumber sudah ditetapkan.
                    </p>
                  )}
                </div>

                {/* 3. Paket & Tampilan Harga */}
                <div className="space-y-3 pt-4 border-t border-slate-200">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#1F3A5F]">
                    <Edit3 className="w-4 h-4 text-[#F28C28]" />
                    <span>Pengaturan Tampilan Investasi per Paket Program</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {draftProfile.packages.map((pkg, idx) => (
                      <div
                        key={pkg.id}
                        className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#1F3A5F] truncate">
                            {pkg.name}
                          </span>
                          <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const nextPkgs = [...draftProfile.packages];
                                nextPkgs[idx] = { ...pkg, pricingMode: 'by_request' };
                                setDraftProfile({ ...draftProfile, packages: nextPkgs });
                              }}
                              className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                                pkg.pricingMode === 'by_request'
                                  ? 'bg-[#1F3A5F] text-white'
                                  : 'text-slate-600'
                              }`}
                            >
                              By Request
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const nextPkgs = [...draftProfile.packages];
                                nextPkgs[idx] = { ...pkg, pricingMode: 'custom' };
                                setDraftProfile({ ...draftProfile, packages: nextPkgs });
                              }}
                              className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                                pkg.pricingMode === 'custom'
                                  ? 'bg-[#F28C28] text-white'
                                  : 'text-slate-600'
                              }`}
                            >
                              Nominal Kustom
                            </button>
                          </div>
                        </div>

                        {pkg.pricingMode === 'custom' ? (
                          <input
                            type="text"
                            value={pkg.customPriceText}
                            onChange={(e) => {
                              const nextPkgs = [...draftProfile.packages];
                              nextPkgs[idx] = { ...pkg, customPriceText: e.target.value };
                              setDraftProfile({ ...draftProfile, packages: nextPkgs });
                            }}
                            placeholder="Contoh: Mulai Rp3.500.000 / sesi (maks. 40 peserta)"
                            className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md"
                          />
                        ) : (
                          <div className="text-xs text-slate-500">
                            Tampil di proposal: <span className="font-semibold text-slate-700">{DEFAULT_INVESTMENT_LABEL}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
                  <span className="text-xs text-slate-500">
                    Perubahan tersimpan ke cloud agar siap dipakai dari perangkat mana saja.
                  </span>
                  <div className="flex items-center gap-3">
                    {saveToast && (
                      <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        Tersimpan!
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={isSavingProfile}
                      onClick={handlePersistProfile}
                      className="px-4 py-2 text-xs font-bold bg-[#1F3A5F] hover:bg-[#162a45] disabled:opacity-50 text-white rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Save className="w-3.5 h-3.5 text-[#F28C28]" />
                      <span>{isSavingProfile ? 'Menyimpan...' : 'Simpan Pengaturan Profil'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ==================== EDITORIAL PROPOSAL & COMPANY PROFILE SHOWCASE ==================== */}
      <article id="top" className="divide-y divide-slate-200/80">
        {/* 1. HERO PROPOSITION */}
        <section className="px-4 sm:px-8 py-12 sm:py-16 bg-white">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="text-xs uppercase tracking-widest text-slate-500 font-medium">
                    <span>{activeProfile.brandName}</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>{activeProfile.parentBrand}</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span className="text-[#D97706] font-semibold">{activeSegment.label}</span>
                  </div>

                  <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#1F3A5F] leading-[1.12]">
                    {activeSegment.heroHeadline}
                  </h1>

                  <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                    {activeSegment.heroSubheadline}
                  </p>
                </div>

                {/* Personalized recipient line when filled */}
                {(recipientOrg.trim() || !isHostMode) && (
                  <div className="bg-[#FAF9F6] border border-slate-200 rounded-xl p-4 sm:p-5 max-w-2xl space-y-1">
                    <div className="text-xs font-medium text-slate-500">
                      Dokumen Penawaran Program · {proposalDate}
                    </div>
                    <div className="text-sm sm:text-base font-bold text-[#1F3A5F]">
                      Kepada Yth. {recipientContactPerson.trim() ? `${recipientContactPerson.trim()} — ` : ''}
                      {recipientOrg.trim() || activeSegment.recipientPlaceholder}
                    </div>
                    {customNote.trim() && (
                      <p className="text-xs sm:text-sm text-slate-600 pt-1">{customNote.trim()}</p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadProposalPdf}
                    className="px-5 py-3 text-sm font-bold text-white bg-[#1F3A5F] hover:bg-[#162a45] rounded-lg transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4 text-[#F28C28]" />
                    <span>Unduh Proposal PDF</span>
                  </button>

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-3 text-sm font-semibold text-[#1F3A5F] bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600" />
                    <span>Diskusi via WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Right architectural executive proof card */}
              <div className="lg:col-span-4 bg-[#1F3A5F] text-white rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="text-xs uppercase tracking-widest text-[#F28C28] font-semibold">
                    Keunggulan Utama untuk {activeSegment.shortLabel}
                  </div>
                  <ul className="space-y-3.5 text-sm text-white/90 leading-relaxed">
                    {activeSegment.keyPriorities.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#F28C28] shrink-0 mt-1" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-white/15 space-y-1">
                  <div className="text-xs text-white/65">Target Dampak Peserta</div>
                  <div className="text-sm font-semibold text-white leading-snug">
                    {activeSegment.recommendedOutcome}
                  </div>
                </div>
              </div>
            </div>

            {/* Full-width 4-Column KPI Proof Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-200">
              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-slate-200">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F3A5F] tabular-nums">
                  {materials.length}+
                </div>
                <div className="text-xs font-medium text-slate-600 mt-1">
                  Kurikulum Teruji Siap Pakai
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-slate-200">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F3A5F] tabular-nums">
                  0 Aplikasi
                </div>
                <div className="text-xs font-medium text-slate-600 mt-1">
                  Peserta Scan QR Langsung via Browser HP
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-slate-200">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F3A5F] tabular-nums">
                  AI + Rubrik
                </div>
                <div className="text-xs font-medium text-slate-600 mt-1">
                  Bedah Lembar Kerja & Rapor Coaching PDF
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-slate-200">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F3A5F] tabular-nums">
                  1 Klik LPJ
                </div>
                <div className="text-xs font-medium text-slate-600 mt-1">
                  Laporan Rekap Instansi & HRD Siap Cetak
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. TENTANG KAMI, VISI & MISI */}
        <section id="tentang" className="px-4 sm:px-8 py-12 sm:py-16 bg-[#FAF9F6]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-6 space-y-4">
              <div className="text-xs uppercase tracking-widest text-slate-500 font-medium">
                01. Profil & Filosofi Akademi
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F3A5F]">
                Tentang {activeProfile.brandName}
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {activeSegment.openingParagraph}
              </p>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {activeProfile.aboutSummary}
              </p>
            </div>

            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5">
              <div>
                <div className="text-xs uppercase tracking-wider font-bold text-[#D97706]">
                  Visi Kami
                </div>
                <p className="text-sm sm:text-base font-semibold text-[#1F3A5F] leading-relaxed mt-1.5">
                  {activeProfile.vision}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <div className="text-xs uppercase tracking-wider font-bold text-[#1F3A5F]">
                  Misi Utama
                </div>
                <ol className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
                  {activeProfile.missionPoints.map((m, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#F28C28] tabular-nums mt-0.5">
                        0{idx + 1}.
                      </span>
                      <span>{m}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* 3. MENGAPA BERBEDA & SISTEM MENGAJAR 4 PILAR */}
        <section id="sistem" className="px-4 sm:px-8 py-12 sm:py-16 bg-white">
          <div className="max-w-6xl mx-auto space-y-12">
            {/* Comparison Table */}
            <div className="space-y-5">
              <div className="max-w-2xl space-y-2">
                <div className="text-xs uppercase tracking-widest text-slate-500 font-medium">
                  02. Keunggulan Pendekatan
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F3A5F]">
                  Perbedaan Pelatihan Konvensional vs Sistem obeeAcademy
                </h2>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#1F3A5F] text-white text-xs uppercase tracking-wider">
                      <th className="py-3.5 px-4 font-semibold w-44">Aspek</th>
                      <th className="py-3.5 px-4 font-semibold">Pelatihan Konvensional</th>
                      <th className="py-3.5 px-4 font-semibold bg-[#162a45]">
                        Sistem obeeAcademy
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {CONVENTIONAL_VS_OBEE_COMPARISON.map((row, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                        <td className="py-3.5 px-4 font-bold text-[#1F3A5F] align-top">
                          {row.aspect}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 align-top">
                          {row.conventional}
                        </td>
                        <td className="py-3.5 px-4 text-teal-900 font-medium bg-teal-50/40 align-top">
                          {row.obeeAcademy}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 4 Teaching Pillars */}
            <div className="space-y-5">
              <div className="max-w-2xl space-y-2">
                <div className="text-xs uppercase tracking-widest text-slate-500 font-medium">
                  03. Sistem Mengajar PartnerUp Live
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F3A5F]">
                  4 Pilar Siklus Pembelajaran Terukur
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {TEACHING_PILLARS.map((pillar) => (
                  <div
                    key={pillar.number}
                    className="p-6 rounded-xl bg-[#FAF9F6] border border-slate-200 space-y-3"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-mono text-xs font-bold text-[#F28C28] tabular-nums">
                        {pillar.number} · {pillar.subtitle}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#1F3A5F]">
                      {pillar.title}
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-600 leading-relaxed">
                      {pillar.points.map((pt, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-[#1F3A5F] font-bold">·</span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* 3 Execution Stages */}
            <div className="space-y-4">
              <h3 className="font-display text-xl font-bold text-[#1F3A5F]">
                Alur Pelaksanaan Kerja Sama (Pra-Acara hingga LPJ)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {EXECUTION_STAGES.map((stage) => (
                  <div
                    key={stage.phase}
                    className="p-5 rounded-xl bg-white border border-slate-200 space-y-2.5"
                  >
                    <div className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
                      {stage.phase}
                    </div>
                    <h4 className="font-display text-base font-bold text-[#1F3A5F]">
                      {stage.title}
                    </h4>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {stage.items.map((it, idx) => (
                        <li key={idx}>• {it}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. KATALOG KURIKULUM SIAP PAKAI */}
        <section id="kurikulum" className="px-4 sm:px-8 py-12 sm:py-16 bg-[#FAF9F6]">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="text-xs uppercase tracking-widest text-slate-500 font-medium">
                  04. Katalog Kurikulum Aktif
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F3A5F]">
                  Pilihan Topik Pelatihan Siap Selenggara ({materials.length} Modul)
                </h2>
                <p className="text-sm text-slate-600">
                  Seluruh modul telah dilengkapi slide terstruktur, panduan fasilitator, dan lembar kerja praktik peserta yang dapat dikombinasikan sesuai target acara.
                </p>
              </div>

              {/* Cluster filter segmented control */}
              <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
                <button
                  type="button"
                  onClick={() => setActiveClusterFilter('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeClusterFilter === 'all'
                      ? 'bg-[#1F3A5F] text-white'
                      : 'text-slate-600 hover:text-[#1F3A5F]'
                  }`}
                >
                  Semua Klaster
                </button>
                {clusteredAllMaterials.map((group) => (
                  <button
                    key={group.clusterName}
                    type="button"
                    onClick={() => setActiveClusterFilter(group.clusterName)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeClusterFilter === group.clusterName
                        ? 'bg-[#1F3A5F] text-white'
                        : 'text-slate-600 hover:text-[#1F3A5F]'
                    }`}
                  >
                    {group.clusterName.split(':')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-8">
              {displayedClusters.map((group) => (
                <div key={group.clusterName} className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#1F3A5F] border-b border-slate-200 pb-2">
                    <Layers className="w-4 h-4 text-[#F28C28]" />
                    <span>{group.clusterName}</span>
                    <span className="text-xs font-normal text-slate-500 tabular-nums">
                      · {group.items.length} Modul
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {group.items.map((mat) => {
                      const isIncludedInProposal = selectedMaterialIds.includes(mat.id);
                      const slideCount = mat.content?.slides?.length || 0;
                      const questionCount = mat.content?.questions?.length || 0;
                      return (
                        <div
                          key={mat.id}
                          className="p-5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between space-y-4"
                        >
                          <div className="space-y-2">
                            <div className="text-xs text-slate-500 tabular-nums">
                              <span>{mat.category || 'Kurikulum obeeAcademy'}</span>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span>{slideCount} Slide</span>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span>{questionCount} Lembar Kerja</span>
                            </div>

                            <h3 className="font-display text-base font-bold text-[#1F3A5F] leading-snug">
                              {mat.seminarTitle}
                            </h3>

                            {mat.description && (
                              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                                {mat.description}
                              </p>
                            )}
                          </div>

                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                            {isHostMode ? (
                              <button
                                type="button"
                                onClick={() => handleToggleMaterialSelection(mat.id)}
                                className={`font-semibold cursor-pointer ${
                                  isIncludedInProposal ? 'text-emerald-700' : 'text-slate-400'
                                }`}
                              >
                                {isIncludedInProposal ? '+ Masuk Proposal PDF' : '+ Tambah ke Proposal'}
                              </button>
                            ) : (
                              <span className="text-slate-500">Tersedia Offline / Online</span>
                            )}

                            {isHostMode && onOpenPreviewMaterial && (
                              <button
                                type="button"
                                onClick={() => onOpenPreviewMaterial(mat)}
                                className="font-semibold text-[#1F3A5F] hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                <span>Pratinjau</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. PAKET LAYANAN, SKEMA INVESTASI & DELIVERABLES */}
        <section id="paket" className="px-4 sm:px-8 py-12 sm:py-16 bg-white">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs uppercase tracking-widest text-slate-500 font-medium">
                05. Format Program & Deliverables
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F3A5F]">
                Pilihan Skema Penyelenggaraan Pelatihan
              </h2>
              <p className="text-sm text-slate-600">
                Durasi, kapasitas peserta, dan kedalaman pendampingan bersifat modular menyesuaikan anggaran serta sasaran lembaga Anda.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {activeProfile.packages.map((pkg, idx) => {
                const investLabel = getPackageInvestmentLabel(pkg);
                return (
                  <div
                    key={pkg.id}
                    className="p-6 rounded-xl bg-[#FAF9F6] border border-slate-200 flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-3">
                      <div className="text-xs text-slate-500 tabular-nums">
                        <span className="font-semibold text-[#D97706]">Paket 0{idx + 1}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{pkg.durationLabel}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{pkg.capacityLabel}</span>
                      </div>

                      <h3 className="font-display text-xl font-bold text-[#1F3A5F]">
                        {pkg.name}
                      </h3>

                      <p className="text-sm text-slate-600 leading-relaxed">{pkg.summary}</p>

                      <ul className="space-y-1.5 text-sm text-slate-700 pt-1">
                        {pkg.highlights.map((hl, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-slate-500">
                          Skema Investasi
                        </div>
                        <div className="text-sm font-bold text-[#1F3A5F] mt-0.5">
                          {investLabel}
                        </div>
                      </div>
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 text-xs font-semibold text-[#1F3A5F] bg-white hover:bg-slate-50 border border-slate-300 rounded-lg whitespace-nowrap shrink-0"
                      >
                        Konsultasi Paket
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Deliverables Block */}
            <div className="p-6 sm:p-8 rounded-2xl bg-[#1F3A5F] text-white space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-widest text-[#F28C28] font-semibold">
                    Dokumentasi & Output Resmi
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold mt-1">
                    Apa yang Diterima Penyelenggara Setelah Acara?
                  </h3>
                </div>
                <FileText className="w-7 h-7 text-[#F28C28]" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {CLIENT_DELIVERABLES.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-white/8 border border-white/15 space-y-1"
                  >
                    <div className="text-sm font-bold text-white">{item.title}</div>
                    <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Agency Technology Ecosystem Block: obeeMarketeam AI & Logo & Packaging Toolkit */}
            <div className="p-6 sm:p-8 rounded-2xl bg-[#FAF9F6] border border-[#1F3A5F]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="text-xs uppercase tracking-widest text-[#D97706] font-bold">
                  Ekosistem Teknologi Pendukung Agensi
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#1F3A5F]">
                  Didukung obeeMarketeam AI &amp; Logo &amp; Packaging Toolkit
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Untuk instansi, inkubator bisnis, maupun klien korporasi yang membutuhkan akselerasi pasca-pelatihan, Obeecreatives mengintegrasikan kurikulum kelas dengan <strong>obeeMarketeam AI</strong> (riset <em>search intent</em>, perumusan <em>Brand Brain &amp; Value Proposition</em>, dan kampanye digital) serta <strong>obeecreatives — Logo &amp; Packaging Toolkit</strong> (moodboard identitas visual, teks &amp; mockup kemasan 3D, audit <em>silent selling</em>, hingga kesiapan cetak &amp; studio foto produk).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href="https://obeemarketeamai.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3 rounded-xl bg-[#1F3A5F] hover:bg-[#162a45] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-xs transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-[#F28C28] shrink-0" />
                  <span>obeeMarketeam AI</span>
                </a>
                <a
                  href="https://visual-moodboard.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3 rounded-xl bg-white hover:bg-slate-50 border border-[#2A9D8F]/50 text-[#1F3A5F] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-xs transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-[#2A9D8F] shrink-0" />
                  <span>Logo &amp; Packaging Toolkit</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 6. TIM PENGAJAR & CTA PENUTUP */}
        <section className="px-4 sm:px-8 py-12 sm:py-16 bg-[#FAF9F6]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
              <div className="text-xs uppercase tracking-widest text-slate-500 font-medium">
                06. Tim Fasilitator & Narasumber
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#1F3A5F]">
                {activeProfile.trainerName}
              </h3>
              <div className="text-sm font-semibold text-[#D97706]">
                {activeProfile.trainerTitle}
              </div>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {activeProfile.trainerBio}
              </p>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="text-xs uppercase tracking-widest text-slate-500 font-medium">
                  Kontak Resmi Kerja Sama
                </div>
                <h3 className="font-display text-xl font-bold text-[#1F3A5F]">
                  Jadwalkan Presentasi atau Diskusi Kebutuhan
                </h3>
                <div className="space-y-2 text-sm text-slate-700 pt-1">
                  <div className="flex items-center gap-2.5">
                    <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold tabular-nums">
                      WhatsApp: {activeProfile.contactWhatsapp}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#1F3A5F] shrink-0" />
                    <span>{activeProfile.contactEmail}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-[#F28C28] shrink-0" />
                    <span>{activeProfile.contactCity}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadProposalPdf}
                  className="flex-1 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#1F3A5F] hover:bg-[#162a45] rounded-lg flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-[#F28C28]" />
                  <span>Unduh Proposal PDF</span>
                </button>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#F28C28] hover:bg-[#d97719] rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Hubungi WA</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
};
