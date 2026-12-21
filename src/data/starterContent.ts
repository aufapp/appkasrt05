import { BlockType, ContentBlockDoc, MEDIA_PRESETS, PageDoc, SiteConfig } from '../types/cms';
import { generateId } from '../lib/sanitize';

export const DEFAULT_IFRAME_CODE = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kalkulator Proyek Interaktif</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #f8fafc;
      color: #0f172a;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .panel {
      width: 100%;
      max-width: 640px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 32px;
    }
    h1 { font-size: 24px; margin-bottom: 8px; letter-spacing: -0.02em; }
    p { font-size: 14px; color: #475569; margin-bottom: 24px; line-height: 1.6; }
    .field { margin-bottom: 18px; }
    label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; color: #334155; }
    input[type="range"], select {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 14px;
      background: #fff;
    }
    .row { display: flex; justify-content: space-between; font-size: 13px; color: #64748b; margin-top: 4px; }
    .summary {
      margin-top: 24px;
      padding: 20px;
      background: #f1f5f9;
      border-radius: 10px;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 16px;
    }
    .summary span { font-size: 13px; color: #475569; }
    .price { font-size: 28px; font-weight: 700; color: #1d4ed8; font-variant-numeric: tabular-nums; }
  </style>
</head>
<body>
  <div class="panel">
    <h1>Demo Halaman iFrame Full-Page (HTML + CSS + JS)</h1>
    <p>Halaman ini berjalan terisolasi di dalam iframe penuh menggunakan HTML, CSS, dan JavaScript murni. Anda dapat mengganti kode ini langsung dari Editor CMS.</p>

    <div class="field">
      <label for="pages">Jumlah Halaman Dinamis: <span id="pagesLabel">5</span></label>
      <input id="pages" type="range" min="1" max="20" value="5" />
      <div class="row"><span>1 halaman</span><span>20 halaman</span></div>
    </div>

    <div class="field">
      <label for="tier">Kompleksitas Integrasi</label>
      <select id="tier">
        <option value="basic">Standar (HTML, CSS, JS Statis)</option>
        <option value="cms" selected>CMS Dinamis + Database Firebase</option>
        <option value="custom">Aplikasi Web Interaktif + iFrame API</option>
      </select>
    </div>

    <div class="summary">
      <span>Estimasi Waktu Pengerjaan</span>
      <strong class="price" id="estimate">9 Hari Kerja</strong>
    </div>
  </div>

  <script>
    const pagesInput = document.getElementById('pages');
    const tierSelect = document.getElementById('tier');
    const pagesLabel = document.getElementById('pagesLabel');
    const estimateEl = document.getElementById('estimate');

    function updateEstimate() {
      const count = Number(pagesInput.value);
      pagesLabel.textContent = String(count);
      const base = tierSelect.value === 'basic' ? 2 : tierSelect.value === 'cms' ? 4 : 7;
      const days = base + Math.ceil(count * 1.1);
      estimateEl.textContent = days + ' Hari Kerja';
    }

    pagesInput.addEventListener('input', updateEstimate);
    tierSelect.addEventListener('change', updateEstimate);
    updateEstimate();
  </script>
</body>
</html>`;

export function createDefaultSiteConfig(ownerId = 'local-demo'): SiteConfig {
  return {
    id: ownerId,
    ownerId,
    siteName: 'RuangKarya Studio',
    tagline: 'Platform website dinamis dengan CMS sederhana berbasis Firebase.',
    accentColor: '#1D4ED8',
    footerText: '© 2026 RuangKarya Studio. Dibangun dengan LamanCMS.',
    customCss: '',
    visibility: 'public',
  };
}

export function createDefaultBlock(
  pageId: string,
  ownerId: string,
  type: BlockType,
  orderIndex: number
): ContentBlockDoc {
  const base: ContentBlockDoc = {
    id: generateId('blk'),
    pageId,
    ownerId,
    type,
    orderIndex,
    title: '',
    subtitle: '',
    body: '',
    imageUrl: '',
    imageAlt: '',
    caption: '',
    buttonLabel: '',
    buttonUrl: '',
    htmlContent: '',
    cssContent: '',
    iframeUrl: '',
    iframeHeight: 440,
    align: 'left',
    cards: [],
  };

  switch (type) {
    case 'hero':
      return {
        ...base,
        title: 'Bangun halaman dinamis tanpa batas kode',
        subtitle:
          'Susun tata letak dengan drag-and-drop, sisipkan HTML dan CSS kustom, atau tampilkan aplikasi web lain dalam iframe layar penuh.',
        imageUrl: MEDIA_PRESETS[0].url,
        imageAlt: MEDIA_PRESETS[0].alt,
        buttonLabel: 'Lihat Halaman Lain',
        buttonUrl: '#tentang',
      };
    case 'richtext':
      return {
        ...base,
        title: 'Dirancang agar tim konten bergerak cepat',
        body: 'Setiap perubahan teks, gambar, maupun urutan menu langsung terhubung ke struktur database Firebase Firestore.\n\nAnda tidak perlu mengubah file kode sumber setiap kali ingin meluncurkan halaman kampanye baru, memperbarui portofolio, atau menambahkan dokumen panduan.',
        align: 'left',
      };
    case 'image':
      return {
        ...base,
        imageUrl: MEDIA_PRESETS[1].url,
        imageAlt: MEDIA_PRESETS[1].alt,
        caption: 'Sketsa struktur grid dan navigasi halaman dinamis sebelum dipublikasikan.',
        align: 'center',
      };
    case 'cards':
      return {
        ...base,
        title: 'Kemampuan utama platform',
        subtitle: 'Tiga komponen inti untuk mengelola situs modern secara mandiri.',
        cards: [
          {
            title: 'Drag-and-Drop Intuitif',
            description: 'Geser urutan halaman di menu navigasi maupun susunan blok konten langsung dari kanvas.',
          },
          {
            title: 'iFrame Full Page',
            description: 'Sematkan tautan eksternal atau tempel skrip HTML, CSS, dan JavaScript mandiri secara terisolasi.',
          },
          {
            title: 'Ekspor Kode Bersih',
            description: 'Unduh halaman atau seluruh situs menjadi file HTML, CSS, dan JavaScript siap pakai.',
          },
        ],
      };
    case 'html':
      return {
        ...base,
        title: 'Blok HTML & CSS Kustom',
        htmlContent: `<div class="custom-grid">\n  <div>\n    <strong>01. Fleksibel</strong>\n    <p>Tulis struktur HTML semantik sesuai kebutuhan desain Anda.</p>\n  </div>\n  <div>\n    <strong>02. Terisolasi</strong>\n    <p>Aturan CSS otomatis dibatasi agar tidak merusak tata letak utama.</p>\n  </div>\n</div>`,
        cssContent: `.custom-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));\n  gap: 20px;\n  padding: 24px;\n  background: #f1f5f9;\n  border-radius: 10px;\n}\n.custom-grid strong {\n  display: block;\n  font-size: 16px;\n  margin-bottom: 6px;\n  color: #0f172a;\n}\n.custom-grid p {\n  font-size: 14px;\n  color: #475569;\n  line-height: 1.6;\n}`,
      };
    case 'iframe_embed':
      return {
        ...base,
        title: 'Embed Lokasi atau Layanan Eksternal',
        iframeUrl: 'https://www.openstreetmap.org/export/embed.html?bbox=106.79%2C-6.24%2C106.86%2C-6.17&layer=mapnik',
        iframeHeight: 400,
        caption: 'Contoh embed peta interaktif menggunakan elemen iframe standar.',
      };
    case 'cta':
      return {
        ...base,
        title: 'Siap menerbitkan halaman pertama Anda?',
        subtitle: 'Buka panel Editor CMS untuk menambah halaman baru atau mencoba fitur iframe layar penuh.',
        buttonLabel: 'Buka Demo iFrame',
        buttonUrl: '#demo-iframe',
        align: 'center',
      };
  }
}

export function createStarterBundle(ownerId: string): {
  site: SiteConfig;
  pages: PageDoc[];
  blocks: ContentBlockDoc[];
} {
  const site = createDefaultSiteConfig(ownerId);

  const homeId = generateId('pg-home');
  const aboutId = generateId('pg-about');
  const iframeId = generateId('pg-iframe');

  const pages: PageDoc[] = [
    {
      id: homeId,
      siteId: site.id,
      ownerId,
      title: 'Beranda',
      slug: 'beranda',
      navLabel: 'Beranda',
      seoDescription: 'Halaman utama dinamis yang dikelola langsung melalui LamanCMS.',
      pageType: 'builder',
      status: 'published',
      showInNav: true,
      orderIndex: 0,
      iframeMode: 'url',
      iframeUrl: '',
      iframeCode: '',
      iframeShowBar: true,
    },
    {
      id: aboutId,
      siteId: site.id,
      ownerId,
      title: 'Tentang Kami',
      slug: 'tentang',
      navLabel: 'Tentang',
      seoDescription: 'Mengenal alur kerja studio dan pengelolaan konten dinamis.',
      pageType: 'builder',
      status: 'published',
      showInNav: true,
      orderIndex: 1,
      iframeMode: 'url',
      iframeUrl: '',
      iframeCode: '',
      iframeShowBar: true,
    },
    {
      id: iframeId,
      siteId: site.id,
      ownerId,
      title: 'Demo iFrame Penuh',
      slug: 'demo-iframe',
      navLabel: 'Demo iFrame',
      seoDescription: 'Contoh halaman full-page iframe dengan HTML, CSS, dan JavaScript interaktif.',
      pageType: 'iframe',
      status: 'published',
      showInNav: true,
      orderIndex: 2,
      iframeMode: 'srcdoc',
      iframeUrl: 'https://example.com',
      iframeCode: DEFAULT_IFRAME_CODE,
      iframeShowBar: true,
    },
  ];

  // Exactly 6 starter blocks so total starter seed is 1 site + 3 pages + 6 blocks = 10 docs!
  const blocks: ContentBlockDoc[] = [
    createDefaultBlock(homeId, ownerId, 'hero', 0),
    createDefaultBlock(homeId, ownerId, 'cards', 1),
    createDefaultBlock(homeId, ownerId, 'cta', 2),
    {
      ...createDefaultBlock(aboutId, ownerId, 'richtext', 0),
      title: 'Mengelola situs web seperti menyusun catatan',
      body: 'Kami percaya pembaruan konten seharusnya tidak menunggu jadwal rilis kode. Dengan arsitektur blok dinamis, tim desain, penulis, dan pengembang dapat bekerja selaras.\n\nSeluruh data halaman dan blok tersimpan terstruktur di Firebase Firestore sehingga siap diakses dari mana saja secara cepat dan aman.',
    },
    {
      ...createDefaultBlock(aboutId, ownerId, 'image', 1),
      imageUrl: MEDIA_PRESETS[2].url,
      imageAlt: MEDIA_PRESETS[2].alt,
      caption: 'Dokumentasi tata letak editorial sebelum ditransformasikan menjadi blok CMS.',
    },
    createDefaultBlock(aboutId, ownerId, 'html', 2),
  ];

  return { site, pages, blocks };
}
