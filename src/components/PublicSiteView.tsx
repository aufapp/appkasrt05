import { FileEdit, Layers } from 'lucide-react';
import { ContentBlockDoc, PageDoc, SiteConfig } from '../types/cms';
import { BlockRenderer } from './BlockRenderer';
import { IframePageView } from './IframePageView';
import { scopeCss } from '../lib/sanitize';

interface PublicSiteViewProps {
  site: SiteConfig;
  pages: PageDoc[];
  blocksByPage: Record<string, ContentBlockDoc[]>;
  activePageId: string;
  onSelectPage: (pageId: string) => void;
  onOpenEditor: (pageId?: string) => void;
  canEdit: boolean;
}

export function PublicSiteView({
  site,
  pages,
  blocksByPage,
  activePageId,
  onSelectPage,
  onOpenEditor,
  canEdit,
}: PublicSiteViewProps) {
  const publishedPages = [...pages]
    .filter((p) => p.status === 'published')
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const navPages = publishedPages.filter((p) => p.showInNav);

  const activePage =
    publishedPages.find((p) => p.id === activePageId) ||
    publishedPages[0] ||
    pages.find((p) => p.id === activePageId) ||
    pages[0];

  const handleNavigateSlug = (slug: string) => {
    const target = publishedPages.find((p) => p.slug === slug) || pages.find((p) => p.slug === slug);
    if (target) {
      onSelectPage(target.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (!activePage) {
    return (
      <div className="min-h-[calc(100vh-61px)] bg-white flex flex-col items-center justify-center p-8 text-center">
        <Layers className="w-8 h-8 text-slate-400 mb-3" />
        <h1 className="font-display text-2xl font-semibold text-slate-900 mb-2">
          Belum Ada Halaman Publik
        </h1>
        <p className="text-sm text-slate-600 max-w-md mb-6">
          Buat halaman baru atau ubah status draf menjadi Publik melalui Editor CMS.
        </p>
        <button
          type="button"
          onClick={() => onOpenEditor()}
          className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
        >
          Buka Editor CMS
        </button>
      </div>
    );
  }

  const pageBlocks = (blocksByPage[activePage.id] || [])
    .slice()
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const scopedSiteCss = scopeCss(site.customCss || '', '.public-site-canvas');

  return (
    <div className="public-site-canvas min-h-[calc(100vh-61px)] bg-white flex flex-col">
      {scopedSiteCss && <style>{scopedSiteCss}</style>}

      {/* Sub-navigation bar representing the user's dynamic website menu */}
      <div className="bg-white border-b border-slate-200 sticky top-[61px] z-20">
        <div className="max-w-7xl mx-auto px-5 h-12 flex items-center justify-between gap-6">
          <div className="flex items-center gap-6 min-w-0 overflow-x-auto">
            <button
              type="button"
              onClick={() => publishedPages[0] && onSelectPage(publishedPages[0].id)}
              className="font-display text-sm font-bold text-slate-900 whitespace-nowrap shrink-0"
            >
              {site.siteName}
            </button>
            <nav className="flex items-center gap-5" aria-label="Menu website dinamis">
              {navPages.map((p) => {
                const isActive = p.id === activePage.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPage(p.id)}
                    className={`text-sm font-medium py-3 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-current text-slate-900'
                        : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                    style={isActive ? { borderColor: site.accentColor, color: site.accentColor } : undefined}
                  >
                    {p.navLabel || p.title}
                  </button>
                );
              })}
            </nav>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => onOpenEditor(activePage.id)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <FileEdit className="w-3.5 h-3.5" />
              Sunting Halaman
            </button>
          )}
        </div>
      </div>

      {/* Main dynamic page content */}
      <main className="flex-1 flex flex-col">
        {activePage.pageType === 'iframe' ? (
          <IframePageView
            page={activePage}
            onEditPage={canEdit ? () => onOpenEditor(activePage.id) : undefined}
          />
        ) : pageBlocks.length > 0 ? (
          pageBlocks.map((block) => (
            <BlockRenderer
              key={block.id}
              block={block}
              accentColor={site.accentColor}
              onNavigateSlug={handleNavigateSlug}
            />
          ))
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center py-24 px-6 text-center">
            <h1 className="font-display text-2xl font-semibold text-slate-900 mb-2">
              {activePage.title}
            </h1>
            <p className="text-sm text-slate-600 max-w-md mb-6">
              Halaman ini belum memiliki blok konten. Seret blok dari palet di Editor CMS untuk mulai menyusun halaman.
            </p>
            <button
              type="button"
              onClick={() => onOpenEditor(activePage.id)}
              className="px-4 py-2 text-sm font-medium text-white rounded-lg transition-opacity hover:opacity-90"
              style={{ backgroundColor: site.accentColor }}
            >
              Tambah Blok Konten
            </button>
          </div>
        )}
      </main>

      {activePage.pageType !== 'iframe' && (
        <footer className="bg-white border-t border-slate-200 py-8 px-6">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <p>{site.footerText}</p>
            <p>{site.tagline}</p>
          </div>
        </footer>
      )}
    </div>
  );
}
