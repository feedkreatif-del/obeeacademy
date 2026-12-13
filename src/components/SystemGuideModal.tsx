import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Printer,
  X,
  Search,
  Layers,
  Sparkles,
  Server,
  Smartphone,
  Copy,
  CheckCircle,
  HelpCircle,
  Cpu,
  Monitor,
  ShieldCheck,
  Download,
  Share2,
  ExternalLink,
  ChevronRight,
  Code2,
  Sliders,
  Tv,
  Send,
  UserCheck,
  Image as ImageIcon,
  Check,
  Megaphone,
  Plus,
  Edit3,
  Trash2,
  RotateCcw,
  Save,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { BrandThemeConfig } from '../types';
import { db } from '../firebase';
import { printSystemDocumentationGuide } from '../utils/handoutExport';
import {
  CampaignPlaybookState,
  DEFAULT_PLAYBOOK_CAMPAIGNS,
  loadCampaignPlaybookLocal,
  MARKETEAM_GOAL_MAX_CHARS,
  MARKETEAM_STUDIO_URL,
  MARKETEAM_SUPERVISION_CHECKLIST,
  PlaybookAdObjective,
  PlaybookCampaignItem,
  PlaybookCampaignStatus,
  saveCampaignPlaybook,
  subscribeCampaignPlaybook,
} from '../utils/campaignPlaybook';

interface SystemGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  seminarTitle: string;
  organizerName: string;
  brandTheme?: BrandThemeConfig;
}

export const SystemGuideModal: React.FC<SystemGuideModalProps> = ({
  isOpen,
  onClose,
  seminarTitle,
  organizerName,
  brandTheme,
}) => {
  const [activeChapter, setActiveChapter] = useState<'all' | '1' | '2' | '3' | '4' | '5' | '6' | '7'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPrinting, setIsPrinting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [playbookState, setPlaybookState] = useState<CampaignPlaybookState>(() =>
    loadCampaignPlaybookLocal()
  );
  const [isSavingPlaybook, setIsSavingPlaybook] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCampaignId, setEditingCampaignId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formWaveTag, setFormWaveTag] = useState('');
  const [formStatus, setFormStatus] = useState<PlaybookCampaignStatus>('ready');
  const [formObjective, setFormObjective] = useState<PlaybookAdObjective>('Traffic');
  const [formGoalPrompt, setFormGoalPrompt] = useState('');
  const [formScheduleOutputs, setFormScheduleOutputs] = useState('');
  const [formSupervisionNotes, setFormSupervisionNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeCampaignPlaybook(db, (nextState) => {
      setPlaybookState(nextState);
    });
    return () => unsub();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopySnippet = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handlePrintPdf = () => {
    setIsPrinting(true);
    printSystemDocumentationGuide({
      seminarTitle,
      organizerName,
      brandTheme,
      campaigns: playbookState.campaigns,
    });
    setTimeout(() => setIsPrinting(false), 2000);
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?role=editor`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const matchesSearch = (text: string) => {
    if (!searchQuery.trim()) return true;
    return text.toLowerCase().includes(searchQuery.toLowerCase().trim());
  };

  const resetCampaignForm = () => {
    setIsFormOpen(false);
    setEditingCampaignId(null);
    setFormTitle('');
    setFormWaveTag('');
    setFormStatus('ready');
    setFormObjective('Traffic');
    setFormGoalPrompt('');
    setFormScheduleOutputs('');
    setFormSupervisionNotes('');
  };

  const openNewCampaignForm = () => {
    const nextNum = playbookState.campaigns.length + 1;
    setEditingCampaignId(null);
    setFormTitle(`Campaign #${nextNum} — `);
    setFormWaveTag('Gelombang Lanjutan obeeAcademy');
    setFormStatus('ready');
    setFormObjective('Traffic');
    setFormGoalPrompt('');
    setFormScheduleOutputs('');
    setFormSupervisionNotes('');
    setIsFormOpen(true);
  };

  const openEditCampaignForm = (item: PlaybookCampaignItem) => {
    setEditingCampaignId(item.id);
    setFormTitle(item.title);
    setFormWaveTag(item.waveTag);
    setFormStatus(item.status);
    setFormObjective(item.adObjective);
    setFormGoalPrompt(item.goalPrompt);
    setFormScheduleOutputs(item.scheduleAndOutputs);
    setFormSupervisionNotes(item.supervisionNotes);
    setIsFormOpen(true);
  };

  const handlePersistCampaigns = async (nextCampaigns: PlaybookCampaignItem[]) => {
    setIsSavingPlaybook(true);
    try {
      const saved = await saveCampaignPlaybook(db, {
        campaigns: nextCampaigns,
        updatedAt: Math.trunc(Date.now()),
      });
      setPlaybookState(saved);
    } finally {
      setIsSavingPlaybook(false);
    }
  };

  const handleSaveCampaignForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = formTitle.trim();
    const cleanGoal = formGoalPrompt.trim().slice(0, MARKETEAM_GOAL_MAX_CHARS);
    if (!cleanTitle || !cleanGoal) return;

    const now = Math.trunc(Date.now());
    let nextCampaigns: PlaybookCampaignItem[];

    if (editingCampaignId) {
      nextCampaigns = playbookState.campaigns.map((c) =>
        c.id === editingCampaignId
          ? {
              ...c,
              title: cleanTitle,
              waveTag: formWaveTag.trim() || c.waveTag,
              status: formStatus,
              adObjective: formObjective,
              goalPrompt: cleanGoal,
              scheduleAndOutputs: formScheduleOutputs.trim(),
              supervisionNotes: formSupervisionNotes.trim(),
              updatedAt: now,
            }
          : c
      );
    } else {
      const nextOrder = playbookState.campaigns.length + 1;
      const newCampaign: PlaybookCampaignItem = {
        id: `cmp_custom_${now.toString(36)}`,
        orderNumber: nextOrder,
        title: cleanTitle,
        waveTag: formWaveTag.trim() || `Gelombang #${nextOrder}`,
        status: formStatus,
        adObjective: formObjective,
        language: 'Bahasa Indonesia',
        goalPrompt: cleanGoal,
        scheduleAndOutputs: formScheduleOutputs.trim(),
        supervisionNotes: formSupervisionNotes.trim(),
        isCustom: true,
        updatedAt: now,
      };
      nextCampaigns = [...playbookState.campaigns, newCampaign];
    }

    await handlePersistCampaigns(nextCampaigns);
    resetCampaignForm();
  };

  const handleUpdateCampaignStatus = async (id: string, status: PlaybookCampaignStatus) => {
    const now = Math.trunc(Date.now());
    const nextCampaigns = playbookState.campaigns.map((c) =>
      c.id === id ? { ...c, status, updatedAt: now } : c
    );
    await handlePersistCampaigns(nextCampaigns);
  };

  const handleDeleteCustomCampaign = async (id: string) => {
    const nextCampaigns = playbookState.campaigns.filter((c) => c.id !== id);
    await handlePersistCampaigns(nextCampaigns);
  };

  const handleResetBuiltInCampaign = async (id: string) => {
    const seed = DEFAULT_PLAYBOOK_CAMPAIGNS.find((d) => d.id === id);
    if (!seed) return;
    const nextCampaigns = playbookState.campaigns.map((c) => (c.id === id ? { ...seed } : c));
    await handlePersistCampaigns(nextCampaigns);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-[#FFF7EC] text-[#1F3A5F] rounded-2xl shadow-2xl border border-[#1F3A5F]/20 flex flex-col max-h-[92vh] overflow-hidden my-auto animate-in fade-in duration-200">
        
        {/* Top Header Bar */}
        <div className="bg-[#1F3A5F] text-white px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F28C28] flex items-center justify-center text-white shrink-0 shadow-md">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white/15 px-2 py-0.5 rounded text-[#F28C28]">
                  Dokumentasi & Manual Resmi
                </span>
                <span className="text-[10px] text-white/60 font-mono hidden sm:inline">v2.4 Enterprise</span>
              </div>
              <h2 className="text-base sm:text-xl font-bold tracking-tight text-white">
                Buku Panduan Teknis & Penggunaan obeeAcademy
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <button
              type="button"
              onClick={handlePrintPdf}
              disabled={isPrinting}
              className="px-3.5 py-2 rounded-xl bg-[#F28C28] hover:bg-[#d97719] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-95 disabled:opacity-50"
              title="Simpan dokumen panduan lengkap sebagai file PDF resmi"
            >
              <Printer className="w-4 h-4" />
              <span>{isPrinting ? 'Membuka PDF...' : 'Cetak / Unduh PDF (A4)'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
              title="Tutup panduan"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white border-b border-[#1F3A5F]/10 px-4 sm:px-6 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5 shrink-0">
          {/* Chapter Quick Switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 text-xs font-semibold">
            <button
              onClick={() => setActiveChapter('all')}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                activeChapter === 'all'
                  ? 'bg-[#1F3A5F] text-white font-bold'
                  : 'bg-slate-100 text-[#1F3A5F]/75 hover:bg-slate-200'
              }`}
            >
              Semua Bab
            </button>
            <button
              onClick={() => setActiveChapter('1')}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                activeChapter === '1'
                  ? 'bg-[#1F3A5F] text-white font-bold'
                  : 'bg-slate-100 text-[#1F3A5F]/75 hover:bg-slate-200'
              }`}
            >
              Bab 1: Latar Belakang
            </button>
            <button
              onClick={() => setActiveChapter('2')}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                activeChapter === '2'
                  ? 'bg-[#1F3A5F] text-white font-bold'
                  : 'bg-slate-100 text-[#1F3A5F]/75 hover:bg-slate-200'
              }`}
            >
              Bab 2: Struktur & Engine
            </button>
            <button
              onClick={() => setActiveChapter('3')}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                activeChapter === '3'
                  ? 'bg-[#1F3A5F] text-white font-bold'
                  : 'bg-slate-100 text-[#1F3A5F]/75 hover:bg-slate-200'
              }`}
            >
              Bab 3: Istilah Teknis
            </button>
            <button
              onClick={() => setActiveChapter('4')}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                activeChapter === '4'
                  ? 'bg-[#1F3A5F] text-white font-bold'
                  : 'bg-slate-100 text-[#1F3A5F]/75 hover:bg-slate-200'
              }`}
            >
              Bab 4: Cara Pakai
            </button>
            <button
              onClick={() => setActiveChapter('5')}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                activeChapter === '5'
                  ? 'bg-[#F28C28] text-white font-bold shadow-xs'
                  : 'bg-amber-100/70 text-amber-900 hover:bg-amber-100'
              }`}
            >
              Bab 5: Duplikasi App
            </button>
            <button
              onClick={() => setActiveChapter('6')}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                activeChapter === '6'
                  ? 'bg-emerald-700 text-white font-bold shadow-xs'
                  : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              Bab 6: Promosi IG (DM)
            </button>
            <button
              onClick={() => setActiveChapter('7')}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                activeChapter === '7'
                  ? 'bg-[#1F3A5F] text-white font-bold shadow-xs ring-2 ring-[#F28C28]/60'
                  : 'bg-[#FFF7EC] text-[#1F3A5F] border border-[#F28C28]/40 hover:bg-amber-50'
              }`}
            >
              Bab 7: Playbook Marketeam
            </button>
          </div>

          {/* Search Input */}
          <div className="relative min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari topik atau istilah..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-[#1F3A5F] focus:outline-none focus:ring-1 focus:ring-[#1F3A5F]"
            />
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-8 text-sm leading-relaxed">

          {/* Quick Notice Banner */}
          <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-950">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-[#F28C28] shrink-0" />
              <span>
                Panduan ini dirancang untuk pemateri, fasilitator workshop, panitia proyektor, hingga pengembang perangkat lunak. Seluruh isi dapat Anda cetak atau simpan sebagai dokumen PDF resmi format A4.
              </span>
            </div>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-3 py-1.5 bg-[#F28C28] text-white rounded-lg font-bold shrink-0 hover:bg-[#d97719] transition-colors cursor-pointer flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh PDF Sekarang</span>
            </button>
          </div>

          {/* BAB 1: Latar Belakang & Alasan Pengembangan */}
          {(activeChapter === 'all' || activeChapter === '1') && matchesSearch('latar belakang alasan pengembangan pasif active recall retensi') && (
            <section className="bg-white rounded-2xl border border-[#1F3A5F]/15 p-5 sm:p-7 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-[#1F3A5F]/15">
                <span className="w-7 h-7 rounded-lg bg-[#1F3A5F] text-white font-extrabold text-xs flex items-center justify-center">
                  1
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-[#1F3A5F]">
                  Latar Belakang & Alasan Pengembangan
                </h3>
              </div>

              <div className="space-y-3 text-xs sm:text-sm text-[#1F3A5F]/85">
                <p>
                  Seminar dan pelatihan bisnis UMKM sering kali terjebak dalam masalah <em>Passive Audience Trap</em>: pemateri berbicara satu arah di panggung menggunakan slide PowerPoint statis, sementara peserta di ruangan hanya mendengarkan secara pasif. Akibatnya, retensi pemahaman materi turun drastis di bawah 10% setelah 24 jam.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
                  <div className="bg-[#FFF7EC] border border-[#F28C28]/30 rounded-xl p-3.5 space-y-1">
                    <div className="font-bold text-[#1F3A5F] text-xs uppercase tracking-wide flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#F28C28]"></span>
                      Masalah Kertas Tercecer
                    </div>
                    <p className="text-xs text-[#1F3A5F]/75">
                      Lembar kerja fisik sulit direkap pemateri saat seminar berlangsung, tulisan tangan tidak terbaca, dan hasil latihan peserta sering hilang atau tidak pernah dipraktikkan.
                    </p>
                  </div>

                  <div className="bg-[#FFF7EC] border border-[#F28C28]/30 rounded-xl p-3.5 space-y-1">
                    <div className="font-bold text-[#1F3A5F] text-xs uppercase tracking-wide flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#F28C28]"></span>
                      Presenter Buta Respon
                    </div>
                    <p className="text-xs text-[#1F3A5F]/75">
                      Pemateri di panggung tidak memiliki indikator waktu-nyata apakah peserta paham atau bingung. Sesi tanya jawab sering didominasi 1 orang sementara yang lain sungkan.
                    </p>
                  </div>

                  <div className="bg-[#FFF7EC] border border-[#F28C28]/30 rounded-xl p-3.5 space-y-1">
                    <div className="font-bold text-[#1F3A5F] text-xs uppercase tracking-wide flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#F28C28]"></span>
                      Friksi Download Aplikasi
                    </div>
                    <p className="text-xs text-[#1F3A5F]/75">
                      Aplikasi interaktif umum mengharuskan peserta mengunduh puluhan MB di PlayStore, registrasi email/OTP, atau memasukkan PIN ruangan yang menghabiskan 15 menit awal acara.
                    </p>
                  </div>
                </div>

                <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 space-y-2 text-xs text-blue-950 mt-2">
                  <span className="font-bold uppercase tracking-wider text-[#1F3A5F] block">
                    Solusi Terpadu: Ekosistem 4-Titik obeeAcademy
                  </span>
                  <p>
                    Aplikasi ini mengintegrasikan 4 peran secara sinkron dalam satu basis data awan real-time:
                    <strong> Layar Proyektor Panggung</strong>, <strong>Remote HP Pemateri</strong>, <strong>Smartphone Peserta</strong>, dan <strong>Meja Moderasi Co-Host</strong> — tanpa perlu instalasi aplikasi apapun (*Zero-Install Web App*).
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* BAB 2: Struktur Web Apps & Arsitektur Sistem */}
          {(activeChapter === 'all' || activeChapter === '2') && matchesSearch('struktur arsitektur database firestore react tailwind view role') && (
            <section className="bg-white rounded-2xl border border-[#1F3A5F]/15 p-5 sm:p-7 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-[#1F3A5F]/15">
                <span className="w-7 h-7 rounded-lg bg-[#1F3A5F] text-white font-extrabold text-xs flex items-center justify-center">
                  2
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-[#1F3A5F]">
                  Struktur Web Apps & Arsitektur Sistem
                </h3>
              </div>

              <div className="space-y-3 text-xs sm:text-sm text-[#1F3A5F]/85">
                <p>
                  obeeAcademy dibangun di atas fondasi teknologi web modern dengan sinkronisasi reaktif multi-klien berbasis WebSockets Firestore:
                </p>

                {/* Architecture Table */}
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#1F3A5F] text-white">
                        <th className="p-2.5 font-bold">Lapisan (Layer)</th>
                        <th className="p-2.5 font-bold">Teknologi</th>
                        <th className="p-2.5 font-bold">Peran & Fungsi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="p-2.5 font-bold text-[#1F3A5F]">Frontend SPA</td>
                        <td className="p-2.5 font-mono text-slate-600">React 19 + TypeScript + Vite</td>
                        <td className="p-2.5">Rendering antarmuka interaktif responsif, manajemen status hook terisolasi, strict type safety.</td>
                      </tr>
                      <tr className="bg-slate-50/50">
                        <td className="p-2.5 font-bold text-[#1F3A5F]">Styling & Tema</td>
                        <td className="p-2.5 font-mono text-slate-600">Tailwind CSS v4</td>
                        <td className="p-2.5">CSS kustom dinamis untuk brand organisasi (Primary, Accent, Secondary, Background) & responsivitas layar.</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-[#1F3A5F]">Cloud Database</td>
                        <td className="p-2.5 font-mono text-slate-600">Google Cloud Firestore</td>
                        <td className="p-2.5">Penyimpanan dokumen awan reaktif dengan listener <code>onSnapshot</code> latensi rendah (&lt;100ms).</td>
                      </tr>
                      <tr className="bg-slate-50/50">
                        <td className="p-2.5 font-bold text-[#1F3A5F]">Keamanan Rules</td>
                        <td className="p-2.5 font-mono text-slate-600">firestore.rules</td>
                        <td className="p-2.5">Validasi granular tipe dokumen, pencegahan injeksi teks, kontrol akses kiriman peserta vs moderator.</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-[#1F3A5F]">Ekspor & Cetak PDF</td>
                        <td className="p-2.5 font-mono text-slate-600">Isolated Iframe Print Engine</td>
                        <td className="p-2.5">Mencetak Slide A4 Landscape, Buku Saku A4 Portrait, & Panduan Sistem tanpa memengaruhi DOM layar.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <h4 className="font-bold text-[#1F3A5F] text-xs uppercase tracking-wider pt-2">
                  Daftar 6 View Utama & Tanggung Jawabnya:
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl border border-slate-200 bg-white">
                    <div className="font-bold text-xs text-[#1F3A5F]">1. Layar Proyektor (<code>projector</code>)</div>
                    <p className="text-xs text-slate-600 mt-1">Kanban board panggung lebar untuk menampilkan kurasi jawaban peserta, grafik polling live, dan sorotan tanya jawab.</p>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-200 bg-white">
                    <div className="font-bold text-xs text-[#1F3A5F]">2. Materi Slide (<code>slides</code>)</div>
                    <p className="text-xs text-slate-600 mt-1">Presentasi visual 16:9 berukuran dinamis, footer terkunci, laci overlay panggung (Jawaban, Polling, Q&A, QR), dan tombol cetak PDF.</p>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-200 bg-white">
                    <div className="font-bold text-xs text-[#1F3A5F]">3. Remote HP (<code>remote</code>)</div>
                    <p className="text-xs text-slate-600 mt-1">Kendali di smartphone pemateri: clicker slide, countdown timer, contekan analogi panggung (cue cards), dan saklar bagi slide.</p>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-200 bg-white">
                    <div className="font-bold text-xs text-[#1F3A5F]">4. HP Peserta (<code>participant</code>)</div>
                    <p className="text-xs text-slate-600 mt-1">Workspace interaktif peserta via QR code: Lembar kerja 6 tahap, polling live, Q&A, Bio IG, Slide Reader, dan unduh PDF.</p>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-200 bg-white">
                    <div className="font-bold text-xs text-[#1F3A5F]">5. Ruang Moderasi (<code>moderation</code>)</div>
                    <p className="text-xs text-slate-600 mt-1">Meja kerja co-host untuk menyaring jawaban masuk, menandai bintang (star) agar otomatis tayang di layar proyektor.</p>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-200 bg-white">
                    <div className="font-bold text-xs text-[#1F3A5F]">6. Editor Materi (<code>editor</code>)</div>
                    <p className="text-xs text-slate-600 mt-1">Studio kustomisasi no-code untuk mengubah judul seminar, soal lembar kerja, susunan slide, polling, dan tema warna organisasi.</p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* BAB 3: Glosarium Istilah Teknis UI & Engine */}
          {(activeChapter === 'all' || activeChapter === '3') && matchesSearch('istilah teknis kanban sizing sticky footer cue cards onsnapshot state machine brand theme') && (
            <section className="bg-white rounded-2xl border border-[#1F3A5F]/15 p-5 sm:p-7 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-[#1F3A5F]/15">
                <span className="w-7 h-7 rounded-lg bg-[#1F3A5F] text-white font-extrabold text-xs flex items-center justify-center">
                  3
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-[#1F3A5F]">
                  Glosarium Istilah Teknis (UI & Engine)
                </h3>
              </div>

              <div className="space-y-4 text-xs sm:text-sm text-[#1F3A5F]/85">
                {/* UI Terms */}
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#F28C28] mb-2 flex items-center gap-1.5">
                    <Monitor className="w-4 h-4" />
                    <span>A. Istilah Teknis Pada Antarmuka (UI / UX)</span>
                  </h4>
                  <div className="space-y-2.5">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Dynamic Kanban Card Sizing</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Algoritma adaptif yang menghitung jumlah kartu kanban pada slide: 1 kartu dibuat menjadi <em>Hero Banner</em> besar; 2 kartu dibuat 2 kolom besar; 3-4 kartu dibuat proporsional; dan 5-6 kartu dibuat grid kompak. Menjamin teks tetap terbaca jelas baik oleh peserta usia muda maupun lanjut usia tanpa huruf mengecil drastis.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Sticky / Locked Viewport Footer</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Arsitektur CSS <code>h-screen overflow-hidden flex flex-col</code> di mana bilah navigasi bawah dan nomor slide terkunci di dasar layar, tidak pernah terdorong ke bawah atau terpotong keluar layar meski isi slide bertambah panjang.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Presenter Cue Cards (Contekan Panggung)</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Panel khusus di Remote HP pemateri yang memuat poin bicara kunci (*Key Talking Points*), studi kasus analogi dunia nyata, pertanyaan pemicu audiens, dan timer batas waktu aman per slide.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Slide Drawer Overlays</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Laci pop-up semi-transparan yang dapat dibuka pemateri di atas layar slide panggung tanpa keluar dari slide (Drawer: Jawaban Peserta, Polling Live, Tanya Jawab Q&A, QR Code).
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Zero-Certainty Proof Matrix</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Formula kurikulum seri PartnerUp di obeeAcademy yang mengajarkan UMKM membuktikan klaim produk dengan 4 pilar bukti rasional tak terbantahkan (Angka Waktu Terukur, Sertifikasi Resmi, Garansi Ganti Rugi, dan Uji Laboratorium).
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">IG Bio Hook Synthesizer</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Mesin perakit profil Instagram bisnis 4 baris otomatis di HP peserta berdasarkan penggabungan jawaban lembar kerja (Hook, Solusi, Bukti Rasional, Ajakan Beli WhatsApp).
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Role-Based Stealth Auth & Triple-Tap Trigger</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Arsitektur antarmuka tanpa tombol mencolok. Tombol panel presenter disembunyikan sepenuhnya dari HP peserta agar tidak timbul rasa penasaran. Pemateri mengaktifkan panel via gestur ketuk 3x di header atau ikon gembok samar di footer, dilindungi verifikasi PIN keamanan modal.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Floating Developer & Presenter Switcher Pill</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Tombol navigasi mengambang khusus yang hanya muncul di layar pemateri setelah PIN terbuka. Memungkinkan pemateri beralih instan antara mode simulasi HP peserta dan layar presenter tanpa harus mengetik ulang PIN.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Engine Terms */}
                <div className="pt-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#1F3A5F] mb-2 flex items-center gap-1.5">
                    <Cpu className="w-4 h-4" />
                    <span>B. Istilah Teknis Pada Mesin & Backend (Engine)</span>
                  </h4>
                  <div className="space-y-2.5">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Reactive Cloud Firestore Subscription (<code>onSnapshot</code>)</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Mekanisme listener WebSocket dua arah Google Firebase. Saat pemateri menekan tombol <em>Next</em> di remote HP, slide di layar proyektor panggung bergerak serentak dalam hitungan milidetik (&lt;100ms) tanpa me-refresh halaman.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Distributed Clicker State Machine</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Mesin status terdistribusi dalam dokumen <code>session_state/active</code> yang mengoordinasikan nomor slide aktif, mode interaksi, laci aktif, dan izin baca slide peserta secara sinkron.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Cloud-Hashed PIN Guard & Google Mentor Auth</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Sistem otentikasi berlapis yang memverifikasi Akun Google Mentor resmi atau mencocokkan PIN kustom (minimal 6 karakter) menggunakan hash SHA-256 bersalt di Cloud Firestore tanpa menyematkan PIN bawaan di sisi klien.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Brand Theme Sanitizer & CSS Variable Injection</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Mesin tema cerdas yang memvalidasi format warna heksadesimal sebelum diinjeksikan ke root DOM. Menjaga warna default obeeAcademy | Obeecreatives tetap utuh jika terjadi masukan warna tidak valid, sekaligus menyinkronkan tema ke seluruh komponen cetak dokumen PDF.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Content Hydration & Fallback Schema</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Logika ketahanan aplikasi yang membaca konten kustom di Firestore, dan jika ada kolom yang kosong, sistem secara aman menggunakan data cadangan default obeeAcademy tanpa mengalami error crash.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-[#1F3A5F] text-xs">Isolated Iframe Print Engine</div>
                      <p className="text-xs text-slate-600 mt-1">
                        Mesin cetak dokumen PDF berbasis iframe tersembunyi yang menyusun kode HTML & CSS cetak secara steril tanpa merender tombol navigasi web, menghasilkan berkas PDF yang sangat rapi untuk dicetak atau disimpan.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* BAB 4: Panduan Cara Pakai Lengkap */}
          {(activeChapter === 'all' || activeChapter === '4') && matchesSearch('cara pakai pemateri proyektor peserta moderasi remote cetak pdf') && (
            <section className="bg-white rounded-2xl border border-[#1F3A5F]/15 p-5 sm:p-7 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-[#1F3A5F]/15">
                <span className="w-7 h-7 rounded-lg bg-[#1F3A5F] text-white font-extrabold text-xs flex items-center justify-center">
                  4
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-[#1F3A5F]">
                  Panduan Penggunaan Langkah Demi Langkah (Cara Pakai)
                </h3>
              </div>

              <div className="space-y-4 text-xs sm:text-sm text-[#1F3A5F]/85">
                {/* Speaker Workflow */}
                <div className="space-y-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#F28C28]">
                    A. Panduan Untuk Pemateri di Panggung (Laptop + Smartphone Remote)
                  </h4>
                  <ol className="list-decimal pl-5 space-y-1.5 text-xs">
                    <li>
                      <strong>Hubungkan Laptop ke Proyektor:</strong> Buka tautan web di laptop panggung, pilih menu <strong>Materi Slide</strong>, lalu tekan tombol Fullscreen (F11 atau tombol layar penuh di kanan bawah slide).
                    </li>
                    <li>
                      <strong>Buka Remote di Ponsel Pemateri:</strong> Buka link web di ponsel Anda, pilih menu <strong>Remote HP</strong>. Anda kini memegang remote clicker nirkabel dengan tombol Maju/Mundur besar dan timer countdown.
                    </li>
                    <li>
                      <strong>Gunakan Contekan Panggung (Cue Cards):</strong> Di bawah tombol slide pada ponsel Anda, baca contekan rahasia berupa poin bicara, analogi nyata, dan durasi rekomendasi.
                    </li>
                    <li>
                      <strong>Buka Jawaban / Polling di Layar Proyektor:</strong> Saat masuk ke sesi praktik, tekan tombol <strong>"Buka Jawaban"</strong> atau <strong>"Polling"</strong> pada ponsel Anda. Layar proyektor otomatis menampilkan interaksi tanpa Anda menyentuh laptop.
                    </li>
                    <li>
                      <strong>Buka Akses Slide ke HP Peserta:</strong> Jika peserta meminta materi dibagikan, geser saklar <strong>"Buka Akses Slide di HP: AKTIF"</strong> di Remote HP Anda.
                    </li>
                    <li>
                      <strong>Bagikan & Download Poster QR Peserta:</strong> Pada box <em>"Scan HP untuk Menjawab"</em> di layar proyektor atau laci QR materi slide, klik tombol <strong>"Download"</strong> untuk mengunduh poster gambar siap cetak (PNG) atau klik <strong>"Share ke WhatsApp"</strong> untuk langsung membagikan tautan interaktif ke grup WhatsApp peserta.
                    </li>
                  </ol>
                </div>

                {/* Participant Workflow */}
                <div className="space-y-2 pt-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#1F3A5F]">
                    B. Panduan Untuk Peserta Seminar (via Smartphone)
                  </h4>
                  <ol className="list-decimal pl-5 space-y-1.5 text-xs">
                    <li>
                      <strong>Pindai QR Code:</strong> Arahkan kamera ponsel ke QR code yang tampil di layar proyektor atau buka link seminar yang dibagikan panitia.
                    </li>
                    <li>
                      <strong>Isi Lembar Kerja:</strong> Ketik nama usaha dan jawab pertanyaan 1 hingga 6 secara bertahap sesuai aba-aba pemateri.
                    </li>
                    <li>
                      <strong>Baca Slide Mandiri:</strong> Jika pemateri mengaktifkan akses slide, masuk ke tab <strong>"Baca Slide"</strong> untuk membolak-balik seluruh halaman materi tanpa mengganggu slide di layar depan.
                    </li>
                    <li>
                      <strong>Simpan PDF / Bagikan ke WhatsApp:</strong> Masuk ke tab <strong>"Bio IG & Materi"</strong>. Klik <strong>"Simpan PDF Buku Saku & Jawaban"</strong> untuk mengunduh dokumen A4 resmi, atau klik <strong>"Kirim ke WhatsApp"</strong> untuk mengirim rangkuman ke nomor pribadi atau grup tim.
                    </li>
                  </ol>
                </div>

                {/* Moderation Workflow */}
                <div className="space-y-2 pt-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#1F3A5F]">
                    C. Panduan Untuk Tim Panitia & Moderasi (Co-Host)
                  </h4>
                  <p className="text-xs text-slate-600">
                    Buka menu <strong>Moderasi</strong> di laptop operator. Pantau jawaban yang masuk. Gunakan dua jenis sorotan pada box jawaban peserta:
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
                    <li>
                      <strong>⭐ Sorot Besar:</strong> Mengangkat jawaban ke banner utama panggung dengan tipografi jumbo (sangat terbaca dari baris belakang) untuk dibedah mendalam bersama pemateri.
                    </li>
                    <li>
                      <strong>⭐ Sorot Kecil:</strong> Menyorot jawaban dalam kartu kompak berbingkai emas elegan di jajaran panggung, ideal saat ingin menampilkan 2–4 jawaban inspiratif sekaligus tanpa memenuhi seluruh layar.
                    </li>
                  </ul>
                </div>

                {/* D. Presenter Security & PIN System */}
                <div className="space-y-2 pt-3 border-t border-slate-200">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>D. Prosedur Keamanan & Akses Rahasia Panel Presenter (PIN Security)</span>
                  </h4>
                  <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200/80 space-y-2 text-xs">
                    <p className="text-rose-950">
                      <strong>Mengapa Disembunyikan?</strong> Tombol panel pemateri sengaja dihilangkan 100% dari layar ponsel peserta agar peserta tidak penasaran atau sengaja mengklik kendali panggung saat scan QR code.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-slate-700 pt-1">
                      <div className="bg-white p-2.5 rounded-lg border border-rose-100">
                        <strong className="text-rose-800 block mb-1">Cara Buka 1: Ketuk 3x di Header</strong>
                        Ketuk 3 kali berturut-turut pada logo atau judul kelas di bilah header atas (tersamar dan tidak menampilkan tombol gembok di tampilan publik).
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-rose-100">
                        <strong className="text-rose-800 block mb-1">Cara Buka 2: Login Google Mentor</strong>
                        Gunakan tombol verifikasi Akun Google Mentor resmi langsung dari jendela otentikasi pemateri tanpa perlu mengetik PIN.
                      </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-rose-100 text-slate-700">
                      <strong className="text-rose-800 block mb-1">Verifikasi PIN Rahasia & Navigasi Cepat</strong>
                      Masukkan PIN rahasia pemateri (minimal 6 karakter/angka yang Anda atur sendiri dan tersinkron ke Cloud). Begitu terverifikasi, tombol mengambang <strong>[🛡️ Panel Presenter]</strong> akan muncul otomatis di layar HP Anda untuk beralih instan antar role. Saat selesai, klik tombol <strong>[🔒 Kunci]</strong> di kanan atas.
                    </div>
                  </div>
                </div>

                {/* E. Custom Brand Color Picker */}
                <div className="space-y-2 pt-3 border-t border-slate-200">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#1F3A5F] flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-[#F28C28]" />
                    <span>E. Panduan Kustomisasi Tema Warna Brand Organisasi</span>
                  </h4>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs text-slate-700">
                    <p>
                      Aplikasi mendukung penyesuaian identitas visual (*brand identity*) secara instan tanpa mengganggu arsitektur antarmuka:
                    </p>
                    <ol className="list-decimal pl-5 space-y-1">
                      <li>Buka menu <strong>Editor Materi</strong>, lalu klik tab <strong>"Tema Warna Organisasi"</strong>.</li>
                      <li>Pilih salah satu dari <strong>5 Preset Siap Pakai</strong> (Default obeeAcademy | Obeecreatives, Royal Blue BUMN, Emerald Syariah, Crimson Executive, Tech Indigo) atau gunakan palet pemilih warna hex bebas.</li>
                      <li>Warna Utama (Primary), Aksen (Accent), Sekunder (Secondary), dan Background akan langsung berubah secara <em>live preview</em> di seluruh layar dan template cetak dokumen PDF.</li>
                      <li>Tersedia tombol <strong>"Kembalikan ke Default"</strong> jika Anda ingin mengembalikan warna standar obeeAcademy kapan saja.</li>
                    </ol>
                  </div>
                </div>

                {/* F. Material Sharing SOP */}
                <div className="space-y-2 pt-3 border-t border-slate-200">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#1F3A5F] flex items-center gap-1.5">
                    <Share2 className="w-4 h-4 text-[#F28C28]" />
                    <span>F. Standar Operasional & 5 Opsi Pembagian Materi ke Peserta</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <strong className="text-[#1F3A5F] block mb-1">1. Slide Reader Mandiri di HP</strong>
                      Diaktifkan oleh pemateri lewat saklar <em>"Akses Slide HP Peserta: AKTIF"</em> di Remote HP. Peserta dapat membolak-balik halaman slide tanpa mengganggu slide di proyektor panggung.
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <strong className="text-[#1F3A5F] block mb-1">2. Unduh PDF Buku Saku & Jawaban (A4)</strong>
                      Peserta masuk ke tab <em>"Bio IG & Materi"</em> dan mengeklik tombol unduh PDF resmi berformat dokumen A4 yang merangkum hasil kerja dan intisari materi.
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <strong className="text-[#1F3A5F] block mb-1">3. Kirim Ringkasan ke WhatsApp</strong>
                      Format teks rapi langsung dikirim ke nomor pribadi peserta atau grup bisnis melalui integrasi tautan WhatsApp otomatis.
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <strong className="text-[#1F3A5F] block mb-1">4. Unduh Berkas Teks (.TXT)</strong>
                      Opsi hemat kuota untuk peserta yang ingin menyimpan catatan dalam berkas teks murni untuk diedit di catatan HP mereka.
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-200 md:col-span-2">
                      <strong className="text-[#1F3A5F] block mb-1">5. Ekspor Rekapitulasi Data Jawaban Peserta (CSV untuk Panitia)</strong>
                      Di navigasi atas pemateri, klik tombol <strong>"Unduh Rekap CSV"</strong> untuk mengekspor seluruh nama usaha dan respon jawaban ke file spreadsheet Excel/Google Sheets.
                    </div>
                  </div>
                </div>

                {/* G. Visual Media & Slide Image Integration */}
                <div className="space-y-2 pt-3 border-t border-slate-200">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#2A9D8F] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#2A9D8F]" />
                    <span>G. Panduan Penggunaan Gambar & Media Foto pada Slide Materi (Non-Breaking)</span>
                  </h4>
                  <div className="p-3.5 rounded-xl bg-[#E3F5F2]/40 border border-[#2A9D8F]/30 space-y-2.5 text-xs text-slate-700">
                    <p>
                      Materi slide kini mendukung penambahan foto atau gambar visual untuk membuat materi presentasi terlihat lebih hidup, variatif, dan mudah dipahami audiens:
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                      <div className="bg-white p-3 rounded-lg border border-[#2A9D8F]/25 space-y-1">
                        <strong className="text-[#1F3A5F] block">1. Dua Cara Input Gambar</strong>
                        <p className="text-[#1F3A5F]/80">
                          • <strong>Upload dari HP/Laptop:</strong> Pilih file foto dari galeri/memori perangkat. Sistem secara otomatis mengompres foto berukuran besar (5–10MB) menjadi format web-ready yang sangat ringan (&lt;180KB) tanpa mengurangi ketajaman.<br />
                          • <strong>Link URL Gambar:</strong> Tempel tautan gambar dari internet atau cloud storage (misal: Unsplash, CDN).
                        </p>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-[#2A9D8F]/25 space-y-1">
                        <strong className="text-[#1F3A5F] block">2. Tiga Opsi Posisi Tata Letak</strong>
                        <p className="text-[#1F3A5F]/80">
                          • <strong>Samping Kanan (Split 50:50):</strong> Poin kartu di kiri, foto visual di kanan (standar terbaik).<br />
                          • <strong>Samping Kiri (Split 50:50):</strong> Foto visual di kiri, poin kartu di kanan.<br />
                          • <strong>Banner Atas:</strong> Foto horizontal lebar membentang di atas poin kartu.
                        </p>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-[#2A9D8F]/25 space-y-1">
                        <strong className="text-[#1F3A5F] block">3. Jaminan Keutuhan Data (Non-Breaking)</strong>
                        <p className="text-[#1F3A5F]/80">
                          Fitur ini bersifat opsional murni. Slide yang tidak ditambahkan foto tetap mempertahankan 100% tata letak teks, kartu, dan rumus aslinya. Foto dapat dihapus kapan saja dengan tombol <em>Hapus Foto</em> dan slide langsung kembali ke tampilan semula.
                        </p>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-[#2A9D8F]/25 space-y-1">
                        <strong className="text-[#1F3A5F] block">4. Sinkronisasi di Semua Peran</strong>
                        <p className="text-[#1F3A5F]/80">
                          Foto yang terpasang otomatis tampil di <strong>Layar Proyektor</strong>, <strong>Layar Presenter Dual Mode</strong>, indikator thumbnail di <strong>Remote HP Pemateri</strong>, <strong>Mode Baca Mandiri HP Peserta</strong>, dan cetak dokumen <strong>Handout PDF A4</strong>.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* BAB 5: Panduan Duplikasi Web Apps Secara Menyeluruh */}
          {(activeChapter === 'all' || activeChapter === '5') && matchesSearch('duplikasi clone copy app github akun google firebase migrate export import') && (
            <section className="bg-white rounded-2xl border border-amber-300 p-5 sm:p-7 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-amber-200">
                <span className="w-7 h-7 rounded-lg bg-[#F28C28] text-white font-extrabold text-xs flex items-center justify-center">
                  5
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-[#1F3A5F]">
                  Panduan Duplikasi & Replikasi Web Apps
                </h3>
              </div>

              <div className="space-y-4 text-xs sm:text-sm text-[#1F3A5F]/85">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950">
                  <strong>Apakah aplikasi ini bisa diduplikasi?</strong><br/>
                  <strong>Sangat bisa!</strong> Anda dapat menduplikasi web apps ini untuk dipakai di <strong>akun Google yang sama</strong> maupun <strong>dipindahkan ke akun Google Anda yang lain</strong>, lalu <strong>melanjutkan pengembangan (*development*)</strong> di akun baru tersebut secara terpisah.
                </div>

                {/* Method 1 */}
                <div className="space-y-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#1F3A5F] flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-[#1F3A5F] text-white text-[10px]">Metode 1</span>
                    <span>Duplikasi Cepat di Akun Google yang Sama (Fitur "Copy App")</span>
                  </h4>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                    <p>
                      <strong>Kapan dipakai:</strong> Anda ingin membuat versi kelas topik baru (misal: "Workshop Fotografi Produk" atau "Kelas Social Media Strategy") di akun Google yang sama tanpa mengubah aplikasi obeeAcademy saat ini.
                    </p>
                    <ol className="list-decimal pl-5 space-y-1">
                      <li>Buka Google AI Studio di dashboard akun Google Anda.</li>
                      <li>Cari kartu aplikasi obeeAcademy, klik menu titik tiga (Opsi) lalu pilih <strong>"Copy App"</strong> atau <strong>"Duplicate"</strong>.</li>
                      <li>AI Studio otomatis membuat salinan proyek baru lengkap dengan database Firebase terpisah.</li>
                      <li>Buka aplikasi baru tersebut dan sesuaikan materi melalui <strong>Editor Materi</strong> atau melalui instruksi chat AI.</li>
                    </ol>
                  </div>
                </div>

                {/* Method 2 */}
                <div className="space-y-2 pt-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#F28C28] flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-[#F28C28] text-white text-[10px]">Metode 2</span>
                    <span>Pindah ke Akun Google Lain & Lanjut Development (via GitHub)</span>
                  </h4>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                    <p>
                      <strong>Kapan dipakai:</strong> Anda ingin memindahkan kepemilikan seluruh kode web apps ke akun Google kedua Anda dan melanjutkan coding/chatting dengan AI di akun tersebut.
                    </p>
                    <ol className="list-decimal pl-5 space-y-1">
                      <li>
                        <strong>Ekspor ke GitHub:</strong> Di pojok kanan atas jendela Google AI Studio akun pertama, klik menu <strong>Export to GitHub</strong>. Hubungkan akun GitHub Anda dan simpan ke repositori (misal: <code>my-obeeacademy-app</code>).
                      </li>
                      <li>
                        <strong>Buka Akun Google Kedua:</strong> Buka tab browser baru dengan akun Google kedua Anda, lalu masuk ke Google AI Studio.
                      </li>
                      <li>
                        <strong>Impor dari GitHub:</strong> Klik tombol <strong>Import from GitHub</strong>, pilih repositori yang baru saja Anda ekspor, lalu buat workspace baru.
                      </li>
                      <li>
                        <strong>Setup Firebase Baru:</strong> Setelah workspace terbuka di akun baru, ketik instruksi ke AI: <em>"Tolong aktifkan dan setup Firebase Firestore database untuk aplikasi ini serta deploy firestore.rules"</em>. AI akan otomatis mengaktifkan database independen di akun baru Anda.
                      </li>
                      <li>
                        <strong>Lanjutkan Development:</strong> Anda kini bebas memodifikasi, menambah fitur, atau meminta perubahan desain kapan saja di akun baru tersebut.
                      </li>
                    </ol>
                  </div>
                </div>

                {/* Pro Tip */}
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 space-y-1">
                  <div className="font-bold text-[#1F3A5F] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#F28C28]" />
                    <span>Tips Hemat: 1 Aplikasi untuk Banyak Seminar Berbeda</span>
                  </div>
                  <p>
                    Jika seminar Anda diadakan di hari atau sesi yang berbeda, Anda <strong>tidak perlu membuat duplikasi aplikasi baru</strong>! Cukup gunakan fitur <strong>Ekspor Cadangan JSON</strong> di menu Editor Materi untuk menyimpan topik A. Saat topik B dimulai, muat berkas JSON topik B. Begitu seminar selesai, unduh hasil jawaban peserta dengan tombol <strong>Unduh Rekap CSV</strong> di navigasi atas.
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* BAB 6: Panduan Promosi Instagram (Comment-to-DM & Follow Gate) */}
          {(activeChapter === 'all' || activeChapter === '6') && matchesSearch('instagram ig dm manychat follow gate komentar otomatis promosi akses terbatas obeeacademy naskah template') && (
            <section className="bg-white rounded-2xl border border-emerald-300 p-5 sm:p-7 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-emerald-200">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                    6
                  </span>
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-[#1F3A5F]">
                      Panduan Promosi Instagram: Comment-to-DM & Follow Gate
                    </h3>
                    <p className="text-xs text-[#1F3A5F]/65">
                      SOP membangun corong follower tertarget dengan kirim gambar + akses terbatas obeeAcademy otomatis ke DM.
                    </p>
                  </div>
                </div>
                <a
                  href="/assets/aistudio/Panduan-Instagram-Comment-to-DM-obeeAcademy.pdf"
                  download="Panduan-Instagram-Comment-to-DM-obeeAcademy.pdf"
                  className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs shrink-0 self-start sm:self-auto transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh PDF Khusus Bab 6</span>
                </a>
              </div>

              {/* A. Strategi Akses Terbatas */}
              <div className="space-y-2.5">
                <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" />
                  <span>A. Strategi &quot;Akses Terbatas&quot; yang Aman untuk obeeAcademy</span>
                </h4>
                <p className="text-xs text-[#1F3A5F]/80">
                  Jangan pernah membagikan akses panel host/mentor atau tools internal agensi ke follower acak. Gunakan 3 pintu publik di bawah ini sebagai hadiah di akhir alur DM:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1">
                    <div className="font-bold text-[#1F3A5F]">1. Kit Gambar + Bursa Kelas</div>
                    <div className="text-[11px] font-mono text-emerald-800">?view=unlock</div>
                    <p className="text-slate-600">
                      Follower komen <code>VALUE</code> &rarr; dapat 1 gambar Cheat Sheet/Poster di DM + tombol voting/daftar Bursa Kelas (otomatis mengisi Bank Database UMKM: WA, IG, nama usaha).
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1">
                    <div className="font-bold text-[#1F3A5F]">2. Preview Materi Terbatas</div>
                    <div className="text-[11px] font-mono text-emerald-800">?view=preview</div>
                    <p className="text-slate-600">
                      Follower komen <code>PREVIEW</code> &rarr; dapat tautan read-only untuk mengintip silabus &amp; contoh studi kasus obeeAcademy sebelum mendaftar kelas berbayar.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1">
                    <div className="font-bold text-[#1F3A5F]">3. Jalur B2B / Kampus / HRD</div>
                    <div className="text-[11px] font-mono text-emerald-800">?view=profile</div>
                    <p className="text-slate-600">
                      Panitia/komunitas komen <code>PROPOSAL</code> &rarr; DM mengirim poster ringkas program + tautan Company Profile &amp; kontak WhatsApp admin.
                    </p>
                  </div>
                </div>
              </div>

              {/* B. Kenapa Harus 2 Tahap */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                <div className="font-bold text-[#1F3A5F] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#F28C28]" />
                  <span>B. Aturan Penting Meta API: Jangan Taruh Link/Gambar di Pesan DM Pertama!</span>
                </div>
                <p>
                  Di pesan pembuka, gunakan tombol Quick Reply seperti <strong>[ Ambil Akses ]</strong> terlebih dahulu tanpa link eksternal. Saat user menekan tombol tersebut, otomatis tercatat user membalas pesan sehingga <strong>jendela DM 24 jam terbuka penuh</strong>. Barulah setelah itu bot aman menjalankan pengecekan <em>Follow Gate</em> lalu mengirim gambar dan link tujuan.
                </p>
              </div>

              {/* C. Checklist Teknis & Langkah Setup */}
              <div className="space-y-3 text-xs text-[#1F3A5F]/85">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#1F3A5F] flex items-center gap-1.5">
                  <Send className="w-4 h-4 text-[#F28C28]" />
                  <span>C. Langkah Teknis Setup dari Awal hingga Siap Tayang (ManyChat)</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="font-bold text-[#1F3A5F]">Tahap 1: Syarat Wajib di Aplikasi Instagram (Sering Lupa!)</div>
                    <ol className="list-decimal pl-4 space-y-1 text-slate-700">
                      <li>Ubah akun IG menjadi <strong>Akun Profesional</strong> (Kreator atau Bisnis).</li>
                      <li>Tautkan IG ke <strong>Halaman Facebook (Facebook Page)</strong> via Pusat Akun Meta.</li>
                      <li>Buka IG &rarr; <strong>Pengaturan &amp; Aktivitas</strong> &rarr; <strong>Pesan dan balasan cerita</strong> &rarr; <strong>Kontrol pesan</strong> &rarr; <strong>Alat yang terhubung</strong> &rarr; aktifkan <strong>Izinkan akses ke pesan (Allow access to messages)</strong>.</li>
                    </ol>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="font-bold text-[#1F3A5F]">Tahap 2: Hubungkan ke ManyChat</div>
                    <ol className="list-decimal pl-4 space-y-1 text-slate-700">
                      <li>Buka <code>manychat.com</code> &rarr; daftar &rarr; pilih channel <strong>Instagram</strong>.</li>
                      <li>Login dengan akun <strong>Facebook</strong> yang tertaut ke Page IG Anda dan centang semua izin.</li>
                      <li><em>Catatan paket:</em> Paket Free sudah bisa Komen &rarr; DM &rarr; Kirim Gambar &amp; Link. Fitur <strong>Follow Gate otomatis</strong> (cek user sudah follow) membutuhkan paket <strong>Pro</strong>. Jika pakai Free, gunakan soft-gate tombol <em>&quot;Udah follow&quot;</em> langsung ke pengiriman.</li>
                    </ol>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 md:col-span-2">
                    <div className="font-bold text-[#1F3A5F]">Tahap 3: Susun 4 Blok Automation Flow</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-slate-700">
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <strong className="text-[#1F3A5F] block">1. Trigger: User comments on Post or Reel</strong>
                        Pilih postingan tertentu / semua postingan. Isi kata kunci (misal: <code>VALUE</code>, <code>KELAS</code>). Aktifkan <em>Public auto-reply in comments</em> dengan 3–5 variasi balasan acak (contoh: &quot;Cek DM ya Kak!&quot;).
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <strong className="text-[#1F3A5F] block">2. DM 1: Pesan Pembuka Aman</strong>
                        Sapa pakai variabel <code>First Name</code> + jelaskan singkat benefit akses terbatas, lalu pasang 1 tombol Quick Reply: <strong>[ Ambil Akses ]</strong>.
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <strong className="text-[#1F3A5F] block">3. Condition: Follows IG Business (Follow Gate Loop)</strong>
                        Hubungkan <strong>[ Ambil Akses ]</strong> ke blok Condition <code>Follows IG = Yes</code>. Cabang <strong>NO</strong> kirim pengingat + tombol <strong>[ Udah follow ]</strong>, lalu <strong>tarik garis balik ke blok Condition yang sama</strong> agar terus me-loop jika belum follow.
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <strong className="text-[#1F3A5F] block">4. DM Final (Cabang YES): Gambar + Link Button</strong>
                        Klik <strong>+ Image</strong> untuk upload gambar JPG/PNG (poster/cheat sheet), tambahkan teks pengantar singkat, dan pasang tombol URL <strong>Open Website</strong> menuju <code>?view=unlock</code> atau <code>?view=preview</code>.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 flex items-start gap-2">
                  <ImageIcon className="w-4 h-4 text-[#1F3A5F] shrink-0 mt-0.5" />
                  <div>
                    <strong>Tahap 4 — Wajib Uji Coba Pakai Akun Kedua:</strong> Klik <strong>Set Live</strong>, lalu tes komentar memakai <strong>akun IG lain / teman</strong> (jangan akun admin sendiri). Pastikan saat belum follow tertahan di tombol <em>&quot;Udah follow&quot;</em>, dan begitu follow lalu klik tombol tersebut gambar + link langsung terkirim.
                  </div>
                </div>
              </div>

              {/* D. Template Copywriting Siap Salin */}
              <div className="space-y-2.5 pt-2 border-t border-slate-200">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#F28C28]">
                  D. Naskah &amp; Template DM Siap Salin (Tinggal Paste ke ManyChat)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {[
                    {
                      id: 'cta',
                      title: '1. CTA di Caption / Akhir Reels',
                      text: 'Mau Cheat Sheet Audit Value Proposition + akses terbatas kelas perdana obeeAcademy? Komen "VALUE" di bawah, nanti langsung aku kirim ke DM!',
                    },
                    {
                      id: 'dm1',
                      title: '2. DM Pembuka (Pasang tombol Quick Reply: Ambil Akses)',
                      text: 'Halo {First Name}! 👋 Makasih udah komen "VALUE". Ini paket akses terbatas obeeAcademy: Infografis Audit Value Proposition + prioritas kuota Bursa Kelas UMKM. Klik tombol di bawah untuk ambil ya 👇',
                    },
                    {
                      id: 'gate',
                      title: '3. DM Follow Gate — Cabang NO (Tombol: Udah follow)',
                      text: 'Akses terbatas ini khusus followers @akun_kamu 🙏 Follow dulu, terus klik "Udah follow" di bawah ya.',
                    },
                    {
                      id: 'final',
                      title: '4. DM Final — Cabang YES (Upload Gambar + Tombol URL ?view=unlock)',
                      text: 'Makasih udah follow! ✨ Ini Cheat Sheet-nya ya. Untuk ikut voting jadwal & amankan kuota kelas perdana obeeAcademy, langsung buka portalnya di bawah 👇',
                    },
                  ].map((tpl) => (
                    <div key={tpl.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#1F3A5F] mb-1">{tpl.title}</div>
                        <p className="text-slate-700 whitespace-pre-line font-mono text-[11px] bg-white p-2 rounded-lg border border-slate-200">
                          {tpl.text}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopySnippet(tpl.id, tpl.text)}
                        className="self-end px-2.5 py-1 rounded-lg bg-[#1F3A5F] hover:bg-[#152740] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        {copiedKey === tpl.id ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === tpl.id ? 'Tersalin!' : 'Salin Teks'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* BAB 7: Playbook & Prompt Campaign Marketeam (Khusus Host) */}
          {(activeChapter === 'all' || activeChapter === '7') &&
            matchesSearch(
              `marketeam campaign playbook prompt goal studio ${playbookState.campaigns
                .map((c) => `${c.title} ${c.waveTag} ${c.goalPrompt} ${c.scheduleAndOutputs} ${c.supervisionNotes}`)
                .join(' ')}`
            ) && (
              <section className="bg-white rounded-2xl border-2 border-[#1F3A5F]/20 p-5 sm:p-7 shadow-xs space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#1F3A5F]/15">
                  <div className="flex items-start sm:items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-[#1F3A5F] text-[#F28C28] font-extrabold text-xs flex items-center justify-center shrink-0">
                      7
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg sm:text-xl font-bold text-[#1F3A5F]">
                          Playbook &amp; Prompt Campaign Marketeam
                        </h3>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                          Khusus Host &amp; Tim Internal
                        </span>
                      </div>
                      <p className="text-xs text-[#1F3A5F]/65 mt-0.5">
                        Arsip hidup rencana campaign obeeAcademy: 1-klik salin Goal (&le; 1.000 karakter) ke Marketeam Studio, pantau status antrean, dan tambah campaign gelombang berikutnya.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href="/assets/aistudio/obeeacademy-color-palette.png"
                      download="obeeacademy-color-palette.png"
                      className="px-3 py-2 rounded-xl bg-white border border-[#1F3A5F]/20 hover:bg-slate-50 text-[#1F3A5F] text-xs font-bold flex items-center gap-1.5 transition-colors"
                      title="Unduh kartu referensi Color Palette obeeAcademy (PNG)"
                    >
                      <Download className="w-3.5 h-3.5 text-[#2A9D8F]" />
                      <span>Color Palette (PNG)</span>
                    </a>
                    <a
                      href={MARKETEAM_STUDIO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#1F3A5F] text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#F28C28]" />
                      <span>Buka Marketeam Studio</span>
                    </a>
                    <button
                      type="button"
                      onClick={openNewCampaignForm}
                      className="px-3.5 py-2 rounded-xl bg-[#F28C28] hover:bg-[#d97719] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Campaign Baru</span>
                    </button>
                  </div>
                </div>

                {/* A. Aturan Supervisi & Guardrails */}
                <div className="bg-[#FFF7EC] border border-[#F28C28]/35 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-xs uppercase tracking-wider text-[#1F3A5F] flex items-center gap-1.5">
                      <Megaphone className="w-4 h-4 text-[#F28C28]" />
                      <span>A. SOP &amp; Checklist Supervisi Marketeam (Wajib Dicek Sebelum Publish)</span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#1F3A5F]/70">
                      Brand Brain: obeeAcademy
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                    {MARKETEAM_SUPERVISION_CHECKLIST.map((rule, idx) => (
                      <div key={idx} className="bg-white rounded-lg border border-amber-200/80 p-2.5 space-y-1">
                        <div className="font-bold text-[#1F3A5F] text-[11px]">
                          {idx + 1}. {rule.title}
                        </div>
                        <p className="text-[11px] text-slate-600 leading-snug">{rule.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Form Tambah / Edit Campaign */}
                {isFormOpen && (
                  <form
                    onSubmit={handleSaveCampaignForm}
                    className="p-4 sm:p-5 rounded-xl bg-slate-50 border-2 border-[#F28C28]/50 space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                      <h4 className="font-bold text-sm text-[#1F3A5F]">
                        {editingCampaignId ? 'Edit Rencana Campaign' : 'Tambah Campaign Baru ke Buku Panduan'}
                      </h4>
                      <button
                        type="button"
                        onClick={resetCampaignForm}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <label className="font-bold text-[#1F3A5F] block">Judul Campaign *</label>
                        <input
                          type="text"
                          required
                          value={formTitle}
                          onChange={(e) => setFormTitle(e.target.value)}
                          placeholder="Contoh: Campaign #4 — Recaps & Testimoni Batch 1"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-[#1F3A5F] focus:outline-none focus:ring-1 focus:ring-[#1F3A5F]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-[#1F3A5F] block">Label Gelombang / Tanggal Tayang</label>
                        <input
                          type="text"
                          value={formWaveTag}
                          onChange={(e) => setFormWaveTag(e.target.value)}
                          placeholder="Contoh: Akhir Januari 2027 (Organik + Rekrutmen)"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-[#1F3A5F] focus:outline-none focus:ring-1 focus:ring-[#1F3A5F]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-[#1F3A5F] block">Ad Objective di Marketeam</label>
                        <select
                          value={formObjective}
                          onChange={(e) => setFormObjective(e.target.value as PlaybookAdObjective)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-[#1F3A5F] focus:outline-none focus:ring-1 focus:ring-[#1F3A5F]"
                        >
                          <option value="Traffic">Traffic (Organik, Kuis, Edukasi, Brand Story)</option>
                          <option value="Leads">Leads (Comment-to-DM, Voting Bursa Kelas, B2B)</option>
                          <option value="Sales">Sales (Konversi Pendaftaran & In-House Closing)</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-[#1F3A5F] block">Status Pelaksanaan</label>
                        <select
                          value={formStatus}
                          onChange={(e) => setFormStatus(e.target.value as PlaybookCampaignStatus)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-[#1F3A5F] focus:outline-none focus:ring-1 focus:ring-[#1F3A5F]"
                        >
                          <option value="ready">Siap Dijalankan</option>
                          <option value="active">Sedang Jalan / Produksi</option>
                          <option value="done">Sudah Dijalankan</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-[#1F3A5F]">
                          Prompt Tujuan Kampanye (Campaign Goal — Tempel ke Marketeam) *
                        </label>
                        <span
                          className={`font-mono font-bold text-[11px] ${
                            formGoalPrompt.length > MARKETEAM_GOAL_MAX_CHARS
                              ? 'text-red-600'
                              : formGoalPrompt.length > 880
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {formGoalPrompt.length} / {MARKETEAM_GOAL_MAX_CHARS} karakter
                        </span>
                      </div>
                      <textarea
                        required
                        rows={4}
                        maxLength={MARKETEAM_GOAL_MAX_CHARS}
                        value={formGoalPrompt}
                        onChange={(e) => setFormGoalPrompt(e.target.value)}
                        placeholder="Tulis prompt Goal dengan batas tegas maks 1.000 karakter..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-[#1F3A5F] font-mono text-[11px] focus:outline-none focus:ring-1 focus:ring-[#1F3A5F]"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <label className="font-bold text-[#1F3A5F] block">Jadwal Tayang &amp; Output Konten</label>
                        <textarea
                          rows={2}
                          value={formScheduleOutputs}
                          onChange={(e) => setFormScheduleOutputs(e.target.value)}
                          placeholder="Slot tanggal antrean IG, LinkedIn/TikTok, & keyword DM..."
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-[#1F3A5F] focus:outline-none focus:ring-1 focus:ring-[#1F3A5F]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-[#1F3A5F] block">Catatan Supervisi / Syarat Jalan</label>
                        <textarea
                          rows={2}
                          value={formSupervisionNotes}
                          onChange={(e) => setFormSupervisionNotes(e.target.value)}
                          placeholder="Hasil review, poin yang harus dijaga, atau prasyarat..."
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-[#1F3A5F] focus:outline-none focus:ring-1 focus:ring-[#1F3A5F]"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={resetCampaignForm}
                        className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingPlaybook}
                        className="px-4 py-2 rounded-lg bg-[#1F3A5F] hover:bg-[#152740] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isSavingPlaybook ? 'Menyimpan...' : 'Simpan ke Playbook'}</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* B. Daftar Campaign Cards */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-[#1F3A5F] flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-[#F28C28]" />
                      <span>B. Daftar Antrean &amp; Prompt Campaign ({playbookState.campaigns.length} Gelombang)</span>
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] font-semibold">
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                        Selesai: {playbookState.campaigns.filter((c) => c.status === 'done').length}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                        Siap Jalan: {playbookState.campaigns.filter((c) => c.status === 'ready').length}
                      </span>
                    </div>
                  </div>

                  {playbookState.campaigns.map((camp) => {
                    const statusBadge =
                      camp.status === 'done'
                        ? { label: 'Sudah Dijalankan', cls: 'bg-emerald-100 text-emerald-900 border-emerald-300' }
                        : camp.status === 'active'
                        ? { label: 'Sedang Jalan', cls: 'bg-blue-100 text-blue-900 border-blue-300' }
                        : { label: 'Siap Dijalankan', cls: 'bg-amber-100 text-amber-900 border-amber-300' };

                    const isBuiltIn = DEFAULT_PLAYBOOK_CAMPAIGNS.some((d) => d.id === camp.id);

                    return (
                      <div
                        key={camp.id}
                        className={`rounded-xl border p-4 sm:p-5 space-y-3 transition-colors ${
                          camp.status === 'ready'
                            ? 'bg-amber-50/40 border-[#F28C28]/50'
                            : 'bg-slate-50/70 border-slate-200'
                        }`}
                      >
                        {/* Card Header */}
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-2.5">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded border ${statusBadge.cls}`}>
                                {statusBadge.label}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#1F3A5F] text-white">
                                Ad Objective: {camp.adObjective}
                              </span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                                {camp.language}
                              </span>
                            </div>
                            <h5 className="font-bold text-sm sm:text-base text-[#1F3A5F]">{camp.title}</h5>
                            <p className="text-xs text-[#1F3A5F]/70 font-medium">{camp.waveTag}</p>
                          </div>

                          {/* Quick Status Switch & Actions */}
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <select
                              aria-label={`Ubah status ${camp.title}`}
                              value={camp.status}
                              disabled={isSavingPlaybook}
                              onChange={(e) =>
                                handleUpdateCampaignStatus(camp.id, e.target.value as PlaybookCampaignStatus)
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-bold text-[#1F3A5F] cursor-pointer"
                            >
                              <option value="ready">Status: Siap Dijalankan</option>
                              <option value="active">Status: Sedang Jalan</option>
                              <option value="done">Status: Sudah Dijalankan</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => openEditCampaignForm(camp)}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[#1F3A5F] cursor-pointer"
                              title="Edit campaign ini"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            {camp.isCustom ? (
                              <button
                                type="button"
                                onClick={() => handleDeleteCustomCampaign(camp.id)}
                                className="p-1.5 rounded-lg bg-white border border-red-200 hover:bg-red-50 text-red-600 cursor-pointer"
                                title="Hapus campaign tambahan ini"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              isBuiltIn && (
                                <button
                                  type="button"
                                  onClick={() => handleResetBuiltInCampaign(camp.id)}
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-500 cursor-pointer"
                                  title="Kembalikan ke isi bawaan"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                              )
                            )}
                          </div>
                        </div>

                        {/* Goal Prompt Box + 1-Click Copy */}
                        <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1F3A5F]">
                              Prompt Tujuan Kampanye (Campaign Goal)
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                                  camp.goalPrompt.length <= MARKETEAM_GOAL_MAX_CHARS
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'bg-red-50 text-red-700 border border-red-200'
                                }`}
                              >
                                {camp.goalPrompt.length} / {MARKETEAM_GOAL_MAX_CHARS} kar
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopySnippet(`goal_${camp.id}`, camp.goalPrompt)}
                                className="px-2.5 py-1 rounded-lg bg-[#1F3A5F] hover:bg-[#152740] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                {copiedKey === `goal_${camp.id}` ? (
                                  <Check className="w-3 h-3 text-emerald-300" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                <span>{copiedKey === `goal_${camp.id}` ? 'Goal Tersalin!' : 'Salin Prompt Goal'}</span>
                              </button>
                            </div>
                          </div>
                          <p className="text-[11px] sm:text-xs font-mono text-slate-700 whitespace-pre-line leading-relaxed">
                            {camp.goalPrompt}
                          </p>
                        </div>

                        {/* Schedule & Supervision */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                          {camp.scheduleAndOutputs && (
                            <div className="bg-white rounded-lg border border-slate-200 p-2.5 space-y-1">
                              <div className="font-bold text-[#1F3A5F] text-[11px]">Jadwal &amp; Output Konten</div>
                              <p className="text-[11px] text-slate-600 leading-relaxed">{camp.scheduleAndOutputs}</p>
                            </div>
                          )}
                          {camp.supervisionNotes && (
                            <div className="bg-amber-50/70 rounded-lg border border-amber-200 p-2.5 space-y-1">
                              <div className="font-bold text-amber-950 text-[11px] flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5 text-[#F28C28]" />
                                <span>Catatan Supervisi &amp; Prasyarat</span>
                              </div>
                              <p className="text-[11px] text-amber-950/90 leading-relaxed">{camp.supervisionNotes}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

        </div>

        {/* Bottom Actions Bar */}
        <div className="bg-white border-t border-[#1F3A5F]/15 px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#1F3A5F]/70">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Format Dokumen: Standar A4 Portrait (Cover, Daftar Isi, Glosarium & SOP)</span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleCopyLink}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {copiedLink ? <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Link Tersalin!' : 'Salin Link App'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintPdf}
              disabled={isPrinting}
              className="px-4 py-2 rounded-xl bg-[#F28C28] hover:bg-[#d97719] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-95 disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              <span>{isPrinting ? 'Membuka PDF...' : 'Cetak / Simpan PDF Panduan (A4)'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
