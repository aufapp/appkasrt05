import { useEffect, useState } from 'react';
import {
  closestCenter,
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Code2,
  Copy,
  Eye,
  FilePlus2,
  Globe,
  GripVertical,
  Image as ImageIcon,
  LayoutGrid,
  MousePointerClick,
  Plus,
  Save,
  Settings,
  Trash2,
  Type,
} from 'lucide-react';
import {
  ACCENT_OPTIONS,
  BLOCK_DESCRIPTIONS,
  BLOCK_LABELS,
  BlockType,
  CMS_LIMITS,
  ContentBlockDoc,
  MEDIA_PRESETS,
  PageDoc,
  SiteConfig,
  TextAlign,
} from '../types/cms';
import { BlockRenderer } from './BlockRenderer';
import { IframePageView } from './IframePageView';
import { generateId, slugify } from '../lib/sanitize';
import { createDefaultBlock, DEFAULT_IFRAME_CODE } from '../data/starterContent';

interface CmsEditorProps {
  site: SiteConfig;
  pages: PageDoc[];
  blocksByPage: Record<string, ContentBlockDoc[]>;
  activePageId: string;
  isAuthenticated: boolean;
  hasCloudSite: boolean;
  isBusy: boolean;
  onSelectPage: (pageId: string) => void;
  onOpenNewPage: () => void;
  onOpenPreview: (pageId: string) => void;
  onSeedCloud: () => void;
  onSignIn: () => void;
  onSaveSite: (nextSite: SiteConfig) => Promise<void>;
  onSavePage: (nextPage: PageDoc) => Promise<void>;
  onDeletePage: (pageId: string) => Promise<void>;
  onReorderPages: (orderedPages: PageDoc[]) => Promise<void>;
  onAddBlock: (block: ContentBlockDoc) => Promise<void>;
  onSaveBlock: (block: ContentBlockDoc) => Promise<void>;
  onDeleteBlock: (pageId: string, blockId: string) => Promise<void>;
  onReorderBlocks: (pageId: string, orderedBlocks: ContentBlockDoc[]) => Promise<void>;
}

const PALETTE_ITEMS: { type: BlockType; icon: typeof Type }[] = [
  { type: 'hero', icon: ImageIcon },
  { type: 'richtext', icon: Type },
  { type: 'image', icon: ImageIcon },
  { type: 'cards', icon: LayoutGrid },
  { type: 'html', icon: Code2 },
  { type: 'iframe_embed', icon: Globe },
  { type: 'cta', icon: MousePointerClick },
];

function SortablePageItem({
  page,
  isSelected,
  onSelect,
}: {
  page: PageDoc;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: page.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center gap-2 px-2.5 py-2 rounded-lg border transition-colors ${
        isSelected
          ? 'bg-white border-slate-300 shadow-sm text-slate-900'
          : 'bg-transparent border-transparent hover:bg-white/70 text-slate-700'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Geser urutan halaman ${page.title}`}
        title="Seret untuk mengubah urutan menu"
        className="p-1 text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing shrink-0 touch-none"
      >
        <GripVertical className="w-4 h-4" />
      </button>

      <button type="button" onClick={onSelect} className="flex-1 min-w-0 text-left">
        <div className="text-sm font-medium truncate">{page.navLabel || page.title}</div>
        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
          <span>{page.pageType === 'iframe' ? 'iFrame' : 'Blok'}</span>
          <span aria-hidden="true">·</span>
          <span className={page.status === 'published' ? 'text-emerald-700' : 'text-amber-700'}>
            {page.status === 'published' ? 'Publik' : 'Draf'}
          </span>
          {!page.showInNav && (
            <>
              <span aria-hidden="true">·</span>
              <span>Tersembunyi</span>
            </>
          )}
        </div>
      </button>
    </div>
  );
}

function SortableBlockFrame({
  block,
  accentColor,
  isSelected,
  onSelect,
  onDuplicate,
  onDelete,
}: {
  block: ContentBlockDoc;
  accentColor: string;
  isSelected: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
    zIndex: isDragging ? 20 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`group relative rounded-xl border transition-colors bg-white overflow-hidden cursor-pointer ${
        isSelected
          ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/15'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Compact toolbar row above block */}
      <div className="h-9 px-3 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            {...attributes}
            {...listeners}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Geser blok ${BLOCK_LABELS[block.type]}`}
            title="Seret untuk mengurutkan blok"
            className="p-1 text-slate-400 hover:text-slate-800 cursor-grab active:cursor-grabbing touch-none"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-medium text-slate-700 truncate">
            {BLOCK_LABELS[block.type]}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={onDuplicate}
            title="Duplikat blok"
            aria-label="Duplikat blok"
            className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Hapus blok"
            aria-label="Hapus blok"
            className="p-1 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live block preview */}
      <div className="pointer-events-none select-none">
        <BlockRenderer block={block} accentColor={accentColor} compact />
      </div>
    </div>
  );
}

export function CmsEditor({
  site,
  pages,
  blocksByPage,
  activePageId,
  isAuthenticated,
  hasCloudSite,
  isBusy,
  onSelectPage,
  onOpenNewPage,
  onOpenPreview,
  onSeedCloud,
  onSignIn,
  onSaveSite,
  onSavePage,
  onDeletePage,
  onReorderPages,
  onAddBlock,
  onSaveBlock,
  onDeleteBlock,
  onReorderBlocks,
}: CmsEditorProps) {
  const [showSiteSettings, setShowSiteSettings] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<'block' | 'page'>('block');
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [iframeTab, setIframeTab] = useState<'editor' | 'preview'>('editor');
  const [confirmDeletePageId, setConfirmDeletePageId] = useState<string | null>(null);

  const sortedPages = [...pages].sort((a, b) => a.orderIndex - b.orderIndex);
  const activePage = sortedPages.find((p) => p.id === activePageId) || sortedPages[0];
  const activeBlocks = activePage
    ? [...(blocksByPage[activePage.id] || [])].sort((a, b) => a.orderIndex - b.orderIndex)
    : [];

  // Draft states so keystrokes NEVER write to Firestore
  const [siteDraft, setSiteDraft] = useState<SiteConfig>(site);
  const [pageDraft, setPageDraft] = useState<PageDoc | null>(activePage || null);
  const [blockDraft, setBlockDraft] = useState<ContentBlockDoc | null>(null);

  useEffect(() => {
    setSiteDraft(site);
  }, [site]);

  useEffect(() => {
    if (activePage) {
      setPageDraft(activePage);
      setConfirmDeletePageId(null);
      if (activePage.pageType === 'iframe') {
        setInspectorTab('page');
      }
    } else {
      setPageDraft(null);
    }
  }, [activePage]);

  useEffect(() => {
    if (!activePage || activePage.pageType === 'iframe') {
      setSelectedBlockId(null);
      setBlockDraft(null);
      return;
    }
    const found = activeBlocks.find((b) => b.id === selectedBlockId);
    if (found) {
      setBlockDraft(found);
    } else if (activeBlocks[0]) {
      setSelectedBlockId(activeBlocks[0].id);
      setBlockDraft(activeBlocks[0]);
    } else {
      setSelectedBlockId(null);
      setBlockDraft(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage?.id, selectedBlockId, activeBlocks.length]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handlePagesDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = sortedPages.findIndex((p) => p.id === active.id);
    const newIndex = sortedPages.findIndex((p) => p.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(sortedPages, oldIndex, newIndex).map((p, idx) => ({
      ...p,
      orderIndex: idx,
    }));
    void onReorderPages(reordered);
  };

  const handleBlocksDragEnd = (event: DragEndEvent) => {
    if (!activePage) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = activeBlocks.findIndex((b) => b.id === active.id);
    const newIndex = activeBlocks.findIndex((b) => b.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(activeBlocks, oldIndex, newIndex).map((b, idx) => ({
      ...b,
      orderIndex: idx,
    }));
    void onReorderBlocks(activePage.id, reordered);
  };

  const handleQuickAddBlock = async (type: BlockType) => {
    if (!activePage || activePage.pageType !== 'builder') return;
    const newBlock = createDefaultBlock(
      activePage.id,
      activePage.ownerId,
      type,
      activeBlocks.length
    );
    await onAddBlock(newBlock);
    setSelectedBlockId(newBlock.id);
    setBlockDraft(newBlock);
    setInspectorTab('block');
    setShowSiteSettings(false);
  };

  const handleDuplicateBlock = async (block: ContentBlockDoc) => {
    if (!activePage) return;
    const clone: ContentBlockDoc = {
      ...block,
      id: generateId('blk'),
      orderIndex: activeBlocks.length,
      cards: (block.cards || []).map((c) => ({ ...c })),
    };
    await onAddBlock(clone);
    setSelectedBlockId(clone.id);
    setBlockDraft(clone);
  };

  const updateCardAt = (idx: number, field: 'title' | 'description', value: string) => {
    if (!blockDraft) return;
    const nextCards = blockDraft.cards.map((c, i) => (i === idx ? { ...c, [field]: value } : c));
    setBlockDraft({ ...blockDraft, cards: nextCards });
  };

  const addCardItem = () => {
    if (!blockDraft || blockDraft.cards.length >= CMS_LIMITS.maxCards) return;
    setBlockDraft({
      ...blockDraft,
      cards: [...blockDraft.cards, { title: 'Item Baru', description: 'Deskripsi singkat item.' }],
    });
  };

  const removeCardItem = (idx: number) => {
    if (!blockDraft) return;
    setBlockDraft({
      ...blockDraft,
      cards: blockDraft.cards.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-61px)] bg-[#F1F5F9]">
      {/* Left Sidebar: Dynamic Pages & Drag-and-Drop Navigation */}
      <aside className="w-full lg:w-[272px] bg-[#F8FAFC] border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-200">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">Halaman Dinamis</h2>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              {sortedPages.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenNewPage}
            disabled={isBusy}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-60"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Tambah Halaman Baru
          </button>
        </div>

        {/* Cloud sync notice when not yet seeded / signed in */}
        {!isAuthenticated ? (
          <div className="mx-3 mt-3 p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-600">
            <p className="font-medium text-slate-900 mb-1">Mode Pratinjau Lokal</p>
            <p className="leading-relaxed mb-2.5">
              Anda bebas mencoba drag-and-drop. Masuk Google untuk menyimpan ke Firebase.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="w-full px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              Masuk dengan Google
            </button>
          </div>
        ) : (
          !hasCloudSite && (
            <div className="mx-3 mt-3 p-3 rounded-lg bg-white border border-[#1D4ED8]/30 text-xs text-slate-600">
              <p className="font-medium text-slate-900 mb-1">Siap Disimpan ke Firebase</p>
              <p className="leading-relaxed mb-2.5">
                Buat database situs awal Anda di Firestore dengan sekali klik (3 halaman template).
              </p>
              <button
                type="button"
                onClick={onSeedCloud}
                disabled={isBusy}
                className="w-full px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors disabled:opacity-60"
              >
                {isBusy ? 'Menyimpan...' : 'Muat Template Awal'}
              </button>
            </div>
          )
        )}

        <div className="flex-1 overflow-y-auto p-3 space-y-1 panel-scroll max-h-[340px] lg:max-h-none">
          <p className="px-2 pb-1 text-[11px] text-slate-500">
            Seret ikon titik untuk mengubah urutan menu
          </p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handlePagesDragEnd}
          >
            <SortableContext
              items={sortedPages.map((p) => p.id)}
              strategy={verticalListSortingStrategy}
            >
              {sortedPages.map((p) => (
                <SortablePageItem
                  key={p.id}
                  page={p}
                  isSelected={!showSiteSettings && p.id === activePage?.id}
                  onSelect={() => {
                    setShowSiteSettings(false);
                    onSelectPage(p.id);
                  }}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>

        <div className="p-3 border-t border-slate-200 space-y-1">
          <button
            type="button"
            onClick={() => setShowSiteSettings(true)}
            className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
              showSiteSettings
                ? 'bg-white border border-slate-300 text-slate-900 shadow-sm'
                : 'text-slate-700 hover:bg-white/70'
            }`}
          >
            <Settings className="w-4 h-4 text-slate-500" />
            Pengaturan Situs
          </button>
          {activePage && (
            <button
              type="button"
              onClick={() => onOpenPreview(activePage.id)}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-white/70 rounded-lg transition-colors"
            >
              <Eye className="w-4 h-4 text-slate-500" />
              Lihat Situs Publik
            </button>
          )}
        </div>
      </aside>

      {/* Center Workspace */}
      <section className="flex-1 min-w-0 flex flex-col">
        {showSiteSettings ? (
          <div className="flex-1 overflow-y-auto p-6 md:p-10 panel-scroll">
            <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-6 md:p-8 space-y-6">
              <div>
                <h1 className="font-display text-xl font-semibold text-slate-900">
                  Pengaturan Situs Utama
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Atur nama merek, warna aksen, teks footer, serta CSS global situs publik Anda.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="site-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Nama Website
                  </label>
                  <input
                    id="site-name"
                    type="text"
                    value={siteDraft.siteName}
                    maxLength={CMS_LIMITS.siteNameMax}
                    onChange={(e) => setSiteDraft({ ...siteDraft, siteName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label htmlFor="site-vis" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Visibilitas Situs
                  </label>
                  <select
                    id="site-vis"
                    value={siteDraft.visibility}
                    onChange={(e) =>
                      setSiteDraft({
                        ...siteDraft,
                        visibility: e.target.value as SiteConfig['visibility'],
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                  >
                    <option value="public">Publik (dapat dilihat pengunjung)</option>
                    <option value="private">Privat (hanya pemilik)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="site-tagline" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tagline / Deskripsi Singkat
                </label>
                <input
                  id="site-tagline"
                  type="text"
                  value={siteDraft.tagline}
                  maxLength={CMS_LIMITS.taglineMax}
                  onChange={(e) => setSiteDraft({ ...siteDraft, tagline: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-2">Warna Aksen Situs</span>
                <div className="flex flex-wrap gap-2">
                  {ACCENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSiteDraft({ ...siteDraft, accentColor: opt.value })}
                      className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                        siteDraft.accentColor === opt.value
                          ? 'border-slate-900 bg-slate-50 text-slate-900'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: opt.value }}
                      />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="site-footer" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Teks Footer
                </label>
                <input
                  id="site-footer"
                  type="text"
                  value={siteDraft.footerText}
                  maxLength={CMS_LIMITS.footerTextMax}
                  onChange={(e) => setSiteDraft({ ...siteDraft, footerText: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label htmlFor="site-css" className="block text-xs font-medium text-slate-700 mb-1.5">
                  CSS Global Kustom (opsional)
                </label>
                <textarea
                  id="site-css"
                  value={siteDraft.customCss}
                  maxLength={CMS_LIMITS.customCssMax}
                  onChange={(e) => setSiteDraft({ ...siteDraft, customCss: e.target.value })}
                  rows={5}
                  placeholder=".cms-custom-box { border-radius: 12px; }"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                />
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void onSaveSite(siteDraft)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  Simpan Pengaturan
                </button>
              </div>
            </div>
          </div>
        ) : !activePage ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <p className="text-sm text-slate-600 mb-4">Pilih atau buat halaman pertama Anda.</p>
            <button
              type="button"
              onClick={onOpenNewPage}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg"
            >
              Tambah Halaman Baru
            </button>
          </div>
        ) : activePage.pageType === 'iframe' && pageDraft ? (
          <>
            {/* Top contextual bar for Full-Page iFrame Editor */}
            <div className="px-5 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h1 className="font-display text-base font-semibold text-slate-900 truncate">
                  {activePage.title}
                </h1>
                <p className="text-xs text-slate-500">
                  Halaman iFrame Full Page · /{activePage.slug}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setIframeTab('editor')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      iframeTab === 'editor' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Konfigurasi & Kode
                  </button>
                  <button
                    type="button"
                    onClick={() => setIframeTab('preview')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      iframeTab === 'preview' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Pratinjau Penuh
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void onSavePage(pageDraft)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  Simpan
                </button>
              </div>
            </div>

            {iframeTab === 'preview' ? (
              <div className="flex-1 bg-white">
                <IframePageView page={pageDraft} compact />
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-6 panel-scroll">
                <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setPageDraft({ ...pageDraft, iframeMode: 'url' })}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                          pageDraft.iframeMode === 'url'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        URL Eksternal
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPageDraft({
                            ...pageDraft,
                            iframeMode: 'srcdoc',
                            iframeCode: pageDraft.iframeCode || DEFAULT_IFRAME_CODE,
                          })
                        }
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                          pageDraft.iframeMode === 'srcdoc'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        Kode HTML/CSS/JS Mandiri
                      </button>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pageDraft.iframeShowBar}
                        onChange={(e) =>
                          setPageDraft({ ...pageDraft, iframeShowBar: e.target.checked })
                        }
                        className="rounded border-slate-300 text-[#1D4ED8]"
                      />
                      Tampilkan bilah kontrol iframe
                    </label>
                  </div>

                  {pageDraft.iframeMode === 'url' ? (
                    <div className="space-y-4">
                      <div>
                        <label
                          htmlFor="iframe-url-input"
                          className="block text-xs font-medium text-slate-700 mb-1.5"
                        >
                          URL Sumber iFrame (HTTPS)
                        </label>
                        <input
                          id="iframe-url-input"
                          type="url"
                          value={pageDraft.iframeUrl}
                          onChange={(e) =>
                            setPageDraft({ ...pageDraft, iframeUrl: e.target.value })
                          }
                          placeholder="https://example.com"
                          className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                        />
                        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                          Catatan: Beberapa situs besar (seperti Google atau GitHub) memblokir embed iframe
                          melalui header <code className="font-mono">X-Frame-Options</code>. Jika layar
                          tampak kosong, gunakan mode <strong>Kode HTML/CSS/JS Mandiri</strong> atau
                          situs yang mengizinkan embed.
                        </p>
                      </div>
                      <div className="border border-slate-200 rounded-xl overflow-hidden">
                        <IframePageView page={pageDraft} compact />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="iframe-srcdoc-input"
                          className="text-xs font-medium text-slate-700"
                        >
                          Editor HTML, CSS & JavaScript (berjalan aman dalam sandbox)
                        </label>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {pageDraft.iframeCode.length.toLocaleString('id-ID')} /{' '}
                          {CMS_LIMITS.iframeCodeMax.toLocaleString('id-ID')} karakter
                        </span>
                      </div>
                      <textarea
                        id="iframe-srcdoc-input"
                        value={pageDraft.iframeCode}
                        maxLength={CMS_LIMITS.iframeCodeMax}
                        onChange={(e) =>
                          setPageDraft({ ...pageDraft, iframeCode: e.target.value })
                        }
                        rows={16}
                        spellCheck={false}
                        className="w-full px-4 py-3 text-xs font-mono leading-relaxed bg-[#0F172A] text-slate-100 rounded-xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Builder Top Palette Bar */}
            <div className="px-5 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="text-xs font-medium text-slate-500 mr-1.5 whitespace-nowrap shrink-0">
                  Tambah Blok:
                </span>
                {PALETTE_ITEMS.map(({ type, icon: Icon }) => (
                  <button
                    key={type}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleQuickAddBlock(type)}
                    title={BLOCK_DESCRIPTIONS[type]}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Icon className="w-3.5 h-3.5 text-slate-500" />
                    {BLOCK_LABELS[type]}
                  </button>
                ))}
              </div>
            </div>

            {/* Sortable Drag-and-Drop Canvas */}
            <div className="flex-1 overflow-y-auto p-5 md:p-8 panel-scroll">
              <div className="max-w-4xl mx-auto space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                  <span>
                    Kanvas <strong className="text-slate-800">{activePage.title}</strong> ·{' '}
                    {activeBlocks.length} blok
                  </span>
                  <span>Seret pegangan di kiri atas blok untuk mengurutkan</span>
                </div>

                {activeBlocks.length === 0 ? (
                  <div className="bg-white border border-dashed border-slate-300 rounded-xl p-12 text-center">
                    <LayoutGrid className="w-7 h-7 text-slate-400 mx-auto mb-3" />
                    <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
                      Halaman Masih Kosong
                    </h2>
                    <p className="text-sm text-slate-500 mb-5 max-w-md mx-auto">
                      Klik salah satu blok di bilah atas (misalnya Hero Banner atau Grid Kartu) untuk
                      mulai menyusun halaman ini.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleQuickAddBlock('hero')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambahkan Hero Banner
                    </button>
                  </div>
                ) : (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleBlocksDragEnd}
                  >
                    <SortableContext
                      items={activeBlocks.map((b) => b.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-4">
                        {activeBlocks.map((block) => (
                          <SortableBlockFrame
                            key={block.id}
                            block={block}
                            accentColor={site.accentColor}
                            isSelected={block.id === selectedBlockId}
                            onSelect={() => {
                              setSelectedBlockId(block.id);
                              setBlockDraft(block);
                              setInspectorTab('block');
                            }}
                            onDuplicate={() => void handleDuplicateBlock(block)}
                            onDelete={() => void onDeleteBlock(activePage.id, block.id)}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {/* Right Inspector Panel */}
      {!showSiteSettings && activePage && (
        <aside className="w-full lg:w-[320px] bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col shrink-0">
          {activePage.pageType === 'builder' && (
            <div className="p-2.5 border-b border-slate-200 shrink-0">
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setInspectorTab('block')}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                    inspectorTab === 'block' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Isi Blok
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('page')}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                    inspectorTab === 'page' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Pengaturan Halaman
                </button>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4 space-y-4 panel-scroll max-h-[480px] lg:max-h-none">
            {inspectorTab === 'page' || activePage.pageType === 'iframe' ? (
              pageDraft && (
                <div className="space-y-4">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Pengaturan Halaman
                  </h3>

                  <div>
                    <label htmlFor="pg-title" className="block text-xs font-medium text-slate-700 mb-1">
                      Judul Halaman
                    </label>
                    <input
                      id="pg-title"
                      type="text"
                      value={pageDraft.title}
                      maxLength={CMS_LIMITS.pageTitleMax}
                      onChange={(e) => setPageDraft({ ...pageDraft, title: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                    />
                  </div>

                  <div>
                    <label htmlFor="pg-nav" className="block text-xs font-medium text-slate-700 mb-1">
                      Label Menu Navigasi
                    </label>
                    <input
                      id="pg-nav"
                      type="text"
                      value={pageDraft.navLabel}
                      maxLength={CMS_LIMITS.navLabelMax}
                      onChange={(e) => setPageDraft({ ...pageDraft, navLabel: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                    />
                  </div>

                  <div>
                    <label htmlFor="pg-slug" className="block text-xs font-medium text-slate-700 mb-1">
                      Slug URL
                    </label>
                    <input
                      id="pg-slug"
                      type="text"
                      value={pageDraft.slug}
                      maxLength={CMS_LIMITS.slugMax}
                      onChange={(e) =>
                        setPageDraft({ ...pageDraft, slug: slugify(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                    />
                  </div>

                  <div>
                    <label htmlFor="pg-status" className="block text-xs font-medium text-slate-700 mb-1">
                      Status
                    </label>
                    <select
                      id="pg-status"
                      value={pageDraft.status}
                      onChange={(e) =>
                        setPageDraft({
                          ...pageDraft,
                          status: e.target.value as PageDoc['status'],
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                    >
                      <option value="published">Publik</option>
                      <option value="draft">Draf</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pageDraft.showInNav}
                      onChange={(e) =>
                        setPageDraft({ ...pageDraft, showInNav: e.target.checked })
                      }
                      className="rounded border-slate-300 text-[#1D4ED8]"
                    />
                    Tampilkan di menu navigasi utama
                  </label>

                  <div>
                    <label htmlFor="pg-seo" className="block text-xs font-medium text-slate-700 mb-1">
                      Deskripsi SEO
                    </label>
                    <textarea
                      id="pg-seo"
                      value={pageDraft.seoDescription}
                      maxLength={CMS_LIMITS.seoDescriptionMax}
                      onChange={(e) =>
                        setPageDraft({ ...pageDraft, seoDescription: e.target.value })
                      }
                      rows={3}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void onSavePage(pageDraft)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-60"
                  >
                    <Save className="w-4 h-4" />
                    Simpan Halaman
                  </button>

                  <div className="pt-4 border-t border-slate-200">
                    {confirmDeletePageId === activePage.id ? (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 space-y-2.5">
                        <p className="text-xs text-red-800">
                          Hapus halaman <strong>{activePage.title}</strong> beserta semua bloknya?
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeletePageId(null);
                              void onDeletePage(activePage.id);
                            }}
                            className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePageId(null)}
                            className="flex-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={sortedPages.length <= 1}
                        onClick={() => setConfirmDeletePageId(activePage.id)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus Halaman
                      </button>
                    )}
                  </div>
                </div>
              )
            ) : !blockDraft ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Pilih blok di kanvas untuk menyunting isinya.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    {BLOCK_LABELS[blockDraft.type]}
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">#{blockDraft.orderIndex + 1}</span>
                </div>

                {(blockDraft.type === 'hero' ||
                  blockDraft.type === 'richtext' ||
                  blockDraft.type === 'cards' ||
                  blockDraft.type === 'html' ||
                  blockDraft.type === 'iframe_embed' ||
                  blockDraft.type === 'cta') && (
                  <div>
                    <label htmlFor="blk-title" className="block text-xs font-medium text-slate-700 mb-1">
                      Judul
                    </label>
                    <input
                      id="blk-title"
                      type="text"
                      value={blockDraft.title}
                      maxLength={CMS_LIMITS.blockTitleMax}
                      onChange={(e) => setBlockDraft({ ...blockDraft, title: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                    />
                  </div>
                )}

                {(blockDraft.type === 'hero' ||
                  blockDraft.type === 'cards' ||
                  blockDraft.type === 'cta') && (
                  <div>
                    <label htmlFor="blk-sub" className="block text-xs font-medium text-slate-700 mb-1">
                      Subjudul
                    </label>
                    <textarea
                      id="blk-sub"
                      value={blockDraft.subtitle}
                      maxLength={CMS_LIMITS.blockSubtitleMax}
                      onChange={(e) => setBlockDraft({ ...blockDraft, subtitle: e.target.value })}
                      rows={3}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                    />
                  </div>
                )}

                {blockDraft.type === 'richtext' && (
                  <div>
                    <label htmlFor="blk-body" className="block text-xs font-medium text-slate-700 mb-1">
                      Isi Teks (pisahkan paragraf dengan Enter 2x)
                    </label>
                    <textarea
                      id="blk-body"
                      value={blockDraft.body}
                      maxLength={CMS_LIMITS.blockBodyMax}
                      onChange={(e) => setBlockDraft({ ...blockDraft, body: e.target.value })}
                      rows={7}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                    />
                  </div>
                )}

                {(blockDraft.type === 'hero' || blockDraft.type === 'image') && (
                  <div className="space-y-2.5">
                    <label htmlFor="blk-img" className="block text-xs font-medium text-slate-700">
                      URL Gambar
                    </label>
                    <input
                      id="blk-img"
                      type="text"
                      value={blockDraft.imageUrl}
                      maxLength={CMS_LIMITS.imageUrlMax}
                      onChange={(e) => setBlockDraft({ ...blockDraft, imageUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      {MEDIA_PRESETS.map((preset) => (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() =>
                            setBlockDraft({
                              ...blockDraft,
                              imageUrl: preset.url,
                              imageAlt: preset.alt,
                            })
                          }
                          title={preset.label}
                          className={`overflow-hidden rounded-md border aspect-[4/3] ${
                            blockDraft.imageUrl === preset.url
                              ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]'
                              : 'border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={blockDraft.imageAlt}
                      maxLength={CMS_LIMITS.imageAltMax}
                      onChange={(e) => setBlockDraft({ ...blockDraft, imageAlt: e.target.value })}
                      placeholder="Teks alternatif (alt)"
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                )}

                {(blockDraft.type === 'image' || blockDraft.type === 'iframe_embed') && (
                  <div>
                    <label htmlFor="blk-cap" className="block text-xs font-medium text-slate-700 mb-1">
                      Keterangan (Caption)
                    </label>
                    <input
                      id="blk-cap"
                      type="text"
                      value={blockDraft.caption}
                      maxLength={CMS_LIMITS.captionMax}
                      onChange={(e) => setBlockDraft({ ...blockDraft, caption: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                )}

                {(blockDraft.type === 'hero' || blockDraft.type === 'cta') && (
                  <div className="grid grid-cols-1 gap-2.5">
                    <div>
                      <label htmlFor="blk-btn-label" className="block text-xs font-medium text-slate-700 mb-1">
                        Label Tombol
                      </label>
                      <input
                        id="blk-btn-label"
                        type="text"
                        value={blockDraft.buttonLabel}
                        maxLength={CMS_LIMITS.buttonLabelMax}
                        onChange={(e) =>
                          setBlockDraft({ ...blockDraft, buttonLabel: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="blk-btn-url" className="block text-xs font-medium text-slate-700 mb-1">
                        Tautan Tombol (#slug atau https://)
                      </label>
                      <input
                        id="blk-btn-url"
                        type="text"
                        value={blockDraft.buttonUrl}
                        maxLength={CMS_LIMITS.buttonUrlMax}
                        onChange={(e) =>
                          setBlockDraft({ ...blockDraft, buttonUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                )}

                {blockDraft.type === 'cards' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-700">
                        Item Kartu ({blockDraft.cards.length}/{CMS_LIMITS.maxCards})
                      </span>
                      <button
                        type="button"
                        disabled={blockDraft.cards.length >= CMS_LIMITS.maxCards}
                        onClick={addCardItem}
                        className="text-xs font-medium text-[#1D4ED8] hover:underline disabled:opacity-40"
                      >
                        + Tambah
                      </button>
                    </div>
                    <div className="space-y-2.5">
                      {blockDraft.cards.map((card, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] text-slate-500">
                              Kartu {idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeCardItem(idx)}
                              aria-label="Hapus kartu"
                              className="text-slate-400 hover:text-red-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={card.title}
                            maxLength={CMS_LIMITS.cardTitleMax}
                            onChange={(e) => updateCardAt(idx, 'title', e.target.value)}
                            placeholder="Judul kartu"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                          />
                          <textarea
                            value={card.description}
                            maxLength={CMS_LIMITS.cardDescriptionMax}
                            onChange={(e) => updateCardAt(idx, 'description', e.target.value)}
                            rows={2}
                            placeholder="Deskripsi"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {blockDraft.type === 'html' && (
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="blk-html" className="block text-xs font-medium text-slate-700 mb-1">
                        Kode HTML
                      </label>
                      <textarea
                        id="blk-html"
                        value={blockDraft.htmlContent}
                        maxLength={CMS_LIMITS.htmlContentMax}
                        onChange={(e) =>
                          setBlockDraft({ ...blockDraft, htmlContent: e.target.value })
                        }
                        rows={6}
                        spellCheck={false}
                        className="w-full px-3 py-2 text-xs font-mono bg-[#0F172A] text-slate-100 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="blk-css" className="block text-xs font-medium text-slate-700 mb-1">
                        Kode CSS (otomatis terisolasi)
                      </label>
                      <textarea
                        id="blk-css"
                        value={blockDraft.cssContent}
                        maxLength={CMS_LIMITS.cssContentMax}
                        onChange={(e) =>
                          setBlockDraft({ ...blockDraft, cssContent: e.target.value })
                        }
                        rows={6}
                        spellCheck={false}
                        className="w-full px-3 py-2 text-xs font-mono bg-[#0F172A] text-slate-100 rounded-lg"
                      />
                    </div>
                  </div>
                )}

                {blockDraft.type === 'iframe_embed' && (
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="blk-iframe-url" className="block text-xs font-medium text-slate-700 mb-1">
                        URL Embed (HTTPS)
                      </label>
                      <input
                        id="blk-iframe-url"
                        type="url"
                        value={blockDraft.iframeUrl}
                        maxLength={CMS_LIMITS.iframeUrlMax}
                        onChange={(e) =>
                          setBlockDraft({ ...blockDraft, iframeUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="blk-iframe-h" className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                        <span>Tinggi iFrame</span>
                        <span className="font-mono tabular-nums">{blockDraft.iframeHeight}px</span>
                      </label>
                      <input
                        id="blk-iframe-h"
                        type="range"
                        min={CMS_LIMITS.iframeHeightMin}
                        max={CMS_LIMITS.iframeHeightMax}
                        step={20}
                        value={blockDraft.iframeHeight}
                        onChange={(e) =>
                          setBlockDraft({
                            ...blockDraft,
                            iframeHeight: Number(e.target.value),
                          })
                        }
                        className="w-full"
                      />
                    </div>
                  </div>
                )}

                {(blockDraft.type === 'hero' ||
                  blockDraft.type === 'richtext' ||
                  blockDraft.type === 'image' ||
                  blockDraft.type === 'cta') && (
                  <div>
                    <span className="block text-xs font-medium text-slate-700 mb-1.5">
                      Perataan Konten
                    </span>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                      {([
                        { v: 'left', icon: AlignLeft, label: 'Kiri' },
                        { v: 'center', icon: AlignCenter, label: 'Tengah' },
                        { v: 'right', icon: AlignRight, label: 'Kanan' },
                      ] as { v: TextAlign; icon: typeof AlignLeft; label: string }[]).map(
                        ({ v, icon: Icon, label }) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setBlockDraft({ ...blockDraft, align: v })}
                            aria-label={`Rata ${label}`}
                            className={`flex items-center justify-center py-1.5 rounded-md transition-colors ${
                              blockDraft.align === v
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void onSaveBlock(blockDraft)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  Simpan Blok
                </button>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
