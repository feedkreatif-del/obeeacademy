import { doc, Firestore, onSnapshot, setDoc } from 'firebase/firestore';
import { sanitizeForFirestore } from '../firebase';
import { FlipchartBoardDoc } from '../types';

const CAMPAIGN_PLAYBOOK_DOC_ID = 'campaign_playbook_v1';
const LOCAL_CAMPAIGN_PLAYBOOK_KEY = 'obee_campaign_playbook_v1';
const MAX_JSON_BYTES = 350_000;

export const MARKETEAM_GOAL_MAX_CHARS = 1000;
export const MARKETEAM_STUDIO_URL = 'https://obeemarketeamai.vercel.app/';

export type PlaybookCampaignStatus = 'ready' | 'active' | 'done';
export type PlaybookAdObjective = 'Traffic' | 'Leads' | 'Sales';

export interface PlaybookCampaignItem {
  id: string;
  orderNumber: number;
  title: string;
  waveTag: string;
  status: PlaybookCampaignStatus;
  adObjective: PlaybookAdObjective;
  language: string;
  goalPrompt: string;
  scheduleAndOutputs: string;
  supervisionNotes: string;
  isCustom?: boolean;
  updatedAt: number;
}

export interface CampaignPlaybookState {
  campaigns: PlaybookCampaignItem[];
  updatedAt: number;
}

export const MARKETEAM_SUPERVISION_CHECKLIST: { title: string; detail: string }[] = [
  {
    title: 'Batas Prompt Campaign Studio (Maks. 1.000 Karakter)',
    detail:
      'Kolom Tujuan Kampanye di Marketeam memotong teks di atas 1.000 karakter. Pastikan prompt Goal ringkas dan padat.',
  },
  {
    title: 'Identitas Tunggal obeeAcademy (Tanpa Jejak Rebrand)',
    detail:
      'Pastikan naskah langsung tampil sebagai obeeAcademy — tidak menyebut nama lama @feedkreatif atau narasi ganti nama.',
  },
  {
    title: 'Bebas Istilah Internal & Klaim Fiktif',
    detail:
      'Buang jargon internal seperti "Mesin Profit", "High-Ticket", atau "Upsell", serta pastikan tidak mengarang angka survei fiktif.',
  },
  {
    title: 'Komposisi Konten Seimbang (Anti-Boring / Anti Hard-Sell)',
    detail:
      'Selingi batch jualan/leads dengan gelombang 0% hard-selling berisi Kuis Interaktif, News/Tren, Social Proof 120+ Brand, & Brand Story.',
  },
  {
    title: 'Standar Visual Brand Brain & Ads Draft Gate',
    detail:
      'Gunakan warna #FFF7EC / #1F3A5F / #F28C28 untuk grafis. Tahan tab Ads & SEO di status Draft sampai grid IG 9–12 konten tertata rapi.',
  },
];

export const DEFAULT_PLAYBOOK_CAMPAIGNS: PlaybookCampaignItem[] = [
  {
    id: 'cmp_01_launch',
    orderNumber: 1,
    title: 'Campaign #1 — obeeAcademy Launch: Belajar Praktik, Pulang Bawa Karya',
    waveTag: 'Fondasi & Pin Utama + Queue #1–#9 (14–28 Des 2026)',
    status: 'done',
    adObjective: 'Leads',
    language: 'Bahasa Indonesia',
    goalPrompt:
      'Peluncuran obeeAcademy sebagai akademi praktik visual, branding & jualan UMKM (Practice Over Theory, bukan seminar satu arah) berbasis kelas interaktif QR di HP (obeeacademy.vercel.app) untuk peserta umum (B2C) dan In-House Workshop Instansi/Dinas/CSR/Kampus (B2B). Tampil langsung sebagai obeeAcademy tanpa menyebut rebrand masa lalu. Arahkan CTA ke Comment-to-DM kata kunci KELAS dan WORKSHOP serta halaman Bursa Kelas.',
    scheduleAndOutputs:
      '3 Pin Utama IG (#1 Manifesto Pin Kiri, #2 Before–After Foto HP "MODUL" Pin Tengah, #3 Demo Live QR "WORKSHOP" Pin Kanan) + Konten #4–#9 (Bio "BIO", Skrip Diskon "SKRIP", 3 Titik Bocor "HPP", Setup Foto "FOTO", Bedah Kemasan "KEMASAN", Voting Batch "KELAS") + LinkedIn B2B. Jadwal: 14–28 Des 2026 (selang-seling genap). Tab Ads & SEO ditahan di Draft.',
    supervisionNotes:
      'Supervisi Lulus: 9 konten IG + LinkedIn masuk produksi. Pastikan setiap postingan memakai keyword DM tepat (KELAS / WORKSHOP / MODUL / BIO / SKRIP / HPP / FOTO / KEMASAN) & visual #FFF7EC / #1F3A5F / #F28C28.',
    isCustom: false,
    updatedAt: 1765584000000,
  },
  {
    id: 'cmp_02_organic_q4',
    orderNumber: 2,
    title: 'Campaign #2 — Gelombang Organik Q4: Kuis Visual, Tren 2027 & Cerita Praktisi',
    waveTag: 'Penyeimbang Non-Hard-Selling (17–30 Des 2026)',
    status: 'done',
    adObjective: 'Traffic',
    language: 'Bahasa Indonesia',
    goalPrompt:
      'Batch lanjutan NON-HARD-SELLING untuk obeeAcademy sebagai penyeimbang antrean #1-#9, fokus khusus mengisi 3 kategori yang belum ada: 1) INTERAKTIF (kuis komentar "Tebak Foto Produk A vs B mana yang lebih layak harga jual tinggi & kenapa?" + ajakan drop nama usaha untuk dibedah ringan), 2) NEWS & TREN UMKM 2026-2027 (pergeseran perilaku pembeli yang makin kritis baca label kemasan & kejenuhan perang diskon tipis — tanpa mengarang angka survei fiktif), dan 3) CERITA PRAKTISI / SOCIAL PROOF NYATA (pelajaran lapangan mendampingi 120+ brand Obeecreatives). ATURAN KETAT: 0% promosi daftar kelas, 0% keyword DM "KELAS", tutup murni dengan ajakan diskusi komentar, Save, atau Share.',
    scheduleAndOutputs:
      'Diselipkan ke tanggal kosong antrean: 17 Des (Kuis Foto A vs B), 19 Des (News & Tren Label Kemasan 2027 — studi kasus Albariqi), 21 Des (Reels Cerita Praktisi 120+ Brand Obeecreatives), 25 Des (Drop Nama Usahamu & Masalah Terbesarmu), 30 Des (Tren Capek Perang Diskon — studi kasus Garvinoes) + TikTok versi Reels. Item kembaran & Ads tetap di Draft.',
    supervisionNotes:
      'Supervisi Lulus (Revisi Final): 0% CTA promosi kelas, tanpa statistik fiktif, dan tetap menjaga contoh nyata Albariqi serta Garvinoes.',
    isCustom: false,
    updatedAt: 1765584001000,
  },
  {
    id: 'cmp_03_jan_2027',
    orderNumber: 3,
    title: 'Campaign #3 — Konversi Batch Perdana & In-House Workshop 2027',
    waveTag: 'Gelombang Konversi & Bukti Komentar Nyata (Siap Awal Jan 2027)',
    status: 'ready',
    adObjective: 'Sales',
    language: 'Bahasa Indonesia',
    goalPrompt:
      'Gelombang konversi Batch Kelas Pertama & In-House Workshop 2027 obeeAcademy setelah audiens menikmati konten organik Desember. Fokus mengangkat studi kasus nyata dari kolom komentar peserta/follower ("Drop Nama Usahamu") serta hasil nyata metode Practice Over Theory via QR obeeacademy.vercel.app. Tampilkan ajakan jelas ke: 1) Voting & pendaftaran Bursa Kelas Publik (?view=unlock) dengan keyword DM "KELAS", dan 2) Penawaran In-House Workshop Instansi/CSR/Kampus 2027 (?view=profile) dengan keyword DM "WORKSHOP". ATURAN KETAT: tampil langsung sebagai obeeAcademy (tanpa narasi rebrand), tanpa istilah internal ("Mesin Profit", "High-Ticket", "Upsell"), gunakan nada mentor hangat berbasis bukti nyata.',
    scheduleAndOutputs:
      'Target tayang awal Januari 2027 (setelah konten Desember #1–#9 & Gelombang Organik selesai tayang). Ideal dipadukan dengan aktivasi 1–2 iklan pemenang dari tab Ads jika grid IG sudah berisi 9–14 unggahan rapi.',
    supervisionNotes:
      'Syarat Eksekusi: Tunggu minimal 3–5 komentar nyata dari konten "Drop Nama Usahamu" (25 Des) agar Campaign #3 bisa memakai studi kasus asli follower — hindari studi kasus karangan.',
    isCustom: false,
    updatedAt: 1765584002000,
  },
];

export const DEFAULT_CAMPAIGN_PLAYBOOK_STATE: CampaignPlaybookState = {
  campaigns: DEFAULT_PLAYBOOK_CAMPAIGNS,
  updatedAt: 1765584002000,
};

function sanitizeStatus(raw: unknown): PlaybookCampaignStatus {
  if (raw === 'active' || raw === 'done') return raw;
  return 'ready';
}

function sanitizeObjective(raw: unknown): PlaybookAdObjective {
  if (raw === 'Traffic' || raw === 'Sales') return raw;
  return 'Leads';
}

function normalizeCampaignItem(raw: unknown, fallbackOrder: number): PlaybookCampaignItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<PlaybookCampaignItem>;
  const id = String(obj.id || `cmp_custom_${fallbackOrder}`)
    .replace(/[^a-zA-Z0-9_\-]/g, '_')
    .slice(0, 64);
  if (!id) return null;

  return {
    id,
    orderNumber:
      typeof obj.orderNumber === 'number' && obj.orderNumber > 0
        ? Math.trunc(obj.orderNumber)
        : fallbackOrder,
    title: String(obj.title || `Campaign #${fallbackOrder}`).slice(0, 140),
    waveTag: String(obj.waveTag || 'Gelombang Konten obeeAcademy').slice(0, 140),
    status: sanitizeStatus(obj.status),
    adObjective: sanitizeObjective(obj.adObjective),
    language: String(obj.language || 'Bahasa Indonesia').slice(0, 40),
    goalPrompt: String(obj.goalPrompt || '').slice(0, MARKETEAM_GOAL_MAX_CHARS),
    scheduleAndOutputs: String(obj.scheduleAndOutputs || '').slice(0, 1200),
    supervisionNotes: String(obj.supervisionNotes || '').slice(0, 800),
    isCustom: Boolean(obj.isCustom),
    updatedAt: typeof obj.updatedAt === 'number' ? Math.trunc(obj.updatedAt) : Date.now(),
  };
}

/**
 * Merges persisted user edits (status, notes, custom campaigns) with shipped default campaigns
 * so newly added default campaigns in future app versions appear automatically without overwriting user changes.
 */
export function mergeCampaignPlaybook(raw: unknown): CampaignPlaybookState {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_CAMPAIGN_PLAYBOOK_STATE;
  }

  const obj = raw as Partial<CampaignPlaybookState>;
  const storedList = Array.isArray(obj.campaigns) ? obj.campaigns : [];
  const normalizedStored: PlaybookCampaignItem[] = [];
  const seenIds = new Set<string>();

  storedList.forEach((item, idx) => {
    const clean = normalizeCampaignItem(item, idx + 1);
    if (clean && !seenIds.has(clean.id)) {
      seenIds.add(clean.id);
      normalizedStored.push(clean);
    }
  });

  // Append any newly shipped default campaigns that aren't in stored list yet
  for (const def of DEFAULT_PLAYBOOK_CAMPAIGNS) {
    if (!seenIds.has(def.id)) {
      seenIds.add(def.id);
      normalizedStored.push({ ...def });
    }
  }

  const sorted = normalizedStored
    .sort((a, b) => a.orderNumber - b.orderNumber)
    .map((item, idx) => ({
      ...item,
      orderNumber: idx + 1,
    }));

  return {
    campaigns: sorted.length > 0 ? sorted : DEFAULT_PLAYBOOK_CAMPAIGNS,
    updatedAt: typeof obj.updatedAt === 'number' ? Math.trunc(obj.updatedAt) : Date.now(),
  };
}

export function loadCampaignPlaybookLocal(): CampaignPlaybookState {
  try {
    const raw = window.localStorage.getItem(LOCAL_CAMPAIGN_PLAYBOOK_KEY);
    if (!raw) return DEFAULT_CAMPAIGN_PLAYBOOK_STATE;
    return mergeCampaignPlaybook(JSON.parse(raw));
  } catch {
    return DEFAULT_CAMPAIGN_PLAYBOOK_STATE;
  }
}

export async function saveCampaignPlaybook(
  db: Firestore,
  state: CampaignPlaybookState
): Promise<CampaignPlaybookState> {
  const merged = mergeCampaignPlaybook({
    ...state,
    updatedAt: Math.trunc(Date.now()),
  });

  try {
    window.localStorage.setItem(LOCAL_CAMPAIGN_PLAYBOOK_KEY, JSON.stringify(merged));
  } catch {
    // ignore localStorage quota errors
  }

  let pagesJson = JSON.stringify(merged);
  if (pagesJson.length > MAX_JSON_BYTES) {
    // Trim non-essential custom archive length safely if extraordinarily huge
    const compacted: CampaignPlaybookState = {
      ...merged,
      campaigns: merged.campaigns.slice(0, 40),
    };
    pagesJson = JSON.stringify(compacted).slice(0, MAX_JSON_BYTES);
  }

  const payload: FlipchartBoardDoc = sanitizeForFirestore({
    isOpen: false,
    syncToProjector: false,
    activePageIndex: 0,
    pagesJson,
    sourceDeviceId: 'campaign_playbook_mgr',
    updatedAt: Math.trunc(Date.now()),
  });

  try {
    await setDoc(doc(db, 'flipchart', CAMPAIGN_PLAYBOOK_DOC_ID), payload);
  } catch (err) {
    console.warn('Gagal menyinkronkan Playbook Campaign ke Firestore:', err);
  }

  return merged;
}

export function subscribeCampaignPlaybook(
  db: Firestore,
  onUpdate: (state: CampaignPlaybookState) => void
): () => void {
  onUpdate(loadCampaignPlaybookLocal());
  const ref = doc(db, 'flipchart', CAMPAIGN_PLAYBOOK_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as { pagesJson?: unknown };
      if (typeof data?.pagesJson !== 'string') return;
      try {
        const parsed = mergeCampaignPlaybook(JSON.parse(data.pagesJson));
        try {
          window.localStorage.setItem(LOCAL_CAMPAIGN_PLAYBOOK_KEY, JSON.stringify(parsed));
        } catch {
          // ignore
        }
        onUpdate(parsed);
      } catch {
        // ignore invalid JSON
      }
    },
    (err) => {
      console.warn('Listener campaign_playbook_v1 fallback ke lokal:', err);
    }
  );
}
