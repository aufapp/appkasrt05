export type BlockType =
  | 'hero'
  | 'richtext'
  | 'image'
  | 'cards'
  | 'html'
  | 'iframe_embed'
  | 'cta';

export type PageType = 'builder' | 'iframe';
export type PageStatus = 'draft' | 'published';
export type IframeMode = 'url' | 'srcdoc';
export type TextAlign = 'left' | 'center' | 'right';
export type SiteVisibility = 'public' | 'private';
export type AppView = 'site' | 'editor' | 'tutorial';

export interface CardItem {
  title: string;
  description: string;
}

export interface SiteConfig {
  id: string;
  ownerId: string;
  siteName: string;
  tagline: string;
  accentColor: '#1D4ED8' | '#0F172A' | '#15803D' | '#4338CA' | '#B45309';
  footerText: string;
  customCss: string;
  visibility: SiteVisibility;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PageDoc {
  id: string;
  siteId: string;
  ownerId: string;
  title: string;
  slug: string;
  navLabel: string;
  seoDescription: string;
  pageType: PageType;
  status: PageStatus;
  showInNav: boolean;
  orderIndex: number;
  iframeMode: IframeMode;
  iframeUrl: string;
  iframeCode: string;
  iframeShowBar: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContentBlockDoc {
  id: string;
  pageId: string;
  ownerId: string;
  type: BlockType;
  orderIndex: number;
  title: string;
  subtitle: string;
  body: string;
  imageUrl: string;
  imageAlt: string;
  caption: string;
  buttonLabel: string;
  buttonUrl: string;
  htmlContent: string;
  cssContent: string;
  iframeUrl: string;
  iframeHeight: number;
  align: TextAlign;
  cards: CardItem[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AccentOption {
  value: SiteConfig['accentColor'];
  label: string;
}

export const ACCENT_OPTIONS: AccentOption[] = [
  { value: '#1D4ED8', label: 'Biru Kobalt' },
  { value: '#0F172A', label: 'Hitam Grafit' },
  { value: '#15803D', label: 'Hijau Pinus' },
  { value: '#4338CA', label: 'Nila Tinta' },
  { value: '#B45309', label: 'Kuning Tembaga' },
];

export const MEDIA_PRESETS = [
  {
    label: 'Studio Arsitektur',
    url: '/src/assets/images/hero_modern_studio_1797858512311.jpg',
    alt: 'Ruang studio arsitektur minimalis dengan pencahayaan alami',
  },
  {
    label: 'Sketsa Wireframe',
    url: '/src/assets/images/cms_editorial_workspace_1797858512218.jpg',
    alt: 'Sketsa wireframe tata letak halaman web di atas meja batu',
  },
  {
    label: 'Meja Kerja Digital',
    url: '/src/assets/images/showcase_digital_craft_1797858512282.jpg',
    alt: 'Laptop aluminium minimalis berdampingan dengan buku catatan desain',
  },
];

// Volumetric constraints synchronized verbatim with firebase-blueprint.json & firestore.rules
export const CMS_LIMITS = {
  siteNameMax: 80,
  taglineMax: 180,
  footerTextMax: 200,
  customCssMax: 8000,
  pageTitleMax: 100,
  slugMax: 80,
  navLabelMax: 36,
  seoDescriptionMax: 240,
  iframeUrlMax: 1000,
  iframeCodeMax: 60000,
  blockTitleMax: 160,
  blockSubtitleMax: 360,
  blockBodyMax: 8000,
  imageUrlMax: 1000,
  imageAltMax: 160,
  captionMax: 240,
  buttonLabelMax: 60,
  buttonUrlMax: 500,
  htmlContentMax: 30000,
  cssContentMax: 15000,
  iframeHeightMin: 180,
  iframeHeightMax: 1400,
  maxCards: 6,
  cardTitleMax: 120,
  cardDescriptionMax: 400,
  slugPattern: /^[a-z0-9-]+$/,
  idPattern: /^[a-zA-Z0-9_-]+$/,
} as const;

export const BLOCK_LABELS: Record<BlockType, string> = {
  hero: 'Hero Banner',
  richtext: 'Teks & Artikel',
  image: 'Gambar',
  cards: 'Grid Kartu',
  html: 'HTML & CSS',
  iframe_embed: 'Embed iFrame',
  cta: 'Pita Ajakan',
};

export const BLOCK_DESCRIPTIONS: Record<BlockType, string> = {
  hero: 'Bagian pembuka dengan gambar latar, judul utama, dan tombol aksi.',
  richtext: 'Paragraf artikel rapi dengan judul dan pengaturan rata teks.',
  image: 'Tampilkan foto beresolusi tinggi lengkap dengan keterangan.',
  cards: 'Susunan maksimal 6 kartu layanan, fitur, atau portofolio.',
  html: 'Sisipkan kode HTML dan CSS kustom yang sudah disanitasi.',
  iframe_embed: 'Sematkan peta, formulir, video, atau halaman web di dalam halaman.',
  cta: 'Bagian penutup untuk mengarahkan pengunjung ke halaman tujuan.',
};
