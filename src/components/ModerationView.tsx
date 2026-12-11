import React, { useState } from 'react';
import { WorksheetQuestion } from '../data/seminarData';
import {
  Shield,
  Check,
  Eye,
  EyeOff,
  Star,
  Trash2,
  Edit3,
  Download,
  ExternalLink,
  RefreshCw,
  MessageSquare,
  BookOpen,
  Sparkles,
  Store,
  Settings,
  Lock,
  Unlock,
  CheckCircle2,
  FileText,
  FolderPlus,
  Users,
  UserPlus,
  Archive,
  ShieldCheck,
  Power,
} from 'lucide-react';
import {
  AnswerDoc,
  CohostMember,
  CohostRole,
  EventSessionArchive,
  QnaDoc,
  SessionStateDoc,
} from '../types';

interface ModerationViewProps {
  questions: WorksheetQuestion[];
  sessionState: SessionStateDoc;
  allAnswers: AnswerDoc[];
  allQna: QnaDoc[];
  activeEventCode: string;
  eventArchives: EventSessionArchive[];
  getEventArchiveStats: (eventCode: string) => {
    answersCount: number;
    qnaCount: number;
    pollsCount: number;
  };
  onStartNewEventSession: (payload: {
    eventName: string;
    clientName: string;
    eventDate: string;
    eventLocation?: string;
    resetStage: boolean;
  }) => Promise<void>;
  onSwitchEventSession: (archive: EventSessionArchive) => Promise<void>;
  onDownloadEventReportPdf: (targetArchive?: EventSessionArchive) => void;
  onDownloadCsvForArchive?: (targetArchive: EventSessionArchive) => void;
  isPrimaryOwner: boolean;
  cohostTier: 'owner' | 'cohost_mentor' | 'moderator' | 'none';
  mentorEmail: string | null;
  cohostMembers: CohostMember[];
  onAddCohost: (payload: {
    email: string;
    displayName: string;
    role: CohostRole;
  }) => Promise<void>;
  onToggleCohostActive: (member: CohostMember, active: boolean) => Promise<void>;
  onRemoveCohost: (memberId: string) => Promise<void>;
  onLoginOwnerGoogle: () => Promise<void>;
  onToggleModerationGate: (enabled: boolean) => Promise<void>;
  onUpdateExternalEmbed: (platform: 'slido' | 'mentimeter' | 'custom', url: string) => Promise<void>;
  onToggleLockAnswers?: (locked: boolean, notice?: string) => Promise<void>;
  onApproveAnswer: (ans: AnswerDoc) => Promise<void>;
  onHideAnswer: (ans: AnswerDoc) => Promise<void>;
  onToggleStarAnswer: (ans: AnswerDoc, targetSize?: 'besar' | 'kecil') => Promise<void>;
  onUpdateAnswerDetails: (ans: AnswerDoc, newText: string, newMentorNote: string) => Promise<void>;
  onDeleteAnswer: (id: string) => Promise<void>;
  onApproveQna: (qna: QnaDoc) => Promise<void>;
  onHideQna: (qna: QnaDoc) => Promise<void>;
  onToggleStarQna: (qna: QnaDoc) => Promise<void>;
  onDeleteQna: (id: string) => Promise<void>;
  onClearAllDemoData: () => Promise<void>;
  onSeedSampleData: () => Promise<void>;
  onDownloadCsv: () => void;
  onOpenContentEditor: () => void;
}

export const ModerationView: React.FC<ModerationViewProps> = ({
  questions,
  sessionState,
  allAnswers,
  allQna,
  activeEventCode,
  eventArchives,
  getEventArchiveStats,
  onStartNewEventSession,
  onSwitchEventSession,
  onDownloadEventReportPdf,
  onDownloadCsvForArchive,
  isPrimaryOwner,
  cohostTier,
  mentorEmail,
  cohostMembers,
  onAddCohost,
  onToggleCohostActive,
  onRemoveCohost,
  onLoginOwnerGoogle,
  onToggleModerationGate,
  onUpdateExternalEmbed,
  onApproveAnswer,
  onHideAnswer,
  onToggleStarAnswer,
  onUpdateAnswerDetails,
  onDeleteAnswer,
  onApproveQna,
  onHideQna,
  onToggleStarQna,
  onDeleteQna,
  onClearAllDemoData,
  onSeedSampleData,
  onDownloadCsv,
  onOpenContentEditor,
  onToggleLockAnswers,
}) => {
  const [activeCategory, setActiveCategory] = useState<'answers' | 'qna' | 'embed' | 'events_team'>('answers');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'hidden'>('all');
  const [questionFilter, setQuestionFilter] = useState<number | 'all'>('all');

  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editMentorNote, setEditMentorNote] = useState('');

  const [embedPlatform, setEmbedPlatform] = useState<'slido' | 'mentimeter' | 'custom'>(
    sessionState.externalPlatform || 'slido'
  );
  const [embedUrlInput, setEmbedUrlInput] = useState(sessionState.externalEmbedUrl || '');
  const [embedSaved, setEmbedSaved] = useState(false);

  const [confirmClear, setConfirmClear] = useState(false);

  // Event & Batch Isolation Form State
  const [newEventName, setNewEventName] = useState('');
  const [newClientName, setNewClientName] = useState('');
  const [newEventDate, setNewEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newEventLocation, setNewEventLocation] = useState('');
  const [resetStageOnCreate, setResetStageOnCreate] = useState(true);
  const [eventBusy, setEventBusy] = useState(false);
  const [eventStatusMsg, setEventStatusMsg] = useState('');

  // Co-Host Invite Form State
  const [cohostEmailInput, setCohostEmailInput] = useState('');
  const [cohostNameInput, setCohostNameInput] = useState('');
  const [cohostRoleInput, setCohostRoleInput] = useState<CohostRole>('moderator');
  const [cohostBusy, setCohostBusy] = useState(false);
  const [cohostMsg, setCohostMsg] = useState('');
  const [cohostErr, setCohostErr] = useState('');

  const handleCreateEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventName.trim() || !newClientName.trim()) {
      setEventStatusMsg('Nama Acara dan Nama Instansi/Komunitas wajib diisi.');
      return;
    }
    setEventBusy(true);
    setEventStatusMsg('');
    try {
      await onStartNewEventSession({
        eventName: newEventName.trim(),
        clientName: newClientName.trim(),
        eventDate: newEventDate || new Date().toISOString().slice(0, 10),
        eventLocation: newEventLocation.trim(),
        resetStage: resetStageOnCreate,
      });
      setNewEventName('');
      setNewClientName('');
      setNewEventLocation('');
      setEventStatusMsg('Ruang acara baru aktif! Data acara sebelumnya tetap tersimpan aman di arsip.');
    } catch (err) {
      setEventStatusMsg(err instanceof Error ? err.message : 'Gagal membuat ruang acara baru.');
    } finally {
      setEventBusy(false);
    }
  };

  const handleInviteCohostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCohostBusy(true);
    setCohostMsg('');
    setCohostErr('');
    try {
      await onAddCohost({
        email: cohostEmailInput.trim(),
        displayName: cohostNameInput.trim(),
        role: cohostRoleInput,
      });
      setCohostMsg(`Akses ${cohostEmailInput.trim().toLowerCase()} berhasil ditambahkan!`);
      setCohostEmailInput('');
      setCohostNameInput('');
    } catch (err) {
      setCohostErr(err instanceof Error ? err.message : 'Gagal menambahkan Co-Host.');
    } finally {
      setCohostBusy(false);
    }
  };

  const pendingAnswersCount = allAnswers.filter((a) => a.status === 'pending').length;
  const pendingQnaCount = allQna.filter((q) => q.status === 'pending').length;

  const filteredAnswers = allAnswers.filter((a) => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (questionFilter !== 'all' && a.q !== questionFilter) return false;
    return true;
  });

  const filteredQna = allQna.filter((q) => {
    if (statusFilter !== 'all' && q.status !== statusFilter) return false;
    return true;
  });

  const startEditingAnswer = (ans: AnswerDoc) => {
    setEditingAnswerId(ans.id);
    setEditText(ans.text);
    setEditMentorNote(ans.mentorNote || '');
  };

  const saveEditedAnswer = async (ans: AnswerDoc) => {
    await onUpdateAnswerDetails(ans, editText.trim().slice(0, 250), editMentorNote.trim().slice(0, 200));
    setEditingAnswerId(null);
  };

  const handleSaveEmbed = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateExternalEmbed(embedPlatform, embedUrlInput.trim());
    setEmbedSaved(true);
    setTimeout(() => setEmbedSaved(false), 3000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Moderation Control Header */}
      <div className="bg-white border border-[#1F3A5F]/15 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 overflow-hidden">
        {/* Row 1: Title + Quick Action Links */}
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4 pb-5 border-b border-[#1F3A5F]/10">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F28C28]">
              <Shield className="w-4 h-4 shrink-0" />
              <span>Meja Kendali Panitia & Moderator Seminar</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F3A5F] leading-tight">
              Dasbor Moderasi & Saringan Jawaban Real-Time
            </h1>
            <p className="text-sm text-[#1F3A5F]/75 max-w-3xl leading-relaxed">
              Saring jawaban atau pertanyaan yang masuk sebelum ditampilkan di proyektor, beri catatan apresiasi hangat, atau buka Editor Materi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 max-w-full">
            <a
              href={`${window.location.pathname}?view=preview`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 text-emerald-900 text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-2xs whitespace-nowrap shrink-0"
              title="Buka tampilan preview materi panitia (baca-saja tanpa akses edit)"
            >
              <Eye className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Preview Materi Panitia</span>
            </a>

            <a
              href="https://obeemarketeamai.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2.5 rounded-xl bg-[#FFF7EC] border border-[#F28C28]/45 hover:bg-[#F28C28] hover:text-white text-[#1F3A5F] text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-2xs whitespace-nowrap shrink-0"
              title="Buka obeeMarketeam AI untuk menyusun Brand Brain & Riset Value Proposition secara langsung"
            >
              <ExternalLink className="w-4 h-4 text-[#F28C28] shrink-0" />
              <span>obeeMarketeam AI</span>
            </a>

            <a
              href="https://visual-moodboard.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2.5 rounded-xl bg-[#EEF7F6] border border-[#2A9D8F]/45 hover:bg-[#2A9D8F] hover:text-white text-[#1F3A5F] text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-2xs whitespace-nowrap shrink-0"
              title="Buka obeecreatives — Logo & Packaging Toolkit untuk demo visual, moodboard, & kemasan"
            >
              <ExternalLink className="w-4 h-4 text-[#2A9D8F] shrink-0" />
              <span>Packaging Toolkit</span>
            </a>

            <button
              type="button"
              onClick={onOpenContentEditor}
              className="px-3.5 py-2.5 rounded-xl bg-[#1F3A5F] hover:bg-[#162944] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Ubah Materi / Pertanyaan</span>
            </button>

            <button
              type="button"
              onClick={() => onDownloadEventReportPdf()}
              className="px-3.5 py-2.5 rounded-xl bg-[#F28C28] hover:bg-[#d97719] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shadow-xs"
              title="Unduh Laporan Rekapitulasi Pelatihan lengkap (LPJ) format PDF untuk instansi/klien"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Unduh Laporan LPJ (PDF)</span>
            </button>

            <button
              type="button"
              onClick={onDownloadCsv}
              className="px-3.5 py-2.5 rounded-xl bg-[#2A9D8F] hover:bg-[#218276] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Unduh CSV Rekap</span>
            </button>
          </div>
        </div>

        {/* Row 2: Live Gate & Moderation Switches */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Saklar Jeda Pengiriman Jawaban */}
          <div
            className={`border rounded-xl p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-colors ${
              sessionState.answersLocked
                ? 'bg-amber-500/15 border-amber-500/50'
                : 'bg-[#FFF7EC] border-[#1F3A5F]/20'
            }`}
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#1F3A5F] flex items-center gap-1.5">
                {sessionState.answersLocked ? (
                  <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                )}
                <span>Penerimaan Jawaban</span>
              </p>
              <p className="text-[11px] text-[#1F3A5F]/75 mt-0.5 leading-snug">
                {sessionState.answersLocked
                  ? 'DIJEDA: Pengisian lembar kerja dikunci'
                  : 'TERBUKA: Peserta bebas mengirim jawaban'}
              </p>
            </div>
            {onToggleLockAnswers && (
              <button
                type="button"
                onClick={() => onToggleLockAnswers(!sessionState.answersLocked)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  sessionState.answersLocked
                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {sessionState.answersLocked ? 'Kunci: ON (Buka)' : 'Terbuka (Jeda)'}
              </button>
            )}
          </div>

          {/* Saklar Mode Saringan Ketat */}
          <div className="bg-[#FFF7EC] border border-[#1F3A5F]/20 rounded-xl p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#1F3A5F]">
                Mode Saringan Ketat (Wajib Setujui Dulu)
              </p>
              <p className="text-[11px] text-[#1F3A5F]/75 mt-0.5 leading-snug">
                {sessionState.moderationEnabled
                  ? 'AKTIF: Jawaban masuk ke tab Menunggu Persetujuan'
                  : 'NONAKTIF: Jawaban peserta langsung tampil di proyektor'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleModerationGate(!sessionState.moderationEnabled)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                sessionState.moderationEnabled
                  ? 'bg-[#F28C28] text-white'
                  : 'bg-[#1F3A5F] text-white'
              }`}
            >
              {sessionState.moderationEnabled ? 'Saringan: ON' : 'Langsung Tampil'}
            </button>
          </div>
        </div>
      </div>

      {/* Category Tabs & Session Maintenance */}
      <div className="flex flex-wrap items-center justify-between gap-4 max-w-full">
        <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-xl border border-[#1F3A5F]/15 max-w-full">
          <button
            onClick={() => setActiveCategory('answers')}
            className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition-colors ${
              activeCategory === 'answers'
                ? 'bg-[#1F3A5F] text-white'
                : 'text-[#1F3A5F]/75 hover:bg-[#1F3A5F]/5'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Jawaban Lembar Kerja ({allAnswers.length})</span>
            {pendingAnswersCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#F28C28] text-white font-mono text-xs tabular-nums">
                {pendingAnswersCount} perlu cek
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveCategory('qna')}
            className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition-colors ${
              activeCategory === 'qna'
                ? 'bg-[#1F3A5F] text-white'
                : 'text-[#1F3A5F]/75 hover:bg-[#1F3A5F]/5'
            }`}
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>Pertanyaan Q&A Anonim ({allQna.length})</span>
            {pendingQnaCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#F28C28] text-white font-mono text-xs tabular-nums">
                {pendingQnaCount} perlu cek
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveCategory('embed')}
            className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition-colors ${
              activeCategory === 'embed'
                ? 'bg-[#1F3A5F] text-white'
                : 'text-[#1F3A5F]/75 hover:bg-[#1F3A5F]/5'
            }`}
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            <span>Integrasi Slido / Mentimeter</span>
          </button>

          <button
            onClick={() => setActiveCategory('events_team')}
            className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition-colors ${
              activeCategory === 'events_team'
                ? 'bg-[#1F3A5F] text-white'
                : 'text-[#1F3A5F]/75 hover:bg-[#1F3A5F]/5'
            }`}
          >
            <Users className="w-4 h-4 shrink-0 text-[#F28C28]" />
            <span>Acara Klien & Tim Co-Host</span>
          </button>
        </div>

        {/* Utility Buttons */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <button
            onClick={onSeedSampleData}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#1F3A5F]/20 hover:border-[#2A9D8F] text-[#1F3A5F] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Isi Contoh Jawaban UMKM</span>
          </button>

          {!confirmClear ? (
            <button
              onClick={() => setConfirmClear(true)}
              className="px-3.5 py-2 rounded-xl bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Bersihkan Jawaban Uji (Hari H)</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 bg-red-100 px-3 py-1.5 rounded-xl border border-red-300">
              <span className="text-xs font-bold text-red-900">Yakin hapus semua?</span>
              <button
                onClick={async () => {
                  await onClearAllDemoData();
                  setConfirmClear(false);
                }}
                className="px-2.5 py-1 rounded bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                Ya, Hapus
              </button>
              <button
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-1 rounded bg-white text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </div>

      {/* TAB 1: MODERASI JAWABAN LEMBAR KERJA */}
      {activeCategory === 'answers' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#1F3A5F]/15 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 bg-[#FFF7EC] p-1 rounded-lg border border-[#1F3A5F]/10 max-w-full">
              {(['all', 'pending', 'approved', 'hidden'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                    statusFilter === st
                      ? 'bg-[#1F3A5F] text-white'
                      : 'text-[#1F3A5F]/70 hover:text-[#1F3A5F]'
                  }`}
                >
                  {st === 'all' && `Semua (${allAnswers.length})`}
                  {st === 'pending' && `Menunggu (${allAnswers.filter((a) => a.status === 'pending').length})`}
                  {st === 'approved' && `Tampil di Layar (${allAnswers.filter((a) => a.status === 'approved').length})`}
                  {st === 'hidden' && `Disembunyikan (${allAnswers.filter((a) => a.status === 'hidden').length})`}
                </button>
              ))}
            </div>

            <select
              value={questionFilter}
              onChange={(e) =>
                setQuestionFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="rounded-lg border border-[#1F3A5F]/20 bg-white px-3 py-2 text-xs font-bold text-[#1F3A5F]"
            >
              <option value="all">Semua Bagian Materi (1–{questions.length})</option>
              {questions.map((q, idx) => (
                <option key={idx} value={idx}>
                  {q.sectionTitle}
                </option>
              ))}
            </select>
          </div>

          {filteredAnswers.length === 0 ? (
            <div className="bg-white border border-[#1F3A5F]/15 rounded-2xl p-10 text-center text-[#1F3A5F]/60">
              Tidak ada jawaban pada filter ini.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAnswers.map((ans) => {
                const qInfo = questions[ans.q] || questions[0];
                const isEditing = editingAnswerId === ans.id;

                return (
                  <div
                    key={ans.id}
                    className={`bg-white rounded-xl p-5 border transition-all ${
                      ans.status === 'pending'
                        ? 'border-[#F28C28] bg-[#FFF7EC]/40'
                        : ans.status === 'hidden'
                        ? 'border-slate-200 opacity-60'
                        : 'border-[#1F3A5F]/15'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#1F3A5F]/70">
                          <span className="font-bold text-[#1F3A5F]">
                            {qInfo ? qInfo.sectionTitle : `Pertanyaan #${ans.q + 1}`}
                          </span>
                          <span aria-hidden="true">·</span>
                          {ans.businessName ? (
                            <span className="font-bold text-[#2A9D8F] flex items-center gap-1">
                              <Store className="w-3.5 h-3.5" />
                              {ans.businessName}
                            </span>
                          ) : (
                            <span>Tanpa Nama Usaha</span>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {new Date(ans.ts).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-bold uppercase ${
                              ans.status === 'approved'
                                ? 'text-emerald-700'
                                : ans.status === 'pending'
                                ? 'text-[#F28C28]'
                                : 'text-red-700'
                            }`}
                          >
                            {ans.status === 'approved'
                              ? 'Tampil di Proyektor'
                              : ans.status === 'pending'
                              ? 'Menunggu Moderasi'
                              : 'Disembunyikan'}
                          </span>
                        </div>

                        {isEditing ? (
                          <div className="space-y-3 pt-2">
                            <div>
                              <label className="block text-xs font-bold text-[#1F3A5F] mb-1">
                                Sunting Teks Jawaban (Misal: Hapus Nomor HP / Rapikan Ejaan):
                              </label>
                              <input
                                type="text"
                                value={editText}
                                onChange={(e) => setEditText(e.target.value)}
                                className="w-full rounded-lg border border-[#1F3A5F]/30 px-3 py-2 text-sm font-medium"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-[#2A9D8F] mb-1">
                                Tambah Catatan Apresiasi / Masukan Pemateri (Tampil saat disorot):
                              </label>
                              <input
                                type="text"
                                value={editMentorNote}
                                onChange={(e) => setEditMentorNote(e.target.value)}
                                placeholder="Contoh: Bagus sekali! Sudah ada bukti angka 3 bulan dan target jelas."
                                className="w-full rounded-lg border border-[#2A9D8F]/40 px-3 py-2 text-sm"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => saveEditedAnswer(ans)}
                                className="px-3.5 py-1.5 rounded-lg bg-[#2A9D8F] text-white text-xs font-bold cursor-pointer"
                              >
                                Simpan Perubahan
                              </button>
                              <button
                                onClick={() => setEditingAnswerId(null)}
                                className="px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-lg font-bold text-[#1F3A5F]">{ans.text}</p>
                            {ans.subText && (
                              <p className="text-sm text-[#1F3A5F]/75">{ans.subText}</p>
                            )}
                            {ans.mentorNote && (
                              <p className="text-xs font-semibold text-[#2A9D8F] flex items-center gap-1 pt-1">
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Catatan Pemateri: {ans.mentorNote}</span>
                              </p>
                            )}
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {ans.status !== 'approved' && (
                          <button
                            onClick={() => onApproveAnswer(ans)}
                            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Setujui Tampil</span>
                          </button>
                        )}

                        {ans.star ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2.5 py-1.5 rounded-lg bg-[#FFF7EC] border border-[#F28C28] text-xs font-bold text-[#F28C28] flex items-center gap-1">
                              <Star className="w-3.5 h-3.5 fill-[#F28C28]" />
                              <span>Disorot: {ans.spotlightSize === 'kecil' ? 'Kecil' : 'Besar'}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => onToggleStarAnswer(ans, ans.spotlightSize === 'kecil' ? 'besar' : 'kecil')}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#1F3A5F] text-xs font-semibold cursor-pointer"
                              title="Ganti ukuran sorot di proyektor"
                            >
                              Ganti ke {ans.spotlightSize === 'kecil' ? 'Besar' : 'Kecil'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleStarAnswer(ans)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#F28C28] text-white hover:bg-[#d97719] text-xs font-bold cursor-pointer"
                            >
                              Lepas Sorot
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onToggleStarAnswer(ans, 'besar')}
                              className="px-3 py-1.5 rounded-lg bg-[#F28C28] hover:bg-[#d97719] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                              title="Sorot dalam ukuran besar di panggung proyektor"
                            >
                              <Star className="w-3.5 h-3.5 fill-white" />
                              <span>Sorot Besar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleStarAnswer(ans, 'kecil')}
                              className="px-3 py-1.5 rounded-lg bg-[#FFF7EC] hover:bg-[#F28C28]/20 text-[#1F3A5F] border border-[#F28C28]/60 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                              title="Sorot dalam ukuran kecil / ringkas"
                            >
                              <Star className="w-3.5 h-3.5 text-[#F28C28]" />
                              <span>Sorot Kecil</span>
                            </button>
                          </div>
                        )}

                        <button
                          onClick={() => startEditingAnswer(ans)}
                          className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#1F3A5F] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          title="Sunting atau Beri Catatan"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Catatan / Edit</span>
                        </button>

                        {ans.status !== 'hidden' && (
                          <button
                            onClick={() => onHideAnswer(ans)}
                            className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Sembunyikan</span>
                          </button>
                        )}

                        <button
                          onClick={() => onDeleteAnswer(ans.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Hapus Permanen"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MODERASI PERTANYAAN Q&A ANONIM */}
      {activeCategory === 'qna' && (
        <div className="space-y-3">
          {filteredQna.length === 0 ? (
            <div className="bg-white border border-[#1F3A5F]/15 rounded-2xl p-10 text-center text-[#1F3A5F]/60">
              Belum ada antrean pertanyaan Q&A.
            </div>
          ) : (
            filteredQna.map((qna) => (
              <div
                key={qna.id}
                className={`bg-white rounded-xl p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  qna.status === 'pending'
                    ? 'border-[#F28C28] bg-[#FFF7EC]/40'
                    : 'border-[#1F3A5F]/15'
                }`}
              >
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex items-center gap-2 text-xs text-[#1F3A5F]/70">
                    <span className="font-bold text-[#2A9D8F]">{qna.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{qna.topicTag}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-bold text-[#F28C28] tabular-nums">
                      {qna.upvotes} Vote
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold uppercase">{qna.status}</span>
                  </div>
                  <p className="text-lg font-bold text-[#1F3A5F]">{qna.text}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {qna.status !== 'approved' && (
                    <button
                      onClick={() => onApproveQna(qna)}
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Setujui Tampil</span>
                    </button>
                  )}
                  <button
                    onClick={() => onToggleStarQna(qna)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      qna.star
                        ? 'bg-[#F28C28] text-white'
                        : 'bg-[#FFF7EC] text-[#1F3A5F] border border-[#F28C28]/40'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                    <span>{qna.star ? 'Disorot' : 'Sorot'}</span>
                  </button>
                  {qna.status !== 'hidden' && (
                    <button
                      onClick={() => onHideQna(qna)}
                      className="px-3 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Sembunyikan
                    </button>
                  )}
                  <button
                    onClick={() => onDeleteQna(qna.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: INTEGRASI SLIDO / MENTIMETER EMBED */}
      {activeCategory === 'embed' && (
        <div className="bg-white border border-[#1F3A5F]/15 rounded-2xl p-6 sm:p-8 max-w-3xl space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1F3A5F]">
              Jembatan Embed Slido / Mentimeter Eksternal
            </h2>
            <p className="text-sm text-[#1F3A5F]/75 mt-1">
              Selain mesin Polling & Q&A bawaan di aplikasi ini, Anda juga bisa menempelkan tautan sesi Slido (`https://app.sli.do/event/...`) atau Mentimeter (`https://www.mentimeter.com/app/...`) agar tampil menyatu di layar Proyektor.
            </p>
          </div>

          <form onSubmit={handleSaveEmbed} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#1F3A5F] mb-2">
                Pilih Platform
              </label>
              <div className="flex gap-2">
                {(['slido', 'mentimeter', 'custom'] as const).map((plat) => (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => setEmbedPlatform(plat)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold uppercase cursor-pointer ${
                      embedPlatform === plat
                        ? 'bg-[#1F3A5F] text-white'
                        : 'bg-[#FFF7EC] text-[#1F3A5F] border border-[#1F3A5F]/20'
                    }`}
                  >
                    {plat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-[#1F3A5F] mb-1.5">
                URL Embed Sesi (Kosongkan jika hanya memakai fitur bawaan)
              </label>
              <input
                type="url"
                value={embedUrlInput}
                onChange={(e) => setEmbedUrlInput(e.target.value)}
                placeholder="https://app.sli.do/event/..."
                className="w-full rounded-xl border border-[#1F3A5F]/25 px-4 py-3 text-sm"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-3 rounded-xl bg-[#F28C28] hover:bg-[#d97719] text-white font-bold text-sm cursor-pointer"
            >
              Simpan Konfigurasi Embed
            </button>

            {embedSaved && (
              <p className="text-xs font-bold text-emerald-700">
                Konfigurasi berhasil disimpan! Tombol Embed akan muncul di bilah atas Tampilan Presenter.
              </p>
            )}
          </form>
        </div>
      )}
      {/* TAB 4: PEMISAHAN ACARA KLIEN & ARSIP + TIM CO-HOST / MODERATOR */}
      {activeCategory === 'events_team' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT: Pemisahan Sesi & Arsip Acara Klien */}
          <div className="xl:col-span-7 space-y-5">
            <div className="bg-white border border-[#1F3A5F]/15 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#F28C28]">
                    <Archive className="w-4 h-4" />
                    <span>Isolasi Ruang Acara & Arsip Klien</span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#1F3A5F] mt-0.5">
                    Ruang Sesi Aktif: {sessionState.eventClientName || sessionState.sessionName}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Kode Sesi: <span className="font-mono font-bold text-[#1F3A5F]">{activeEventCode}</span> &bull; Data jawaban, polling & Q&A antar-instansi dipisahkan otomatis.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDownloadEventReportPdf()}
                  className="px-3.5 py-2 rounded-xl bg-[#F28C28] hover:bg-[#d97719] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Ekspor LPJ Sesi Ini (PDF)</span>
                </button>
              </div>

              <form onSubmit={handleCreateEventSubmit} className="space-y-3 bg-[#FFF7EC]/70 border border-[#F28C28]/25 rounded-xl p-4">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#1F3A5F]">
                  <FolderPlus className="w-4 h-4 text-[#F28C28]" />
                  <span>Buka Ruang Acara Klien Baru (Arsipkan Acara Sebelumnya)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Nama Instansi / Komunitas / Perusahaan *
                    </label>
                    <input
                      type="text"
                      value={newClientName}
                      onChange={(e) => setNewClientName(e.target.value)}
                      placeholder="Contoh: Dinas Koperasi Jabar / PT Maju Jaya"
                      maxLength={100}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Nama Acara / Batch Pelatihan *
                    </label>
                    <input
                      type="text"
                      value={newEventName}
                      onChange={(e) => setNewEventName(e.target.value)}
                      placeholder="Contoh: Workshop Value Proposition Batch 2"
                      maxLength={120}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Tanggal Pelaksanaan
                    </label>
                    <input
                      type="date"
                      value={newEventDate}
                      onChange={(e) => setNewEventDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Kota / Lokasi (Opsional)
                    </label>
                    <input
                      type="text"
                      value={newEventLocation}
                      onChange={(e) => setNewEventLocation(e.target.value)}
                      placeholder="Contoh: Aula Gedung Sate / Zoom"
                      maxLength={120}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={resetStageOnCreate}
                    onChange={(e) => setResetStageOnCreate(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Mulai dari Slide #1 & Pertanyaan #1 saat membuka ruang baru</span>
                </label>

                {eventStatusMsg && (
                  <p className="text-xs font-semibold text-[#1F3A5F] bg-white border border-slate-200 rounded-lg px-3 py-2">
                    {eventStatusMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={eventBusy}
                  className="px-4 py-2.5 rounded-xl bg-[#1F3A5F] hover:bg-[#162944] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-[#F28C28]" />
                  <span>{eventBusy ? 'Membuka Ruang...' : 'Buat & Aktifkan Ruang Acara Baru'}</span>
                </button>
              </form>

              <div className="space-y-2.5 pt-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Daftar Ruang & Arsip Acara Klien ({eventArchives.length})
                </div>
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {eventArchives.map((arch) => {
                    const isCurrent = arch.eventCode === activeEventCode;
                    const stats = getEventArchiveStats(arch.eventCode);
                    return (
                      <div
                        key={arch.eventCode}
                        className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isCurrent
                            ? 'bg-emerald-50/70 border-emerald-300'
                            : 'bg-slate-50/70 border-slate-200'
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-extrabold text-[#1F3A5F]">
                              {arch.clientName}
                            </span>
                            {isCurrent && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                                Aktif Sekarang
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-semibold text-slate-800 truncate">
                            {arch.eventName}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {arch.eventDate}
                            {arch.eventLocation ? ` • ${arch.eventLocation}` : ''} &bull;{' '}
                            {stats.answersCount} Jawaban, {stats.qnaCount} Q&A, {stats.pollsCount} Polling
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => onSwitchEventSession(arch)}
                              className="px-3 py-1.5 rounded-lg bg-[#1F3A5F] hover:bg-[#162944] text-white text-[11px] font-bold cursor-pointer"
                            >
                              Buka Ruang
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDownloadEventReportPdf(arch)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F28C28] hover:bg-[#d97719] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            title="Unduh Laporan LPJ PDF khusus acara ini"
                          >
                            <FileText className="w-3 h-3" />
                            <span>LPJ PDF</span>
                          </button>
                          {onDownloadCsvForArchive && (
                            <button
                              type="button"
                              onClick={() => onDownloadCsvForArchive(arch)}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer"
                            >
                              CSV
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Akses Co-Host & Moderator Tambahan */}
          <div className="xl:col-span-5 space-y-5">
            <div className="bg-white border border-[#1F3A5F]/15 rounded-2xl p-5 sm:p-6 space-y-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#2A9D8F]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Akses Tim Co-Host & Moderator</span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#1F3A5F] mt-0.5">
                  Kelola Panitia & Asisten Mentor
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Undang email Google rekan tim atau panitia instansi agar bisa masuk ke Panel Moderasi & Remote tanpa harus meminjam akun utama atau PIN rahasia.
                </p>
              </div>

              {!isPrimaryOwner ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3 text-xs text-amber-950">
                  <div className="font-bold">
                    {mentorEmail
                      ? `Akun saat ini: ${mentorEmail} (${
                          cohostTier === 'cohost_mentor'
                            ? 'Co-Host Mentor'
                            : cohostTier === 'moderator'
                            ? 'Moderator'
                            : 'Belum Login Owner'
                        })`
                      : 'Login dengan Akun Pemilik Utama untuk mengatur daftar Co-Host'}
                  </div>
                  <p className="leading-relaxed">
                    Demi keamanan akses database klien, penambahan dan pencabutan email Co-Host hanya dapat dilakukan oleh akun Pemilik Utama (<strong>feedkreatif@gmail.com</strong>).
                  </p>
                  <button
                    type="button"
                    onClick={onLoginOwnerGoogle}
                    className="px-3.5 py-2 rounded-xl bg-[#1F3A5F] hover:bg-[#162944] text-white text-xs font-bold cursor-pointer"
                  >
                    Verifikasi Akun Google Owner
                  </button>
                </div>
              ) : (
                <>
                  <form onSubmit={handleInviteCohostSubmit} className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#1F3A5F]">
                      <UserPlus className="w-4 h-4 text-[#2A9D8F]" />
                      <span>Tambah Email Google Tim / Panitia</span>
                    </div>
                    <div className="space-y-2.5">
                      <input
                        type="email"
                        value={cohostEmailInput}
                        onChange={(e) => setCohostEmailInput(e.target.value)}
                        placeholder="Email Google (contoh: panitia.acara@gmail.com)"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl"
                      />
                      <input
                        type="text"
                        value={cohostNameInput}
                        onChange={(e) => setCohostNameInput(e.target.value)}
                        placeholder="Nama Lengkap / Jabatan (contoh: Rani - EO Instansi)"
                        maxLength={80}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl"
                      />
                      <select
                        value={cohostRoleInput}
                        onChange={(e) => setCohostRoleInput(e.target.value as CohostRole)}
                        className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-xl text-[#1F3A5F]"
                      >
                        <option value="moderator">
                          Moderator Panggung & Q&A (Tanpa akses database WhatsApp & Bedah AI)
                        </option>
                        <option value="cohost_mentor">
                          Co-Host Mentor Penuh (Termasuk CRM Database & Bedah Tugas AI)
                        </option>
                      </select>
                    </div>

                    {cohostErr && (
                      <div className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                        {cohostErr}
                      </div>
                    )}
                    {cohostMsg && (
                      <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                        {cohostMsg}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={cohostBusy}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#2A9D8F] hover:bg-[#218276] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{cohostBusy ? 'Menyimpan...' : 'Berikan Akses Tim'}</span>
                    </button>
                  </form>

                  <div className="space-y-2">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Tim Terdaftar ({cohostMembers.length})
                    </div>
                    {cohostMembers.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                        Belum ada Co-Host tambahan. Saat ini hanya akun Pemilik Utama yang aktif.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {cohostMembers.map((member) => (
                          <div
                            key={member.id}
                            className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 ${
                              member.active
                                ? 'bg-white border-slate-200'
                                : 'bg-slate-100/80 border-slate-200 opacity-75'
                            }`}
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-extrabold text-[#1F3A5F] truncate">
                                  {member.displayName}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                    member.role === 'cohost_mentor'
                                      ? 'bg-purple-100 text-purple-800'
                                      : 'bg-teal-100 text-teal-800'
                                  }`}
                                >
                                  {member.role === 'cohost_mentor' ? 'Co-Host Mentor' : 'Moderator'}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-600 truncate">
                                {member.email}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onToggleCohostActive(member, !member.active)}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                                  member.active
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                }`}
                                title={member.active ? 'Nonaktifkan sementara' : 'Aktifkan kembali'}
                              >
                                <Power className="w-3 h-3" />
                                <span>{member.active ? 'Aktif' : 'Nonaktif'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemoveCohost(member.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Hapus akses tim"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
