import { doc, Firestore, onSnapshot, setDoc } from 'firebase/firestore';
import { sanitizeForFirestore } from '../firebase';
import {
  CompanyProfileConfig,
  FlipchartBoardDoc,
  ProposalSegmentId,
  SavedMaterial,
  ServicePackageProposalItem,
} from '../types';

const COMPANY_PROFILE_DOC_ID = 'company_profile_v1';
const LOCAL_COMPANY_PROFILE_KEY = 'obee_company_profile_v1';
const MAX_JSON_BYTES = 350_000;

export const DEFAULT_INVESTMENT_LABEL = 'Investasi Disesuaikan Kebutuhan (By Request)';

export interface SegmentPresetCopy {
  id: ProposalSegmentId;
  label: string;
  shortLabel: string;
  recipientPlaceholder: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  openingParagraph: string;
  keyPriorities: string[];
  recommendedOutcome: string;
}

export const PROPOSAL_SEGMENT_PRESETS: Record<ProposalSegmentId, SegmentPresetCopy> = {
  umum: {
    id: 'umum',
    label: 'Umum / Multi-Mitra',
    shortLabel: 'Umum',
    recipientPlaceholder: 'Mitra Penyelenggara / Pimpinan Organisasi',
    heroEyebrow: 'Program Pengembangan Kapasitas Praktis & Terukur',
    heroHeadline: 'Pelatihan Bisnis, Branding & Eksekusi Digital Berbasis Praktik Langsung',
    heroSubheadline:
      'obeeAcademy memadukan kurikulum aplikatif dari praktisi kreatif bersama ekosistem kelas interaktif real-time agar setiap peserta pulang membawa karya, bukan sekadar catatan.',
    openingParagraph:
      'obeeAcademy (bagian dari ekosistem kreatif Obeecreatives) hadir membantu instansi, lembaga pendidikan, komunitas, dan perusahaan menyelenggarakan pelatihan yang hidup, partisipatif, dan langsung menghasilkan output kerja nyata bagi peserta.',
    keyPriorities: [
      'Materi teruji di lapangan (Value Proposition, Branding, Visual Kemasan, Konten, Penjualan, & Keuangan Praktis)',
      'Partisipasi aktif 100% peserta melalui QR Code di ponsel tanpa mengunduh aplikasi tambahan',
      'Evaluasi lembar kerja terstruktur dengan Bedah Tugas AI & Laporan LPJ PDF siap arsip setelah acara',
    ],
    recommendedOutcome: 'Peserta menguasai kerangka kerja dan langsung memvalidasi draf bisnis atau karyanya saat di kelas.',
  },
  instansi: {
    id: 'instansi',
    label: 'Instansi Pemerintah, Dinas & BUMN',
    shortLabel: 'Instansi & Dinas',
    recipientPlaceholder: 'Kepala Dinas Koperasi & UMKM / Pimpinan Bagian Pembinaan',
    heroEyebrow: 'Solusi Pembinaan UMKM & Pemberdayaan Ekonomi Terukur',
    heroHeadline: 'Pelatihan Binaan Instansi dengan Hasil Karya & Laporan LPJ Instan',
    heroSubheadline:
      'Dirancang untuk dinas, kementerian, balai pelatihan, dan BUMN yang membutuhkan pelatihan berdampak nyata sekaligus dokumentasi pertanggungjawaban yang rapi dan transparan.',
    openingParagraph:
      'Penyelenggaraan pembinaan UMKM dan penguatan SDM di lingkungan instansi menuntut dua hal sekaligus: peserta binaan benar-benar memahami materi praktik, dan panitia memiliki laporan rekapitulasi yang akurat. obeeAcademy menyediakan sistem kelas terisolasi per acara sehingga seluruh data aktivitas peserta langsung terarsip rapi menjadi Laporan Pertanggungjawaban (LPJ) PDF.',
    keyPriorities: [
      'Ruang acara terpisah (isolated batch) khusus untuk setiap kegiatan dinas atau instansi klien',
      'Mode Pratinjau Materi Panitia (Read-Only) serta peran Moderator Tim untuk mengawal jalannya sesi',
      'Ekspor 1-klik Laporan LPJ Pasca-Pelatihan (PDF) berisi KPI partisipasi, hasil polling, Q&A, hingga Rapor Bedah Tugas peserta',
    ],
    recommendedOutcome: 'Panitia menghemat waktu penyusunan laporan akhir dan memperoleh potret peta masalah pelaku usaha binaan secara objektif.',
  },
  sekolah: {
    id: 'sekolah',
    label: 'Sekolah, SMK & Perguruan Tinggi',
    shortLabel: 'Sekolah & Kampus',
    recipientPlaceholder: 'Kepala Sekolah / Dekan / Kepala Inkubator Bisnis Kampus',
    heroEyebrow: 'Edukasi Kewirausahaan & Praktik Industri Kreatif',
    heroHeadline: 'Menjembatani Teori Kelas dengan Dunia Usaha & Keterampilan Digital',
    heroSubheadline:
      'Membekali siswa SMK, mahasiswa, dan tenant inkubator bisnis dengan modul terstruktur, lembar kerja terpandu, serta rapor umpan balik objektif per individu atau kelompok.',
    openingParagraph:
      'Siswa dan mahasiswa era sekarang membutuhkan metode belajar yang partisipatif dan langsung menguji ide produk mereka. obeeAcademy mengubah kelas seminar menjadi laboratorium praktik singkat: peserta menjawab studi kasus via ponsel, berdiskusi lewat Q&A terkurasi, dan mendapatkan asesmen terstruktur atas proyek bisnis atau desain mereka.',
    keyPriorities: [
      'Alur pembelajaran step-by-step yang menjaga fokus generasi muda lewat polling visual dan word cloud',
      'Lembar kerja digital & lampiran karya yang dapat dinilai dengan rubrik kurikulum secara konsisten',
      'Handout materi PDF serta file presentasi PPTX untuk bahan pendalaman guru, dosen, atau pendamping inkubator',
    ],
    recommendedOutcome: 'Peserta didik menghasilkan konsep produk, identitas merek, dan rencana promosi siap uji pasar.',
  },
  komunitas: {
    id: 'komunitas',
    label: 'Komunitas Bisnis, Asosiasi & Ekosistem UMKM',
    shortLabel: 'Komunitas',
    recipientPlaceholder: 'Ketua / Pengurus Komunitas & Asosiasi Usaha',
    heroEyebrow: 'Kolaborasi Kelas Praktis Bersama Anggota Komunitas',
    heroHeadline: 'Kelas Komunitas yang Hangat, Saling Menginspirasi & Tanpa Ribet Teknis',
    heroSubheadline:
      'Anggota cukup memindai QR Code untuk ikut polling tantangan usaha, memamerkan profil produk di layar utama, dan mendapat pembedahan langsung oleh mentor.',
    openingParagraph:
      'Kekuatan komunitas terletak pada interaksi dan saling belajar antaranggota. Sistem PartnerUp Live dari obeeAcademy membuat sesi kumpul komunitas tidak hanya berlangsung satu arah—jawaban anggota terbaik dapat disorot di layar panggung sebagai studi kasus langsung, sementara fitur Bursa Kelas membantu pengurus memetakan topik paling dibutuhkan sebelum kelas dibuka.',
    keyPriorities: [
      'Fitur Pemetaan Topik & Bursa Kelas untuk mengukur minat dan jadwal anggota sebelum hari pelaksanaan',
      'Layar Sorotan (Spotlight) yang menampilkan nama usaha & solusi anggota langsung di proyektor',
      'Skema Co-Host Mentor agar pengurus atau mentor internal komunitas dapat mendampingi proses review',
    ],
    recommendedOutcome: 'Anggota pulang membawa perbaikan nyata pada penawaran produk, kemasan, konten promosi, maupun pencatatan kas.',
  },
  korporasi: {
    id: 'korporasi',
    label: 'Korporasi, Perusahaan & Program CSR',
    shortLabel: 'Korporasi & CSR',
    recipientPlaceholder: 'Human Capital / HRD / Corporate Social Responsibility (CSR)',
    heroEyebrow: 'In-House Training & Pemberdayaan Mitra Binaan Korporat',
    heroHeadline: 'Pelatihan Tim Komersial & Program CSR Berbasis Output Bisnis Terukur',
    heroSubheadline:
      'Cocok untuk peningkatan kapasitas divisi marketing/sales internal maupun program CSR pendampingan UMKM binaan perusahaan dengan standar visual dan laporan eksekutif.',
    openingParagraph:
      'Perusahaan membutuhkan mitra pelatihan yang memahami realitas pasar sekaligus profesional dalam eksekusi tata kelola acara. obeeAcademy mendukung penyesuaian materi serta palet tema visual agar selaras dengan identitas korporasi, disertai mekanisme evaluasi terukur untuk kebutuhan pelaporan manajemen maupun divisi CSR.',
    keyPriorities: [
      'Materi dapat dikustomisasi sesuai studi kasus industri, produk internal, atau profil UMKM mitra binaan',
      'Penyesuaian identitas warna tema presentasi (White-Label Brand Theme) mengikuti warna perusahaan',
      'Executive Recap PDF & rekapitulasi data terstruktur sebagai dokumentasi dampak program HRD / CSR',
    ],
    recommendedOutcome: 'Tim atau mitra binaan mampu menyelaraskan komunikasi nilai produk, eksekusi konten pemasaran, dan konversi penjualan.',
  },
};

export interface TeachingPillar {
  number: string;
  title: string;
  subtitle: string;
  points: string[];
}

export const TEACHING_PILLARS: TeachingPillar[] = [
  {
    number: '01',
    title: 'Kurasi Kebutuhan & Penyesuaian Modul',
    subtitle: 'Pra-Acara & Pemetaan Audiens',
    points: [
      'Memetakan latar belakang peserta, tingkat kesiapan usaha/tim, serta sasaran utama penyelenggara.',
      'Menyusun kombinasi modul dari 12+ kurikulum obeeAcademy atau menyesuaikan studi kasus industri klien.',
      'Panitia menerima akses Pratinjau Materi (Read-Only) serta file handout untuk persiapan koordinasi.',
    ],
  },
  {
    number: '02',
    title: 'Panggung Interaktif Dual-Screen & QR HP',
    subtitle: 'Eksekusi Kelas Hidup Tanpa Instalasi',
    points: [
      'Peserta cukup memindai QR Code lewat kamera HP—tanpa perlu mengunduh aplikasi atau membuat akun.',
      'Slide materi terhubung real-time dengan Lembar Kerja Digital, Polling & Word Cloud, serta Q&A Terkurasi.',
      'Tersedia Papan Flipchart Digital dan Kontrol Remote Panggung untuk bedah kasus spontan di depan kelas.',
    ],
  },
  {
    number: '03',
    title: 'Praktik Langsung & Bedah Tugas Berbasis AI',
    subtitle: 'Umpan Balik Karya Terstruktur',
    points: [
      'Peserta mengerjakan lembar kerja terpandu langkah demi langkah sesuai topik (Value Proposition, Desain, Keuangan, hingga Penjualan).',
      'Hasil foto karya atau PDF lembar kerja dapat dibedah menggunakan Rubrik Resmi obeeAcademy menjadi Rapor Coaching individual.',
      'Draf evaluasi siap dibagikan untuk percepatan perbaikan karya pasca-pelatihan.',
    ],
  },
  {
    number: '04',
    title: 'Ruang Acara Terpisah & LPJ Eksekutif 1-Klik',
    subtitle: 'Evaluasi & Dokumentasi Penyelenggara',
    points: [
      'Data setiap instansi/klien disimpan terpisah per kode acara sehingga aman dan tidak bercampur antarpenyelenggara.',
      'Panitia maupun tim mentor dapat mengunduh Rekap Jawaban (CSV) dan Laporan LPJ Pasca-Pelatihan (PDF) secara instan.',
      'Mendukung kolaborasi tim lewat peran Moderator dan Co-Host Mentor selama acara berlangsung.',
    ],
  },
];

export interface ComparisonItem {
  aspect: string;
  conventional: string;
  obeeAcademy: string;
}

export const CONVENTIONAL_VS_OBEE_COMPARISON: ComparisonItem[] = [
  {
    aspect: 'Dinamika Kelas',
    conventional: 'Cenderung satu arah (ceramah slide); peserta cepat pasif atau hanya mencatat di kertas.',
    obeeAcademy: 'Dua arah secara real-time: setiap segmen diikuti pengisian lembar kerja, polling visual, dan sorotan jawaban di layar.',
  },
  {
    aspect: 'Akses Perangkat Peserta',
    conventional: 'Sering terkendala saat harus menginstal aplikasi tambahan atau mengisi banyak link terpisah.',
    obeeAcademy: 'Cukup 1 kali scan QR Code lewat browser HP; layar peserta otomatis berpindah mengikuti alur materi pemateri.',
  },
  {
    aspect: 'Koreksi & Bedah Tugas',
    conventional: 'Lembar kerja peserta sering menumpuk tidak sempat dikoreksi satu per satu karena keterbatasan waktu.',
    obeeAcademy: 'Bedah Tugas berbantuan rubrik terstruktur menghasilkan skor kelengkapan, temuan celah, saran perbaikan, hingga Rapor PDF.',
  },
  {
    aspect: 'Kesiapan & Kontrol Panitia',
    conventional: 'Panitia sering baru melihat materi di hari pelaksanaan atau khawatir file presentasi berubah.',
    obeeAcademy: 'Panitia mendapat tautan Read-Only Preview + Handout PDF/PPTX, serta opsi akses Moderator Tim tanpa risiko merusak materi.',
  },
  {
    aspect: 'Keamanan Data Antar-Klien',
    conventional: 'File rekap kerap bercampur atau tersebar di berbagai folder chat.',
    obeeAcademy: 'Arsip terisolasi per kode acara klien sehingga histori tiap kegiatan tersimpan rapi dan dapat dibuka kembali kapan saja.',
  },
  {
    aspect: 'Laporan Pasca-Acara (LPJ)',
    conventional: 'Penyusunan laporan rekapitulasi membutuhkan waktu berhari-hari secara manual.',
    obeeAcademy: 'Laporan LPJ Eksekutif (PDF) berisi statistik kehadiran, distribusi polling, Q&A, dan sorotan karya tersedia dalam 1 klik.',
  },
];

export interface ExecutionStageItem {
  phase: string;
  title: string;
  items: string[];
}

export const EXECUTION_STAGES: ExecutionStageItem[] = [
  {
    phase: 'Tahap 1',
    title: 'Pra-Acara & Persiapan Materi',
    items: [
      'Diskusi kebutuhan audiens, penentuan modul kurikulum, serta penyelarasan studi kasus klien.',
      'Pembuatan Ruang Acara khusus klien & pengaturan akses Moderator/Co-Host bila diperlukan.',
      'Pengiriman tautan Pratinjau Panitia (Read-Only) dan perlengkapan handout/slide.',
    ],
  },
  {
    phase: 'Tahap 2',
    title: 'Hari Pelaksanaan (Hari-H)',
    items: [
      'Sesi pembukaan & pemetaan cepat kondisi peserta melalui Live Polling di layar utama.',
      'Penyampaian materi terpadu praktik lembar kerja interaktif, bedah studi kasus spontan, dan Q&A.',
      'Moderasi aktif & penyorotan (Spotlight) praktik terbaik peserta untuk diskusi bersama.',
    ],
  },
  {
    phase: 'Tahap 3',
    title: 'Pasca-Acara & Pelaporan',
    items: [
      'Penyerahan Laporan Rekap Pasca-Pelatihan (LPJ PDF) dan rekap data CSV peserta.',
      'Opsi lanjutan Bedah Tugas (AI) & Rapor Coaching PDF untuk tugas/karya yang dikumpulkan.',
      'Rekomendasi tindak lanjut program pendampingan atau sesi lanjutan bila dibutuhkan.',
    ],
  },
];

export const CLIENT_DELIVERABLES: { title: string; detail: string }[] = [
  {
    title: 'Laporan LPJ Pasca-Pelatihan (PDF)',
    detail: 'Ringkasan metrik partisipasi, hasil polling, Q&A teratas, jawaban sorotan, serta lembar pengesahan panitia.',
  },
  {
    title: 'Rekap Data Jawaban & Aspirasi (CSV)',
    detail: 'Basis data terstruktur hasil pengisian lembar kerja seluruh peserta selama acara berlangsung.',
  },
  {
    title: 'Handout Materi & Akses Pratinjau Panitia',
    detail: 'Materi siap pelajari dalam format PDF/PPTX serta tautan pratinjau aman bagi tim penyelenggara.',
  },
  {
    title: 'Rapor Bedah Tugas & Coaching (Opsional Paket Lanjutan)',
    detail: 'Laporan evaluasi individual/kelompok atas foto kemasan, desain, atau lembar kerja bisnis peserta.',
  },
];

export const DEFAULT_PACKAGES: ServicePackageProposalItem[] = [
  {
    id: 'pkg_seminar',
    name: 'Seminar & Talkshow Interaktif',
    durationLabel: '2 – 3 Jam',
    capacityLabel: '30 – 300+ Peserta (Offline / Hybrid)',
    summary:
      'Pemaparan konsep inti yang membangun kesadaran dan cara berpikir tepat, dikombinasikan dengan live polling serta diskusi interaktif lewat ponsel.',
    highlights: [
      '1–2 topik pilihan sesuai kebutuhan audiens',
      'Live Polling, Word Cloud & Q&A terkurasi real-time',
      'Handout materi PDF & Laporan LPJ Pelatihan instan',
    ],
    pricingMode: 'by_request',
    customPriceText: '',
  },
  {
    id: 'pkg_workshop',
    name: 'Workshop Praktik & Bedah Karya (1 Hari)',
    durationLabel: '4 – 7 Jam (Full Day)',
    capacityLabel: '15 – 60 Peserta Fokus Praktik',
    summary:
      'Kelas kerja intensif di mana setiap peserta menyelesaikan lembar kerja terpandu, memvalidasi penawaran atau desainnya, dan mendapat umpan balik langsung.',
    highlights: [
      'Modul praktik + Lembar Kerja Digital langkah demi langkah',
      'Sesi Spotlight & pembedahan contoh karya peserta di panggung',
      'Rapor Bedah Tugas (sampel/pilihan) + Laporan LPJ & Rekap CSV',
    ],
    pricingMode: 'by_request',
    customPriceText: '',
  },
  {
    id: 'pkg_inhouse',
    name: 'In-House Training & Pembinaan Klien/Korporasi',
    durationLabel: '1 – 3 Hari Terstruktur',
    capacityLabel: 'Disesuaikan Tim Internal / Mitra Binaan',
    summary:
      'Program khusus yang disesuaikan dengan konteks produk, sektor usaha, serta KPI internal instansi, sekolah, atau perusahaan mitra.',
    highlights: [
      'Kustomisasi studi kasus, kurikulum & palet tema organisasi klien',
      'Ruang acara khusus terpisah + akses Co-Host / Moderator Tim',
      'Bedah Tugas peserta + Laporan LPJ Eksekutif & rekomendasi tindak lanjut',
    ],
    pricingMode: 'by_request',
    customPriceText: '',
  },
  {
    id: 'pkg_bootcamp',
    name: 'Bootcamp & Pendampingan Pasca-Kelas',
    durationLabel: '2 – 4 Minggu (Multi-Sesi)',
    capacityLabel: '15 – 40 Peserta / UMKM Terpilih',
    summary:
      'Pendampingan bertahap dari fondasi value proposition, visual merek, pemasaran, hingga closing penjualan dengan evaluasi tugas berkala.',
    highlights: [
      'Seri 3–6 sesi bertahap (online/offline) disertai tugas aksi terukur',
      'Bedah Tugas AI & Rapor Coaching PDF berkala per peserta/kelompok',
      'Rekap perkembangan & laporan akhir dampak program penyelenggara',
    ],
    pricingMode: 'by_request',
    customPriceText: '',
  },
];

export const DEFAULT_COMPANY_PROFILE: CompanyProfileConfig = {
  brandName: 'obeeAcademy',
  parentBrand: 'Part of Obeecreatives',
  tagline: 'Akademi Pelatihan Interaktif Berbasis Praktik & Eksekusi Nyata',
  aboutSummary:
    'obeeAcademy adalah unit edukasi dan pengembangan kapasitas dari Obeecreatives yang berfokus membantu pelaku usaha, komunitas, pelajar/mahasiswa, serta tim profesional menerjemahkan strategi bisnis, branding, pemasaran, desain visual, hingga pencatatan keuangan ke dalam langkah kerja yang konkret dan mudah dipraktikkan.',
  vision:
    'Menjadi mitra pelatihan terpercaya yang menjembatani kesenjangan antara materi seminar dan eksekusi nyata di lapangan melalui metode belajar partisipatif berbasis teknologi.',
  missionPoints: [
    'Menyajikan kurikulum bisnis, branding, komunikasi visual, dan keuangan dalam bahasa praktis yang langsung bisa diterapkan.',
    'Menghadirkan pengalaman belajar dua arah melalui sistem kelas interaktif berbasis ponsel agar seluruh peserta terlibat aktif.',
    'Membekali mitra penyelenggara dengan dokumentasi, analisis tugas terukur, dan laporan hasil kegiatan yang rapi serta akuntabel.',
  ],
  contactWhatsapp: '081335125277',
  contactEmail: 'feedkreatif@gmail.com',
  contactInstagram: '@obeecreatives',
  contactCity: 'Indonesia (Melayani Offline & Online Nasional)',
  trainerMode: 'team_tbd',
  trainerName: 'Tim Fasilitator & Praktisi obeeAcademy',
  trainerTitle: 'Ditentukan Menyesuaikan Kesiapan Tim & Kebutuhan Program',
  trainerBio:
    'Narasumber utama dan fasilitator pendamping ditetapkan sesuai tema pelatihan yang dipilih serta kesiapan tim obeeAcademy (praktisi branding, pemasaran, fotografi/visual, hingga pendampingan UMKM).',
  packages: DEFAULT_PACKAGES,
  updatedAt: 1733700000000,
};

export function getPackageInvestmentLabel(pkg: ServicePackageProposalItem): string {
  if (pkg.pricingMode === 'custom' && pkg.customPriceText.trim()) {
    return pkg.customPriceText.trim();
  }
  return DEFAULT_INVESTMENT_LABEL;
}

export function formatWhatsappInternational(rawPhone: string): string {
  const digits = (rawPhone || '').replace(/[^\d]/g, '');
  if (!digits) return '6281335125277';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function normalizeCompanyProfile(raw: unknown): CompanyProfileConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_COMPANY_PROFILE;
  const obj = raw as Partial<CompanyProfileConfig>;
  const missionPoints =
    Array.isArray(obj.missionPoints) && obj.missionPoints.length > 0
      ? obj.missionPoints.map((m) => String(m).slice(0, 260)).filter(Boolean).slice(0, 5)
      : DEFAULT_COMPANY_PROFILE.missionPoints;

  const packages =
    Array.isArray(obj.packages) && obj.packages.length > 0
      ? obj.packages.map((p, idx) => {
          const fallback = DEFAULT_PACKAGES[idx] || DEFAULT_PACKAGES[0];
          return {
            id: String(p.id || fallback.id).slice(0, 40),
            name: String(p.name || fallback.name).slice(0, 100),
            durationLabel: String(p.durationLabel || fallback.durationLabel).slice(0, 60),
            capacityLabel: String(p.capacityLabel || fallback.capacityLabel).slice(0, 80),
            summary: String(p.summary || fallback.summary).slice(0, 320),
            highlights:
              Array.isArray(p.highlights) && p.highlights.length > 0
                ? p.highlights.map((h) => String(h).slice(0, 140)).filter(Boolean).slice(0, 5)
                : fallback.highlights,
            pricingMode: p.pricingMode === 'custom' ? ('custom' as const) : ('by_request' as const),
            customPriceText: String(p.customPriceText || '').slice(0, 80),
          };
        })
      : DEFAULT_PACKAGES;

  return {
    brandName: String(obj.brandName || DEFAULT_COMPANY_PROFILE.brandName).slice(0, 80),
    parentBrand: String(obj.parentBrand || DEFAULT_COMPANY_PROFILE.parentBrand).slice(0, 80),
    tagline: String(obj.tagline || DEFAULT_COMPANY_PROFILE.tagline).slice(0, 140),
    aboutSummary: String(obj.aboutSummary || DEFAULT_COMPANY_PROFILE.aboutSummary).slice(0, 600),
    vision: String(obj.vision || DEFAULT_COMPANY_PROFILE.vision).slice(0, 350),
    missionPoints,
    contactWhatsapp: String(obj.contactWhatsapp || DEFAULT_COMPANY_PROFILE.contactWhatsapp).slice(0, 30),
    contactEmail: String(obj.contactEmail || DEFAULT_COMPANY_PROFILE.contactEmail).slice(0, 100),
    contactInstagram: String(obj.contactInstagram || DEFAULT_COMPANY_PROFILE.contactInstagram).slice(0, 60),
    contactCity: String(obj.contactCity || DEFAULT_COMPANY_PROFILE.contactCity).slice(0, 100),
    trainerMode: obj.trainerMode === 'custom' ? 'custom' : 'team_tbd',
    trainerName: String(obj.trainerName || DEFAULT_COMPANY_PROFILE.trainerName).slice(0, 100),
    trainerTitle: String(obj.trainerTitle || DEFAULT_COMPANY_PROFILE.trainerTitle).slice(0, 120),
    trainerBio: String(obj.trainerBio || DEFAULT_COMPANY_PROFILE.trainerBio).slice(0, 400),
    packages,
    updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
  };
}

export function loadCompanyProfileLocal(): CompanyProfileConfig {
  try {
    const raw = window.localStorage.getItem(LOCAL_COMPANY_PROFILE_KEY);
    if (!raw) return DEFAULT_COMPANY_PROFILE;
    return normalizeCompanyProfile(JSON.parse(raw));
  } catch {
    return DEFAULT_COMPANY_PROFILE;
  }
}

export async function saveCompanyProfile(
  db: Firestore,
  cfg: CompanyProfileConfig
): Promise<CompanyProfileConfig> {
  const normalized = normalizeCompanyProfile({ ...cfg, updatedAt: Math.trunc(Date.now()) });
  try {
    window.localStorage.setItem(LOCAL_COMPANY_PROFILE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore quota issues
  }

  let pagesJson = JSON.stringify(normalized);
  if (pagesJson.length > MAX_JSON_BYTES) {
    pagesJson = pagesJson.slice(0, MAX_JSON_BYTES);
  }

  const payload: FlipchartBoardDoc = sanitizeForFirestore({
    isOpen: false,
    syncToProjector: false,
    activePageIndex: 0,
    pagesJson,
    sourceDeviceId: 'company_profile_mgr',
    updatedAt: Math.trunc(Date.now()),
  });

  try {
    await setDoc(doc(db, 'flipchart', COMPANY_PROFILE_DOC_ID), payload);
  } catch (err) {
    console.warn('Gagal menyinkronkan Company Profile ke Firestore:', err);
  }

  return normalized;
}

export function subscribeCompanyProfile(
  db: Firestore,
  onUpdate: (cfg: CompanyProfileConfig) => void
): () => void {
  onUpdate(loadCompanyProfileLocal());
  const ref = doc(db, 'flipchart', COMPANY_PROFILE_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as { pagesJson?: unknown };
      if (typeof data?.pagesJson !== 'string') return;
      try {
        const parsed = normalizeCompanyProfile(JSON.parse(data.pagesJson));
        try {
          window.localStorage.setItem(LOCAL_COMPANY_PROFILE_KEY, JSON.stringify(parsed));
        } catch {
          // ignore
        }
        onUpdate(parsed);
      } catch {
        // ignore invalid json
      }
    },
    (err) => {
      console.warn('Listener company_profile_v1 fallback ke lokal:', err);
    }
  );
}

export function groupMaterialsByCluster(materials: SavedMaterial[]): {
  clusterName: string;
  items: SavedMaterial[];
}[] {
  const clusters: { clusterName: string; match: (m: SavedMaterial) => boolean }[] = [
    {
      clusterName: 'Klaster 1: Strategi Model Bisnis & Seri PartnerUp',
      match: (m) => {
        const t = `${m.category || ''} ${m.seminarTitle}`.toLowerCase();
        return (
          t.includes('partnerup') ||
          t.includes('value proposition') ||
          t.includes('target penjualan') ||
          t.includes('branding, marketing')
        );
      },
    },
    {
      clusterName: 'Klaster 2: Branding, Desain Visual & Foto Produk',
      match: (m) => {
        const t = `${m.category || ''} ${m.seminarTitle}`.toLowerCase();
        return (
          t.includes('visual identity') ||
          t.includes('kemasan') ||
          t.includes('foto') ||
          t.includes('strobist') ||
          t.includes('branding')
        );
      },
    },
    {
      clusterName: 'Klaster 3: Pemasaran, Copywriting & Closing Penjualan',
      match: (m) => {
        const t = `${m.category || ''} ${m.seminarTitle}`.toLowerCase();
        return (
          t.includes('marketing') ||
          t.includes('selling') ||
          t.includes('caption') ||
          t.includes('copywriting')
        );
      },
    },
    {
      clusterName: 'Klaster 4: Keuangan Praktis & Manajemen Usaha',
      match: (m) => {
        const t = `${m.category || ''} ${m.seminarTitle}`.toLowerCase();
        return t.includes('keuangan') || t.includes('hpp') || t.includes('laba');
      },
    },
  ];

  const assigned = new Set<string>();
  const result: { clusterName: string; items: SavedMaterial[] }[] = [];

  for (const c of clusters) {
    const matched = materials.filter((m) => !assigned.has(m.id) && c.match(m));
    matched.forEach((m) => assigned.add(m.id));
    if (matched.length > 0) {
      result.push({ clusterName: c.clusterName, items: matched });
    }
  }

  const remaining = materials.filter((m) => !assigned.has(m.id));
  if (remaining.length > 0) {
    result.push({ clusterName: 'Klaster Tambahan & Modul Kustom', items: remaining });
  }

  return result;
}

export function buildProposalPitchText(params: {
  profile: CompanyProfileConfig;
  segmentId: ProposalSegmentId;
  recipientOrg: string;
  recipientContactPerson: string;
  selectedMaterials: SavedMaterial[];
  profileUrl: string;
}): string {
  const seg = PROPOSAL_SEGMENT_PRESETS[params.segmentId] || PROPOSAL_SEGMENT_PRESETS.umum;
  const org = params.recipientOrg.trim() || seg.recipientPlaceholder;
  const greetingName = params.recipientContactPerson.trim()
    ? `Bapak/Ibu ${params.recipientContactPerson.trim()}`
    : `Bapak/Ibu Pimpinan / Tim ${org}`;

  const topicLines =
    params.selectedMaterials.length > 0
      ? params.selectedMaterials
          .slice(0, 6)
          .map((m, idx) => `${idx + 1}. ${m.seminarTitle}`)
          .join('\n')
      : '1. Kurikulum Tematik Disesuaikan Kebutuhan';

  return `Yth. ${greetingName}
di ${org}

Perkenalkan, kami dari *${params.profile.brandName} (${params.profile.parentBrand})*. Bersama pesan ini kami bermaksud mengajukan penawaran kerja sama penyelenggaraan program pelatihan/workshop interaktif untuk ${org}.

*Mengapa obeeAcademy Berbeda?*
• Metode belajar dua arah: peserta praktik langsung lewat QR Code di HP (tanpa instalasi aplikasi).
• Tersedia Bedah Tugas berbasis AI & rubrik terstruktur agar peserta tidak sekadar mendengar teori.
• Panitia langsung menerima Laporan LPJ Pasca-Pelatihan (PDF) & rekap data kegiatan 1-klik.

*Rekomendasi Topik Materi Pilihan:*
${topicLines}${params.selectedMaterials.length > 6 ? `\n...dan ${params.selectedMaterials.length - 6} modul lainnya.` : ''}

Anda dapat meninjau Company Profile & sistem pembelajaran kami secara lengkap melalui tautan berikut (beserta dokumen Proposal PDF terlampir):
${params.profileUrl}

Untuk penyesuaian materi, jadwal, maupun rincian investasi program, kami dengan senang hati siap berdiskusi melalui WhatsApp di ${params.profile.contactWhatsapp}.

Hormat kami,
*${params.profile.brandName}* — ${params.profile.parentBrand}
WhatsApp: ${params.profile.contactWhatsapp} | Email: ${params.profile.contactEmail}`;
}
