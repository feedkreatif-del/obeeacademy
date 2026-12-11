export interface CaseStudySegmentVp {
  id: 'profesional' | 'kado';
  segmentLabel: string;
  targetBuyer: string;
  buyerJob: string;
  keyDoubt: string;
  vpFormulaSentence: string;
  supportingProofs: string[];
}

export interface CaseStudyParameterAudit {
  parameter: string;
  curriculumRef: string;
  beforeWeakness: string;
  afterRewrite: string;
}

export interface CaseStudyArticleSection {
  numberLabel: string;
  heading: string;
  vpAngle: string;
  paragraphs: string[];
  calloutTitle?: string;
  calloutPoints?: string[];
}

export interface CaseStudyTouchpoint {
  channel: string;
  purpose: string;
  readyToUseCopy: string;
}

export interface GarvinoesCaseStudyData {
  badge: string;
  articleTitle: string;
  articleSubtitle: string;
  brandMeta: string;
  editorialNote: string;
  segments: CaseStudySegmentVp[];
  costPerUseComparison: {
    cheapTitle: string;
    cheapSubtitle: string;
    cheapMath: string;
    garvinoesTitle: string;
    garvinoesSubtitle: string;
    garvinoesMath: string;
  };
  parameterAudits: CaseStudyParameterAudit[];
  articleSections: CaseStudyArticleSection[];
  threeTestsAudit: {
    testName: string;
    question: string;
    verdict: string;
  }[];
  touchpoints: CaseStudyTouchpoint[];
}

export const GARVINOES_VP_CASE_STUDY: GarvinoesCaseStudyData = {
  badge: 'STUDI KASUS NYATA · REVISI ARTIKEL VALUE PROPOSITION',
  articleTitle:
    'Garvinoes Grainmaster Automatic: Jam Tangan Hibrida Kayu-Baja Pertama di Indonesia yang Bebas Iritasi Kulit & Tahan Bentur Harian',
  articleSubtitle:
    'Edisi Revisi Berbasis 7 Parameter Value Proposition PartnerUp — Mengubah Artikel Brand Story & SEO Menjadi Naskah Bukti Nilai yang Siap Memenangkan Pembeli Tanpa Perang Harga.',
  brandMeta:
    'Studi Kasus UMKM/Jenama Lokal: PT Garvi Indonesia (Garvinoes Watch Co., Yogyakarta) · Seri Grainmaster Automatic (Rp1,885 Jt – Rp2,5 Jt)',
  editorialNote:
    'Artikel ini adalah hasil penulisan ulang dari draf blog SEO Garvinoes agar memenuhi 100% parameter kurikulum Value Proposition Sesi 1 (Jalan Pintas Ke-4, pemisahan VP per segmen, Rational Value terukur + Hitung per Pemakaian, Emotional Value + bukti fisik + batas etika, lolos 3 Alat Uji, hingga siap pakai di 4 titik temu pembeli).',
  segments: [
    {
      id: 'profesional',
      segmentLabel: 'Segmen A · Pemakai Harian / Profesional Urban',
      targetBuyer:
        'Pekerja profesional, eksekutif muda, & pemilik kulit sensitif yang memakai jam 8–12 jam per hari.',
      buyerJob:
        'Tampil berwibawa dan rapi di ruang meeting dari pagi hingga malam tanpa pergelangan tangan gatal, memerah, atau pegal.',
      keyDoubt:
        'Jam logam konvensional berat dan sering memicu alergi nikel; sebaliknya jam 100% kayu terasa ringkih, tebal, dan rawan retak saat terbentur meja atau terkena lembap.',
      vpFormulaSentence:
        'Jam tangan hibrida kayu-baja Garvinoes untuk profesional urban berkulit sensitif yang ingin tampil kokoh dan percaya diri sepanjang hari tanpa khawatir gatal atau retak, karena bagian dalam memakai 100% kayu alami bebas nikel (hypoallergenic), dilindungi rangka 3-layer stainless steel, mesin otomatis Jepang, serta garansi resmi 1 tahun (mulai Rp1,885 juta atau setara Rp1.720/hari).',
      supportingProofs: [
        '100% kayu Ebony Ceylon / Zebrawood pada bidang kontak kulit (bebas nikel & bahan kimia beracun)',
        'Rangka luar 3-layer integrated steel case matte tahan bentur meja kerja',
        'Splash-resistant aman untuk cuci tangan, hujan ringan, & wudhu',
        'Mesin otomatis standar Jepang + garansi material & mesin 1 tahun penuh',
      ],
    },
    {
      id: 'kado',
      segmentLabel: 'Segmen B · Pemberi Kado Spesial & Corporate Gift',
      targetBuyer:
        'Pasangan, keluarga, & tim pengadaan perusahaan yang mencari kado anniversary, pernikahan, wisuda, atau suvenir VIP.',
      buyerJob:
        'Memberikan hadiah yang berkesan personal, tampak pantas di mata penerima, dan aman tiba tepat waktu sebelum hari-H.',
      keyDoubt:
        'Takut hadiah terkesan kaku/pasaran, pengerjaan custom memakan waktu berminggu-minggu, atau kualitas barang mengecewakan penerima.',
      vpFormulaSentence:
        'Jam tangan hibrida kayu-baja Garvinoes edisi Custom Engraving untuk pemberi kado pernikahan dan corporate gift yang ingin hadiahnya terasa personal dan membanggakan tanpa menunggu lama, karena setiap jam punya serat kayu one-of-a-kind dalam kotak kayu eksklusif, selesai ukir nama kilat ±1 hari kerja, serta terbukti lewat rating 4.8–5.0 bintang dari ribuan pembeli.',
      supportingProofs: [
        'Ukir laser inisial nama, tanggal spesial, atau logo di caseback selesai ±1 hari kerja',
        'Setiap unit dikemas langsung dalam kotak kayu eksklusif siap serah-terima',
        'Corak serat kayu alami one-of-a-kind — tidak pernah ada dua jam yang identik',
        'Ulasan terverifikasi konsisten di angka 4.8–5.0 bintang di marketplace resmi',
      ],
    },
  ],
  costPerUseComparison: {
    cheapTitle: 'Alternatif Jam Fesyen Murah (Rp350.000 / unit)',
    cheapSubtitle: 'Terlihat murah di awal, tapi ringkih & sering memicu iritasi nikel',
    cheapMath:
      'Jika baterai habis, strap mengelupas, atau engsel patah tiap 6 bulan -> selama 3 tahun keluar Rp2.100.000 lebih, pergelangan tetap berisiko ruam, dan tidak berkesan untuk ruang formal.',
    garvinoesTitle: 'Garvinoes Grainmaster Automatic (Rp1,885 Jt – Rp2,5 Jt)',
    garvinoesSubtitle: 'Investasi sekali pakai jangka panjang tanpa biaya ganti baterai',
    garvinoesMath:
      'Dipakai harian minimal 3 tahun (36 bulan / 1.095 hari) = hanya sekitar Rp52.360/bulan atau Rp1.720/hari (untuk seri Rp2,5 juta = ~Rp69.440/bulan atau Rp2.280/hari), sudah bebas nikel + 3-layer baja + garansi resmi 1 tahun.',
  },
  parameterAudits: [
    {
      parameter: '1. Jalan Pintas Ke-4 (Tolak Perang Harga)',
      curriculumRef: 'Bagian 1 · Alasan Spesifik vs Harga Termurah',
      beforeWeakness:
        'Pembuka artikel terlalu lama membahas filosofi global tanpa langsung menampar dilema harga & kelemahan produk sebelah.',
      afterRewrite:
        'Langsung memposisikan kategori "Hibrida Kayu + Baja" sebagai solusi tengah antara jam full-metal murah (berat/alergi) dan jam full-kayu (mudah retak), sehingga harga Rp1,885–2,5 jt langsung masuk akal.',
    },
    {
      parameter: '2. Fokus Segmen (1 Segmen = 1 Kalimat VP)',
      curriculumRef: 'Bagian 2 · Jobs to be Done (Studi Kasus Laundry)',
      beforeWeakness:
        'Mencampur profesional urban, kulit sensitif, kado nikah, wisuda, dan corporate gift menjadi satu paragraf campur aduk.',
      afterRewrite:
        'Memisahkan secara tegas Segmen A (Pemakai Harian Kulit Sensitif) dan Segmen B (Pemberi Kado & Corporate Gift) lengkap dengan tugas, keraguan, dan 1 kalimat VP masing-masing.',
    },
    {
      parameter: '3. Ubah Slogan Jadi VP + Hitung per Pemakaian',
      curriculumRef: 'Bagian 3 & 4 · Rumus Kotler & Rational Value',
      beforeWeakness:
        'Memakai kalimat manifesto puitis ("bukan sekadar penunjuk waktu") & menyebut Rp1,885–2,5 jt tanpa membantu otak pembeli menghitung nilainya.',
      afterRewrite:
        'Menghilangkan pembuka puitis kosong dan menambahkan perhitungan rasional Rp1.720–Rp2.280/hari (selama 3 tahun) serta penghematan 4 biaya Kotler (uang, waktu ukir ±1 hari, tenaga rawat, risiko garansi).',
    },
    {
      parameter: '4. Emotional Value + Bukti Fisik + Batas Etika',
      curriculumRef: 'Bagian 5 & 6 · Etika & 3 Alat Uji VP',
      beforeWeakness:
        'Masih terselip kata klise ("kemewahan berkelas", "pilihan utama") dan catatan splash-resistant belum langsung disandingkan dengan jaminan garansi 1 tahun.',
      afterRewrite:
        'Setiap rasa bangga/tenang diikat ke bukti fisik (kotak kayu, ukiran caseback, serat one-of-a-kind) serta keterbukaan splash-resistant (aman wudhu, bukan renang) langsung dipasangkan garansi 1 tahun & panduan servis strap.',
    },
  ],
  articleSections: [
    {
      numberLabel: '01 · PEMBUKA BERBASIS VALUE PROPOSITION (TANPA BASA-BASI)',
      heading:
        'Dilema Klasik Pembeli Jam Tangan: Pilih yang Dingin & Bikin Gatal, atau yang Hangat Tapi Rapuh?',
      vpAngle: 'Jalan Pintas Ke-4 & Identifikasi Pains Pembeli',
      paragraphs: [
        'Saat mencari jam tangan untuk dipakai bekerja seharian atau dijadikan hadiah berkesan, pembeli biasanya terjebak di dua pilihan ekstrem. Pilihan pertama adalah jam tangan berbahan logam konvensional: memang terlihat kokoh untuk ruang rapat, tetapi bobotnya berat dan kandungan nikel pada logam murah kerap memicu gatal, kemerahan, hingga iritasi pada kulit sensitif.',
        'Pilihan kedua adalah jam tangan berbahan 100% kayu: ringan dan hangat di kulit, namun sering kali terlalu tebal untuk selipan manset kemeja kerja, rentan retak saat tidak sengaja terbentur sudut meja, serta sensitif terhadap perubahan kelembapan ekstrem.',
        'Dari jantung Yogyakarta, GARVINOES Watch Co. (PT Garvi Indonesia) hadir tidak dengan janji "jam tangan murah", melainkan memelopori kategori Hibrida Kayu & Baja melalui seri flagship Grainmaster Automatic (Gustav, Merian, Cassia, hingga Flora). Satu keputusan desain yang menyelesaikan dua keraguan sekaligus: ringan & aman di kulit seperti kayu, namun sekuat & serapi baja di bagian luar.',
      ],
      calloutTitle: 'Rumus Nilai Pembeli (Mengurangi 4 Biaya sekaligus)',
      calloutPoints: [
        'Hemat Biaya Risiko: Bagian kontak kulit 100% kayu alami bebas nikel (hypoallergenic) + garansi resmi mesin & material 1 tahun.',
        'Hemat Biaya Waktu: Layanan ukir nama/tanggal custom di caseback selesai kilat dalam ±1 hari kerja.',
        'Hemat Biaya Tenaga: Mesin otomatis berstandar Jepang (tanpa ganti baterai) & perawatan cukup lap mikrofiber kering.',
      ],
    },
    {
      numberLabel: '02 · SEGMEN A — PROFESIONAL URBAN & PEMILIK KULIT SENSITIF',
      heading:
        'Arsitektur 3-Layer Steel Case & Kayu Alami: Nyaman Dipakai 12 Jam, Tetap Kokoh di Ruang Rapat',
      vpAngle: 'Jobs to be Done & Terjemahan Kualitas Jadi Dampak Tubuh',
      paragraphs: [
        'Bagi profesional urban, tugas utama sebuah jam tangan bukan sekadar melihat jarum menit, melainkan menjadi pendamping kerja dari jam 8 pagi hingga rapat malam tanpa mengganggu konsentrasi.',
        'Daripada sekadar menulis klaim abstrak seperti "bahan alami berkualitas", Garvinoes menerjemahkan konstruksinya menjadi dampak fisik yang langsung terasa di pergelangan tangan: seluruh area yang bersentuhan langsung dengan kulit menggunakan kayu alami pilihan (Ebony Ceylon dan Zebrawood) yang bebas bahan kimia beracun, sangat ringan, dan bersifat hypoallergenic sehingga tidak memicu alergi nikel.',
        'Sementara di sisi luar, arsitektur 3-layer integrated stainless steel case dengan finishing matte presisi membingkai dial kayu secara rapat. Hasilnya, benturan kecil di meja kantor atau mobilitas tinggi tidak langsung merusak struktur jam, sekaligus menjaga siluet tetap tipis dan pantas dipadukan dengan kemeja formal.',
      ],
    },
    {
      numberLabel: '03 · RATIONAL VALUE & TRIK HITUNG PER PEMAKAIAN',
      heading:
        'Mengapa Investasi Rp1,885 – Rp2,5 Juta Jatuhnya Lebih Hemat daripada Jam Fesyen Murah?',
      vpAngle: 'Relevansi Mengalahkan Jumlah & Biaya Pakai Harian',
      paragraphs: [
        'Dengan kisaran harga Rp1,885 juta hingga Rp2,5 juta, pembeli yang teliti wajar bertanya: "Kenapa harus membayar lebih mahal dibanding jam fesyen Rp300 ribuan?" Di sinilah hitungan rasional per pemakaian berbicara jujur.',
        'Jam fesyen murah berbahan campuran logam pelapis umumnya harus berulang kali ganti baterai, strap cepat mengelupas, atau memicu iritasi kulit dalam 6–12 bulan. Jika dalam 3 tahun Anda membeli ulang 4–5 kali, total uang yang keluar sudah melampaui Rp1,8 juta tanpa pernah memberi rasa nyaman maupun kebanggaan kriya.',
        'Sebaliknya, Garvinoes Grainmaster Automatic digerakkan oleh mesin otomatis standar Jepang (bergerak dari energi gerak pergelangan tangan, tanpa baterai) dan dilindungi bodi baja 3 lapis. Jika dipakai rutin selama 3 tahun (1.095 hari), investasi Rp1,885 juta setara hanya ~Rp52.360 per bulan atau sekitar Rp1.720 per hari (seri Rp2,5 juta setara ~Rp2.280 per hari). Semuanya masih dilindungi garansi resmi 1 tahun untuk material dan mesin.',
      ],
    },
    {
      numberLabel: '04 · SEGMEN B — KADO PERSONAL & CORPORATE GIFT BERKELAS',
      heading:
        'Custom Engraving ±1 Hari Kerja: Hadiah yang Membuat Pemberinya Terlihat Perhatian & Tidak Asal Pilih',
      vpAngle: 'Emotional Value (Nilai Sosial) + Pendukung Fisik Nyata',
      paragraphs: [
        'Dalam urusan hadiah anniversary, pernikahan, wisuda, atau corporate gift perusahaan, ketakutan terbesar pembeli bukan soal harga, melainkan takut kado terlihat generik seperti barang titipan toko serba ada—atau gagal dikirim tepat waktu.',
        'Garvinoes mengikat janji emosional ("membuat pemberi terlihat penuh perhatian") dengan tiga bukti fisik konkret. Pertama, setiap kayu memiliki pola serat alami one-of-a-kind sehingga mustahil kembar dengan milik orang lain. Kedua, bagian caseback belakang bisa diukir inisial nama, tanggal bersejarah, atau pesan khusus dengan pengerjaan kilat ±1 hari kerja—jauh lebih cepat dari rata-rata vendor suvenir custom.',
        'Ketiga, unit langsung dikemas dalam kotak kayu eksklusif siap serah-terima tanpa perlu repot membungkus ulang. Rekam jejak kepuasan penerima pun bisa diverifikasi publik lewat skor ulasan konsisten di kisaran 4.8 hingga 5.0 bintang dari ribuan pembeli di marketplace resmi Indonesia.',
      ],
    },
    {
      numberLabel: '05 · BATAS ETIKA & TRANSPARANSI KETAHANAN AIR + PERAWATAN',
      heading:
        'Fakta Splash-Resistant (Aman Wudhu & Hujan Ringan) Serta Panduan Jujur Merawat Kayu-Baja',
      vpAngle: 'Kejujuran Penurun Risiko (Membangun Kepercayaan Jangka Panjang)',
      paragraphs: [
        'Value Proposition yang kuat tidak pernah menjanjikan keajaiban kosong. Karena tetap mempertahankan elemen kayu alami yang bernapas, Garvinoes menyampaikan batas pemakaian secara terbuka sejak awal: seluruh seri memiliki ketahanan percikan air harian (splash-resistant). Artinya aman dipakai saat mencuci tangan, terkena gerimis, dan berwudhu—namun tegas tidak ditujukan untuk berenang, menyelam, atau direndam di dalam air.',
        'Perawatannya pun dirancang hemat tenaga agar warna kayu Ebony Ceylon dan Zebrawood tetap matang bertahun-tahun: cukup usap sisa keringat dengan lap mikrofiber kering setelah beraktivitas, hindari semprotan parfum atau hand sanitizer langsung ke permukaan kayu, dan oleskan sedikit beeswax khusus kayu secara berkala.',
        'Demi menjaga keawetan struktur jangka panjang, apabila perlu memotong link kayu pada strap untuk menyesuaikan lingkar tangan, pembeli disarankan menyerahkannya ke tukang jam profesional agar pin penghubung tidak mengalami tekanan berlebih—dan seluruh mesin serta material tetap terlindungi garansi resmi 1 tahun.',
      ],
      calloutTitle: 'Ringkasan 3 Pembeda Terukur di Tengah Pasar Jam Lokal',
      calloutPoints: [
        'Dibanding jam kayu kasual / etnik full-wood: Garvinoes menambahkan 3-layer steel case sehingga jauh lebih tipis, kokoh, & aman untuk lingkungan kerja formal.',
        'Dibanding jam full-metal seharga serupa: Garvinoes menghilangkan kontak nikel di kulit (hypoallergenic) & menyematkan ukir nama kilat ±1 hari.',
        'Identitas Kriya Yogyakarta (Garvi = Kebanggaan, Noes = Nusantara): dikerjakan di Indonesia dengan standar presisi internasional.',
      ],
    },
  ],
  threeTestsAudit: [
    {
      testName: '1. Uji "Lalu Kenapa?" (So What?)',
      question: 'Apakah pembaca langsung paham kenapa fitur kayu-baja ini penting bagi hidupnya?',
      verdict:
        'LOLOS — Tidak lagi berhenti di kalimat "manifesto", melainkan langsung menjawab sakit nyata: bebas gatal alergi nikel, tidak mudah retak di meja kerja, dan beres ukir kado dalam 1 hari.',
    },
    {
      testName: '2. Uji "Bisa Dibantah?" (Ada Bukti & Hitungan?)',
      question: 'Apakah klaim seperti "awet", "aman", dan "berkelas" sudah diganti fakta yang bisa dicek?',
      verdict:
        'LOLOS — Terukur lewat 3-layer stainless steel, mesin otomatis Jepang, harga Rp1,885–2,5 jt (= Rp1.720–Rp2.280/hari selama 3 tahun), ukir ±1 hari kerja, rating 4.8–5.0, serta garansi resmi 1 tahun.',
    },
    {
      testName: '3. Uji "Bisa Ditiru Pesaing?" (Cukup Spesifik?)',
      question: 'Apakah toko jam sebelah bisa menyalin kalimat VP Garvinoes tanpa berbohong?',
      verdict:
        'LOLOS — Kombinasi kayu kontak kulit hypoallergenic + rangka 3-layer steel + mesin otomatis Jepang + ukir laser ±1 hari kerja + kotak kayu eksklusif khas Garvinoes Yogyakarta tidak bisa diklaim oleh jam full-kayu maupun jam logam biasa.',
    },
  ],
  touchpoints: [
    {
      channel: '1. Bio Instagram (@garvinoesid)',
      purpose: 'Mengunci perhatian dalam 3 detik pertama saat calon pembeli membuka profil.',
      readyToUseCopy:
        'Jam Tangan Hibrida Kayu + Baja | Asli Yogyakarta\nBebas alergi nikel di kulit · Rangka 3-Layer Steel · Mesin Otomatis\nKado Ukir Nama Kilat ±1 Hari Kerja + Box Kayu + Garansi 1 Th\nMulai Rp1,885 Jt · Konsultasi & Pesan:',
    },
    {
      channel: '2. Judul Marketplace (Tokopedia / Shopee)',
      purpose: 'Menjawab kata kunci pencarian sekaligus alasan memilih (bukan cuma nama seri).',
      readyToUseCopy:
        'Garvinoes Grainmaster Automatic - Jam Tangan Kayu Baja Hibrida Anti Alergi Kulit Sensitif - Free Ukir Nama 1 Hari & Kotak Kado Kayu',
    },
    {
      channel: '3. Konsep Foto Pertama & Kemasan',
      purpose: 'Membuktikan janji secara visual sebelum pembeli membaca deskripsi panjang.',
      readyToUseCopy:
        'Foto Slide 1: Close-up perpaduan serat kayu Ebony + bingkai 3-layer steel matte dengan label singkat "100% Kayu di Kulit (Bebas Gatal) · Rangka Baja Tahan Bentur". Slide 2: Foto kotak kayu terbuka menampilkan ukiran inisial caseback ±1 hari.',
    },
    {
      channel: '4. Salam Pembuka Chat WhatsApp Admin',
      purpose: 'Menurunkan keraguan pembeli yang baru bertanya dan langsung memetakan segmennya.',
      readyToUseCopy:
        'Halo Kak! Terima kasih sudah menghubungi Garvinoes Yogyakarta. Boleh dibantu infonya, jam tangan hibrida kayu-baja ini rencananya untuk dipakai aktivitas kerja harian (nyaman & bebas alergi di kulit) atau untuk kado spesial dengan ukir nama kilat ±1 hari kerja ya, Kak?',
    },
  ],
};
